import { runCommand } from './run-command.mjs';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { localExecutable } from './local-executables.mjs';
import { draftRequest, parseDraft } from '../educame-agents.mjs';
import { coordinationPrompt, coordinationSchema } from './coordinator.mjs';

// Error explícito de cuota: cadena o error estructurado con type; no texto libre ni avisos de consumo.
const isRateLimit = error => ['rate_limit', 'rate_limit_error'].includes(typeof error === 'string' ? error : error?.type);

// 30 min: una implementación con pruebas de navegador en Chromium y WebKit no cabe en 12.
async function execute(binary, args, input, cwd, timeout = 1800000) {
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
      /^(path|pathext|systemroot|windir|comspec|home|userprofile|appdata|localappdata|temp|tmp|programfiles(?:\(x86\))?|programdata)$/i.test(key)));
    env.NODE_PATH = fileURLToPath(new URL('../../node_modules', import.meta.url));
    const git = join(env.ProgramFiles || 'C:/Program Files', 'Git');
    if (process.platform === 'win32' && existsSync(join(git, 'bin/bash.exe'))) {
      env.PATH = join(git, 'cmd') + ';' + (env.PATH || '');
      env.CLAUDE_CODE_GIT_BASH_PATH = join(git, 'bin/bash.exe');
    }
    try {
      // Conserva los 30 minutos y 50 MB acordados con Claude; el límite también
      // termina los descendientes que podrían dejar las tuberías abiertas.
      const result = await runCommand(binary, args, { cwd, env, input, timeout, maxBuffer: 50000000 });
      return { code: 0, stdout: result.stdout };
    } catch (error) {
      return { code: error.code, stdout: error.stdout || '', error: error.code === 'ETIMEDOUT' ?
        'Claude agotó el tiempo del encargo. Su copia queda guardada.' : error.code === 'ENOBUFS' ?
          'La salida de Claude excede el límite.' : typeof error.code === 'number' ? undefined :
            'No se pudo abrir Claude Code. Comprueba su instalación.' };
    }
}

export const limitMessage = 'Claude ha llegado a su límite de uso. La copia se conserva y se retoma cuando se libere.';

export function createClaudeLocal({ root, store, executable = () => localExecutable('claude'), run = execute } = {}) {
  const program = () => typeof executable === 'function' ? executable() : executable;
  let cached, expires = 0, pending;
  async function status(fresh = false) {
    if (!fresh && cached && Date.now() < expires) return cached;
    if (pending) return pending;
    pending = run(program(), ['auth', 'status', '--json'], '', root, 10000).then(result => {
      let auth;
      try { auth = JSON.parse(result.stdout); } catch { /* The public state never contains auth details. */ }
      const ready = result.code === 0 && auth?.loggedIn === true;
      const signedOut = auth?.loggedIn === false;
      cached = { installed: typeof auth?.loggedIn === 'boolean', ready,
        message: ready ? 'Sesión de Claude activa' : signedOut ? 'Inicia sesión en Claude Code desde Conexiones.' :
          result.code === 'ENOENT' ? 'No se encontró Claude Code en este equipo.' :
          'No se pudo comprobar Claude Code. Vuelve a comprobar la sesión.' };
      expires = Date.now() + (ready ? 30000 : 5000);
      return cached;
    }).finally(() => { pending = null; });
    return pending;
  }
  const models = async (fresh = false) => (await status(fresh)).ready ? [
    { id: 'sonnet', label: 'Claude Sonnet · trabajo habitual', recommended: true },
    { id: 'opus', label: 'Claude Opus · análisis complejo' },
    { id: 'haiku', label: 'Claude Haiku · consultas rápidas' },
  ] : [];
  async function invoke({ model, prompt, schema, cwd = root, allowed, resume }) {
    if (!(await models()).some(item => item.id === model)) throw new Error('Selecciona un modelo de tu sesión de Claude Code.');
    // Una implementación con pruebas necesita más de 30 turnos; con pocos, Claude se cortaba antes de entregar.
    const args = ['--print', '--output-format', 'stream-json', '--verbose', '--model', model,
      '--json-schema', JSON.stringify(schema), '--max-turns', resume ? '4' : allowed ? '120' : '30'];
    if (resume) args.push('--resume', resume);
    const tools = allowed && !resume ? ['Read', 'Glob', 'Grep', 'Edit', 'Write', 'Bash'] : [];
    args.push('--tools', tools.join(','));
    if (allowed && !resume) args.push('--allowedTools', 'Read', 'Glob', 'Grep',
      ...allowed.flatMap(path => ['Edit(' + path + '**)', 'Write(' + path + '**)']),
      'Bash(node --test *)', 'Bash(npm test)', 'Bash(npm.cmd test)', 'Bash(python -m pytest *)');
    const result = await run(program(), args, prompt, cwd);
    const events = result.stdout.split(/\r?\n/).flatMap(line => { try { return [JSON.parse(line)]; } catch { return []; } });
    const commands = new Map(), checks = [];
    for (const event of events) for (const block of event.message?.content || []) {
      if (block.type === 'tool_use' && block.name === 'Bash' &&
          /^(?:node --test\b|npm(?:\.cmd)? test\b|python -m pytest\b)[^\r\n;&|<>]*$/.test(block.input?.command || '')) {
        commands.set(block.id, block.input.command);
      }
      if (block.type === 'tool_result' && commands.has(block.tool_use_id)) {
        checks.push({ command: commands.get(block.tool_use_id), passed: block.is_error !== true });
      }
    }
    const limits = events.findLast(event => event.type === 'rate_limit_event')?.rate_limit_info?.unifiedWindows;
    const final = events.findLast(event => event.type === 'result');
    const counts = final?.usage;
    const tokens = [counts?.input_tokens, counts?.output_tokens, counts?.cache_read_input_tokens ?? 0, counts?.cache_creation_input_tokens ?? 0];
    const usage = tokens.every(value => Number.isSafeInteger(value) && value >= 0)
      ? { ...counts, total_tokens: tokens.reduce((sum, value) => sum + value, 0) } : undefined;
    if (store && final) store.transaction(() => {
      const previous = store.operation('claude-local-usage') || { tokens: 0, calls: 0 };
      store.writeOperation('claude-local-usage', { tokens: previous.tokens + (usage?.total_tokens || 0), calls: previous.calls + 1,
        updatedAt: new Date().toISOString(), model: final.model || model });
      if (limits) store.writeOperation('claude-local-limits', { checkedAt: new Date().toISOString(),
        windows: Object.entries(limits).filter(([, value]) => Number.isFinite(value?.utilization) &&
          value.utilization >= 0 && value.utilization <= 1).map(([name, value]) => ({
          name, usedPercent: value.utilization * 100, resetsAt: value.resetsAt || null })) });
    });
    // Límite de uso de la suscripción: no es un fallo del encargo; el piloto automático lo retoma al liberarse.
    if (events.some(event => isRateLimit(event.error) || isRateLimit(event.message?.error)) ||
        /rate.?limit|usage limit|hit your limit/i.test(final?.is_error ? String(final.result || '') : '')) {
      throw new Error(limitMessage);
    }
    // Se quedó sin turnos o terminó sin el resultado: se le pide la entrega sobre la misma sesión, sin repetir el trabajo.
    if (!resume && !result.error && final?.session_id && !final.structured_output) {
      const delivered = await invoke({ model, schema, cwd, allowed, resume: final.session_id,
        prompt: 'Has terminado de trabajar o te has quedado sin turnos. No hagas más cambios: entrega ahora el resultado estructurado con lo que has hecho, las pruebas que ejecutaste y lo que quede pendiente.' }).catch(error => {
          if (error.message === limitMessage) throw error;
          return null;
        });
      if (delivered) return { ...delivered, checks: [...checks, ...delivered.checks] };
    }
    if (result.code !== 0 || result.error || final?.is_error || !final?.structured_output) {
      throw Object.assign(new Error(result.error || 'Claude no completó la entrega estructurada. La copia se conserva para continuar.'),
        { usage, responseId: final?.session_id });
    }
    return { value: final.structured_output, usage, responseId: final.session_id, checks };
  }
  async function ask({ model, text, history, board, knowledge, attachments }) {
    if (attachments?.length) throw new Error('Las referencias visuales requieren Codex o Claude API.');
    const coordinated = Boolean(board);
    const result = await invoke({ model, schema: coordinated ? coordinationSchema : {
      type: 'object', properties: { answer: { type: 'string' } }, required: ['answer'], additionalProperties: false },
      prompt: (coordinated ? coordinationPrompt(board) : 'Responde en español a la consulta usando el historial.') +
        '\n' + JSON.stringify({ mensaje: text, historial: history, contexto_verificado: knowledge }) });
    return { ...(coordinated ? { plan: result.value } : { answer: result.value.answer }), usage: result.usage, tokens: result.usage?.total_tokens };
  }
  async function generate(task, cwd = root, allowed) {
    try {
      const { instructions, input, schema } = await draftRequest(task, { repository: true, implement: Boolean(allowed) });
      if (task.attachments?.length) throw new Error('Las referencias visuales de este encargo requieren Codex o Claude API.');
      const result = await invoke({ model: task.providerModel, cwd, allowed, schema,
        prompt: instructions + '\nTrabaja en esta copia aislada. Las rutas editables son ' + JSON.stringify(allowed || []) +
          '. Conserva los datos privados. La cola hace commits, GitHub y despliegues. En Windows ejecuta npm.cmd test o node --test con los archivos pertinentes. Si no existen guías en esta copia de ensayo, usa los criterios incluidos en el encargo. Entrega el resultado estructurado.\n' + JSON.stringify(input) });
      return { draft: parseDraft(JSON.stringify(result.value)), usage: result.usage, responseId: result.responseId, checks: result.checks };
    } catch (error) { return { error: error.message, uncertain: Boolean(allowed), usage: error.usage, responseId: error.responseId }; }
  }
  return { status, models, ask, coordinate: ask, generate, implement: generate };
}
