import { spawn } from 'node:child_process';
import { mkdtemp, rmdir, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { draftRequest, parseDraft, parseResearch } from '../educame-agents.mjs';
import { researchRole } from './research.mjs';
import { createCodexUsage, readCodexAppServer } from './codex-usage.mjs';
import { coordinationPrompt, coordinationSchema } from './coordinator.mjs';
import { localExecutable } from './local-executables.mjs';
import { imageInputs, imageReferenceInstruction } from './chat-images.mjs';

const workspace = fileURLToPath(new URL('../../', import.meta.url));
const stdoutLimit = 1_000_000;
const maxRuntime = 180_000;
const chatSchema = {
  type: 'object', additionalProperties: false, required: ['action', 'answer'],
  properties: { action: { type: 'string', enum: ['answer', 'clarify'] }, answer: { type: 'string' } },
};
const runnableTests = /^(?:node(?:\.exe)?\s+(?:--test\b|tests[\\/]run-unit\.cjs\b)|npm(?:\.cmd)?\s+(?:test\b|run\s+test:browser\b)|python(?:3)?\s+-m\s+pytest\b)/i;
const baseEnv = /^(path|pathext|systemroot|windir|comspec|home|userprofile|appdata|localappdata|temp|tmp|programfiles(?:\(x86\))?|programdata|codex_home)$/i;

function testCommand(value) {
  const wrapped = /^(?:"[^"]+"|\S+)(?:\s+-(?:NoProfile|NonInteractive|NoLogo))*\s+(?:-Command|-lc|-c)\s+(["'])([\s\S]*)\1$/i.exec(value);
  const command = (wrapped?.[2] || value).trim();
  return runnableTests.test(command) && !/[;|&<>\r\n]/.test(command) ? command : '';
}

function run(executable, args, input, timeout, cwd = workspace) {
  return new Promise(resolve => {
    const env = cwd === workspace ? process.env : Object.fromEntries(Object.entries(process.env).filter(([key]) => baseEnv.test(key)));
    const child = spawn(executable, args, { cwd, env, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '';
    let stopped = '';
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', chunk => {
      if (stopped) return;
      stdout += chunk;
      if (stdout.length > stdoutLimit) {
        stopped = 'La salida de Codex excedió el tamaño permitido.';
        child.kill();
      }
    });
    child.stderr.resume();
    child.stdin.on('error', () => {});
    child.stdin.end(input);
    const timer = setTimeout(() => {
      stopped = 'Codex agotó el tiempo de este encargo.';
      child.kill();
    }, timeout);
    child.on('error', error => {
      stopped = error.code === 'ENOENT' ? 'No se encontró Codex CLI.' : 'No se pudo iniciar Codex CLI.';
    });
    child.on('close', code => {
      clearTimeout(timer);
      resolve({ code, stdout, error: stopped });
    });
  });
}

export function createCodex({ executable = () => localExecutable('codex'), execute = run, images } = {}) {
  const program = () => typeof executable === 'function' ? executable() : executable;
  let checked;
  let expires = 0;
  let catalog;
  let catalogPending;
  let catalogExpires = 0;
  const windowsSandbox = process.platform === 'win32' ?
    ['--config', `windows.sandbox="${process.env.EDUCAME_CODEX_WINDOWS_SANDBOX === 'elevated' ? 'elevated' : 'unelevated'}"`] : [];

  function status(fresh = false) {
    if (!checked || fresh || expires < Date.now()) {
      expires = Date.now() + 30_000;
      checked = execute(program(), ['login', 'status'], '', 5_000).then(({ code, error }) => ({
        ready: code === 0 && !error,
        message: error || (code === 0 ? 'Sesión local activa' : 'Inicia sesión con codex login'),
      }));
    }
    return checked;
  }

  function models(fresh = false) {
    if (catalogPending) return catalogPending;
    if (!fresh && catalog && Date.now() < catalogExpires) return Promise.resolve(catalog);
    catalogPending = readCodexAppServer(program(), [{ method: 'model/list', params: { limit: 100, includeHidden: false } }])
      .then(replies => {
        const rows = replies[2]?.data;
        const items = (Array.isArray(rows) ? rows : []).filter(item => item && !item.hidden && typeof item.displayName === 'string' &&
          typeof item.model === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,99}$/.test(item.model) &&
          (!item.inputModalities || item.inputModalities.includes('text')));
        catalog = [...new Map(items.map(item => [item.model,
          { id: item.model, label: item.displayName, recommended: item.isDefault === true }])).values()];
        catalogExpires = Date.now() + (catalog.length ? 300_000 : 10_000);
        return catalog;
      }).finally(() => { catalogPending = null; });
    return catalogPending;
  }

  async function ask({ model, text, history, board, knowledge, attachments }) {
    const references = await imageInputs(images, attachments);
    const imageArgs = references.flatMap(image => ['--image', image.path]);
    const folder = await mkdtemp(join(tmpdir(), 'educame-chat-'));
    try {
      const input = board ? coordinationPrompt(board) + '\n\n' + JSON.stringify({ historial: history, mensaje: text, contexto_verificado: knowledge }) : 'Responde en español de forma clara. Eres el chat de LA TERRAZA, el panel local de Educame. ' +
        'Responde consultas generales y explica sus herramientas: Agentes, Entregas, Cambios, Conexiones, Operación, Publicar, Vídeo, Estadísticas y Teoría. ' +
        'LA TERRAZA prepara implementaciones en copias Git aisladas; la cola revisa, comprueba e integra los cambios y los sube automáticamente a GitHub. Subir a GitHub y desplegar son pasos distintos. ' +
        'Esta consulta solo devuelve texto. Para encargar cambios está el chat automático de LA TERRAZA. ' +
        'Si falta información o una decisión necesaria para responder bien, pregunta de forma breve y concreta y devuelve action clarify. ' +
        'No inventes preferencias ni resuelvas por tu cuenta decisiones que cambian el objetivo. Si puedes responder con lo disponible, devuelve action answer. ' +
        'Al recibir una aclaración, conserva la petición original y sus restricciones. Devuelve la respuesta o pregunta en answer según el esquema. ' +
        'No atribuyas al panel accesos, estados o cambios que no conozcas. Lee el historial como contexto y responde al mensaje actual.\n\n' +
        JSON.stringify({ historial: history, mensaje: text });
      await writeFile(join(folder, 'plan.json'), JSON.stringify(board ? coordinationSchema : chatSchema));
      const result = await execute(program(), ['-a', 'never', 'exec', '--ignore-user-config', '--sandbox', 'read-only',
        '--config', 'features.shell_tool=false', '--config', 'web_search="disabled"', ...windowsSandbox,
        '--skip-git-repo-check', '--ephemeral', '--json', '--output-schema', join(folder, 'plan.json'), '--model', model, ...imageArgs, '-'], input + (references.length ? '\n' + imageReferenceInstruction : ''), maxRuntime, folder);
      let answer, usage;
      for (const line of result.stdout.split(/\r?\n/)) {
        let event;
        try { event = JSON.parse(line); } catch { continue; }
        if (event.type === 'item.completed' && event.item?.type === 'agent_message') answer = event.item.text;
        if (event.type === 'turn.completed') usage = event.usage;
      }
      if (result.code !== 0 || !answer?.trim()) throw new Error(result.error || 'Codex no completó la consulta.');
      const value = JSON.parse(answer);
      if (!board && (!['answer', 'clarify'].includes(value?.action) || typeof value.answer !== 'string' || !value.answer.trim())) {
        throw new Error('Codex no devolvió una respuesta válida.');
      }
      return { ...(board ? { plan: value } : { action: value.action, answer: value.answer.trim().slice(0, 16000) }), tokens: usage ? (usage.input_tokens || 0) + (usage.output_tokens || 0) : null };
    } finally { await unlink(join(folder, 'plan.json')).catch(() => {}); await rmdir(folder).catch(() => {}); }
  }

  async function generate(task, cwd = workspace, allowed) {
    const references = await imageInputs(images, task.attachments);
    const implement = Boolean(allowed);
    const research = task.agente === researchRole;
    const testInstructions = process.platform === 'win32'
      ? 'En Windows, ejecuta las pruebas de Node pertinentes con node --test --test-isolation=none <archivos>. En este entorno, los tests que crean otros procesos pueden necesitar una comprobación manual posterior.'
      : 'Ejecuta node tests/run-unit.cjs y las pruebas relacionadas que tengas disponibles.';
    const { instructions, input, schema } = await draftRequest(task, { repository: true, implement });
    const folder = await mkdtemp(join(tmpdir(), 'educame-codex-'));
    const schemaFile = join(folder, 'entrega.json');
    try {
      await writeFile(schemaFile, JSON.stringify(schema), { mode: 0o600 });
      const prompt = `${instructions}

${research ? 'Usa la herramienta de búsqueda web integrada. El contexto del producto viene incluido en el encargo. Indica la procedencia de cada observación y asocia cada idea con sus enlaces. Entrega el análisis en el esquema solicitado.' : implement ? `Trabajas en una copia Git aislada.
Edita solo archivos cuyos nombres empiecen por estas rutas o prefijos: ${allowed.join(', ')}. Un prefijo como marketing/app_landings_demo/profesor incluye profesor-anuncios.html y las demás subpáginas del producto. No pidas autorización adicional para archivos que coincidan con estos prefijos. Excluye datos privados, credenciales, .env y bases de datos.
No hagas commits, push, despliegues ni publicaciones. No consultes el checkout principal. ${testInstructions}
Una vez editados los archivos, ejecuta cada comando de prueba por separado para conservar su resultado. Indica qué hiciste y qué quedó pendiente en el esquema solicitado.` :
    'Puedes consultar código y documentación del producto para fundamentar la propuesta. Excluye datos privados, archivos .env, claves, copias de bases de datos y el almacén .educame-agents. Trabaja en modo de solo lectura. Entrega la propuesta en el esquema solicitado.'}

Encargo y contexto proporcionados
${JSON.stringify(input)}${references.length ? '\n' + imageReferenceInstruction : ''}`;
      const result = await execute(program(), ['-a', 'never', 'exec', '--ignore-user-config', '--sandbox', implement ? 'workspace-write' : 'read-only',
        '--config', 'shell_environment_policy.inherit="core"',
        ...windowsSandbox,
        ...(task.codexModel ? ['--model', task.codexModel] : []),
        ...references.flatMap(image => ['--image', image.path]),
        ...(implement ? ['--config', 'sandbox_workspace_write.network_access=false', '--config', 'web_search="disabled"'] : []),
        ...(research ? ['--skip-git-repo-check', '--config', 'web_search="live"', '--config', 'features.shell_tool=false'] : []),
        '--ephemeral', '--json', '--output-schema', schemaFile, '-'], prompt, implement ? 720_000 : research ? 300_000 : maxRuntime, research ? folder : cwd);
      if (result.error) return { error: result.error, uncertain: implement };
      let responseId;
      let usage;
      let message;
      let searched = false;
      const checks = new Map();
      for (const line of result.stdout.split(/\r?\n/)) {
        let event;
        try { event = JSON.parse(line); } catch { continue; }
        if (event.type === 'thread.started') responseId = event.thread_id;
        if (event.type === 'item.completed' && event.item?.type === 'agent_message') message = event.item.text;
        if (research && event.type === 'item.completed' && event.item?.type === 'web_search') searched = true;
        if (implement && event.type === 'item.completed' && event.item?.type === 'command_execution') {
          const command = testCommand(event.item.command || '');
          if (command) checks.set(command, { command: command.slice(0, 320), passed: event.item.exit_code === 0 });
        }
        if (event.type === 'turn.completed') usage = event.usage;
      }
      const total = usage ? { ...usage, total_tokens: (usage.input_tokens || 0) + (usage.output_tokens || 0) } : undefined;
      if (result.code !== 0 || !usage) return { responseId, uncertain: implement, error: implement ?
        'Codex interrumpió el encargo. Comprueba su sesión y la copia aislada antes de repetirlo.' : 'Codex interrumpió el encargo. Comprueba su sesión antes de repetirlo.' };
      try {
        if (research) return { responseId, usage: total, ...parseResearch(message, task, { searched }) };
        return { responseId, usage: total, draft: parseDraft(message), ...(implement ? { checks: [...checks.values()].slice(-12) } : {}) };
      } catch {
        return { responseId, usage: total, error: 'Codex no devolvió una entrega estructurada válida.' };
      }
    } finally {
      await unlink(schemaFile).catch(() => {});
      await rmdir(folder).catch(() => {});
    }
  }

  return { status, usage: createCodexUsage(executable), models, ask, coordinate: ask, generate, implement: (task, cwd, allowed) => generate(task, cwd, allowed) };
}
