import { runCommand as exec } from './run-command.mjs';
import { access, lstat, mkdir, readFile, realpath, rename, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { randomUUID, createHash } from 'node:crypto';
import { products } from './changes.mjs';
import { qualityCommands, specialistAcceptance, checkTimeout } from './quality-plan.mjs';
import { suggestionsFrom } from './impeccable.mjs';
import { defaultAgents } from './agent-profiles.mjs';
import { combinedUsage } from './execution-usage.mjs';

const sha = /^[a-f0-9]{40}$/;
const safeId = /^[a-z0-9][a-z0-9-]{0,63}$/;
const commonPaths = ['backend/app/', 'backend/tests/', 'tests/', 'docs/', 'marketing/app_landings_demo/privacidad.html'];
const terracePaths = ['scripts/educame-dashboard/', 'scripts/educame-dashboard.mjs', 'scripts/educame-agents.mjs',
  'docs/agentes-educame.md', 'docs/guia-desarrollo-educame.md', 'tests/educame-dashboard.test.cjs', 'tests/educame-dashboard-browser.test.cjs',
  'tests/educame-chat.test.cjs', 'tests/educame-chat-queue.test.cjs', 'tests/educame-coordinator.test.cjs', 'tests/educame-runner-queue.test.cjs',
  'tests/educame-claude-local.test.cjs', 'tests/educame-codex-fallback.test.cjs', 'tests/educame-chat-images.test.cjs',
  'tests/educame-operations.test.cjs', 'tests/educame-changes.test.cjs', 'tests/educame-publication.test.cjs', 'tests/educame-knowledge.test.cjs', 'tests/educame-providers.test.cjs',
  'tests/educame-run-command.test.cjs', 'tests/educame-queue-browser.test.cjs', 'tests/educame-autopilot.test.cjs'];
const terraceFile = file => terracePaths.some(path => path.endsWith('/') ? file.startsWith(path) : file === path) && !excluded.test(file);
const excluded = /(^|\/)(\.env(?:\.|$)|\.git(?:\/|$)|\.educame-agents(?:\/|$)|(?:credentials|secrets)(?:\.|\/|$))|\.(pem|key|p12|pfx|sqlite|dump)$/i;
const credential = /^\+(?!\+\+).*?(?:-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:sk-|ghp_|github_pat_|AIza)[A-Za-z0-9_-]{20,})/m;
const github = /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/i;
const testEnv = /^(path|pathext|systemroot|windir|comspec|home|userprofile|appdata|localappdata|temp|tmp|programfiles(?:\(x86\))?|programdata|playwright_browsers_path)$/i;

// Pruebas que un pendiente menciona: órdenes entre comillas invertidas o solo la ruta del archivo de prueba.
const mentionedChecks = item => {
  const quoted = [...String(item).matchAll(/`([^`\n]{4,300})`/g)].map(match => match[1].trim());
  const commands = quoted.filter(command => localTest(command));
  return [...new Set([...commands,
    ...[...String(item).matchAll(/(?:^|[\s(`«"'])((?:apps\/[\w-]+\/)?tests\/[\w.-]+\.test\.(?:cjs|mjs|js))(?=$|[\s)`»"',.;:])/g)]
      .map(match => match[1]).filter(file => !commands.some(command => command.includes(file)))
      .map(file => 'node --test --test-isolation=none ' + file).filter(command => localTest(command))])];
};

function localTest(command) {
  const parts = [];
  let token = '', quote = '', started = false;
  for (const char of command.trim()) {
    if (quote) {
      if (char === quote) quote = '';
      else token += char;
    } else if (char === '"' || char === "'") {
      quote = char;
      started = true;
    } else if (/\s/.test(char)) {
      if (started) parts.push(token);
      token = '';
      started = false;
    } else {
      token += char;
      started = true;
    }
  }
  if (quote) return;
  if (started) parts.push(token);
  const [program, ...args] = parts;
  if (/^npm(?:\.cmd)?$/i.test(program) && args.join(' ') === 'test') return [process.execPath, ['tests/run-unit.cjs']];
  if (/^node(?:\.exe)?$/i.test(program)) {
    if (args.join(' ') === 'tests/run-unit.cjs') return [process.execPath, args];
    const files = args.slice(1).filter(arg => !arg.startsWith('--'));
    if (args[0] === '--test' && files.length && args.slice(1).every(arg =>
      /^(?:tests|apps[\\/][\w-]+[\\/]tests)[\\/][\w/\\-]+(?:\.[\w-]+)*\.(?:cjs|mjs|js)$/.test(arg) ||
      /^--(?:test-isolation=none|test-concurrency=[1-4])$/.test(arg) ||
      /^--test-name-pattern=[^\x00-\x1f]{1,200}$/.test(arg))) return [process.execPath, args];
  }
  if (/^python(?:3)?$/i.test(program) && args[0] === '-m' && args[1] === 'pytest') {
    const normalized = args.map(arg => /^tests\/test_[\w-]+\.py$/.test(arg) ? 'backend/' + arg : arg);
    if (normalized.length > 2 && normalized.slice(2).every((arg, index) => arg === '-q' ||
        (arg === '-p' && normalized[index + 3] === 'no:cacheprovider') ||
        (arg === 'no:cacheprovider' && normalized[index + 1] === '-p') ||
        (arg === '-k' && /^[\w-]{1,60}$/.test(normalized[index + 3] || '')) || (normalized[index + 1] === '-k' && /^[\w-]{1,60}$/.test(arg)) ||
        /^backend\/tests(?:\/[\w-]+\.py)?$/.test(arg)) &&
        normalized.some(arg => arg.startsWith('backend/tests'))) return [program, normalized];
  }
}

export const canRevalidate = delivery => Boolean(delivery?.draft && delivery.implementation && !delivery.implementation.verified &&
  delivery.checks?.length && delivery.checks.every(check => typeof check.command === 'string' && localTest(check.command)));

export class ImplementationError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function createImplementation(root, directory, codex, { localRemote = false, onProgress = () => {}, onIntegrationUsage } = {}) {
  const worktrees = join(directory, 'worktrees');
  const hooks = join(directory, 'agent-empty-hooks');
  const git = (args, cwd = root, timeout = 60_000) => exec('git', ['-c', 'core.hooksPath=' + hooks,
    '-c', 'core.whitespace=blank-at-eol,blank-at-eof,space-before-tab,cr-at-eol', ...args], {
    cwd, windowsHide: true, timeout, maxBuffer: 8 * 1024 * 1024,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'Never' },
  }).then(({ stdout }) => stdout);
  const ref = async (name, cwd) => (await git(['rev-parse', '--verify', name], cwd)).trim();
  const branch = id => 'codex/educame-' + id;
  const receipt = id => join(worktrees, id + '.json');
  const worktree = id => join(worktrees, id);
  const pathsFor = app => app === 'control' ? terracePaths : [...commonPaths, ...(app === 'ecosistema'
    ? ['apps/', 'marketing/', 'admin/', 'scripts/educame-'] : products[app]?.paths || [])];

  async function runChecks(cwd, commands, progress = () => {}) {
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => testEnv.test(key)));
    env.NODE_PATH = join(root, 'node_modules');
    env.PYTHONPATH = join(cwd, 'backend');
    env.DATABASE_URL = 'sqlite+pysqlite:///:memory:';
    const results = [];
    for (const command of [...new Set(commands)]) {
      const test = localTest(command);
      if (!test) throw new ImplementationError(409, 'Hay una prueba que necesita ajustarse antes de ejecutarla en este equipo.');
      progress(command, results.length + 1, new Set(commands).size);
      const [program, args] = test;
      const result = await exec(program, args, { cwd, env, windowsHide: true, timeout: checkTimeout(command), maxBuffer: 4 * 1024 * 1024 })
        .then(({ stdout }) => ({ passed: true, ...(suggestionsFrom(stdout).length ? { suggestions: suggestionsFrom(stdout) } : {}) }), error => ({ passed: false,
          reason: error.killed ? 'timeout' : error.code === 'ENOENT' ? 'unavailable' : 'failed',
          diagnostic: String(error.stdout || error.stderr || error.message).slice(-6000) }));
      results.push({ command, ...result, source: 'local' });
    }
    return results;
  }

  async function base() {
    try { return await ref('HEAD'); }
    catch { throw new ImplementationError(409, 'El proyecto necesita una revisión de Git antes de implementar.'); }
  }

  async function commitBranch(artifact) {
    const name = 'refs/heads/' + artifact.branch;
    const current = await ref(name).catch(() => '');
    if (current === artifact.commit) return;
    if (current) throw new ImplementationError(409, 'La rama de esta entrega contiene otra revisión.');
    await git(['update-ref', name, artifact.commit, '0'.repeat(40)]);
  }

  // parent: la entrega que continúa un ajuste. Su copia arrancó en un punto de continuación propio, no en la base del lote.
  async function recover(task, parent) {
    if (!safeId.test(task.id)) return;
    const saved = await readFile(receipt(task.id), 'utf8').then(JSON.parse).catch(error => {
      if (error.code !== 'ENOENT') throw error;
    });
    if (!saved) {
      const cwd = worktree(task.id);
      const head = await ref('HEAD', cwd).catch(() => '');
      // HEAD solo vale como inicio si lo puso el panel: el inicio de la entrega anterior o un punto de continuación registrado.
      const trusted = sha.test(head) && sha.test(parent?.base || '') && (head === parent.start ||
        (await git(['for-each-ref', '--points-at', head, '--format=%(refname)', 'refs/educame/checkpoints/']).catch(() => '')).trim() !== '');
      const start = task.parentImplementation?.commit || (task.continuar && trusted ? head : task.baseRevision);
      if (!sha.test(start || '')) return;
      if (head !== start) return;
      return { uncertain: true, error: 'La ejecución se interrumpió. Conservamos la copia y sus cambios; puedes pedir que continúe desde esta entrega.',
        implementation: { branch: branch(task.id), base: task.parentImplementation?.base || (task.continuar && parent?.base) || task.baseRevision, start } };
    }
    if (saved.fingerprint !== task.fingerprint) return;
    const { result } = saved;
    if (result.implementation?.commit) await commitBranch(result.implementation);
    return result;
  }

  async function execute(task, baseRevision) {
    const cached = await recover(task);
    if (cached) return cached;
    const start = task.parentImplementation?.commit || baseRevision;
    const cwd = worktree(task.id);
    const allowed = pathsFor(task.app);
    await mkdir(worktrees, { recursive: true });
    await mkdir(hooks, { recursive: true });
    if (await access(cwd).then(() => true, error => {
      if (error.code !== 'ENOENT') throw error;
      return false;
    })) return { uncertain: true, error: 'Ya existe una copia aislada de este encargo. Revisa su contenido antes de repetirlo.' };
    await git(['worktree', 'add', '--detach', cwd, start], root, 120_000);
    const pending = { branch: branch(task.id), base: task.parentImplementation?.base || baseRevision, start };
    onProgress(task.id, 'Implementando los cambios.');
    return complete(task, task.contentEdit ? await task.contentEdit.apply(cwd) : await codex.implement(task, cwd, allowed), pending);
  }

  async function complete(task, output, pending) {
    const cwd = worktree(task.id), allowed = pathsFor(task.app);
    const progress = (_command, index, total) => onProgress(task.id, `Comprobando los cambios (${index}/${total}).`);
    if (task.qualityRequired && output.draft && !output.error && !output.uncertain) {
      const changed = async () => [...new Set([...(await git(['diff', '--name-only', '-z', 'HEAD'], cwd)).split('\0'),
        ...(await git(['ls-files', '--others', '--exclude-standard', '-z'], cwd)).split('\0')].filter(Boolean))];
      const safeFiles = async files => {
        if (files.length > 120 || files.some(file => task.app === 'control' ? !terraceFile(file) :
          excluded.test(file) || !allowed.some(prefix => file.startsWith(prefix)))) return false;
        for (const file of files) {
          const entry = await lstat(join(cwd, file)).catch(error => { if (error.code !== 'ENOENT') throw error; });
          if (entry && (!entry.isFile() || entry.size > 15 * 1024 * 1024 || relative(join(cwd, file), await realpath(join(cwd, file))))) return false;
        }
        return true;
      };
      const snapshot = async () => {
        const files = await changed();
        if (!await safeFiles(files)) return null;
        const hashes = [];
        for (const file of files) hashes.push([file, await readFile(join(cwd, file)).then(content => createHash('sha256').update(content).digest('hex'), error => {
          if (error.code !== 'ENOENT') throw error; return null;
        })]);
        return JSON.stringify([await ref('HEAD', cwd), await git(['status', '--porcelain', '-z'], cwd), hashes]);
      };
      const beforeHost = await snapshot();
      if (!beforeHost) return { ...output, implementation: pending, error: 'La entrega contiene archivos fuera del ámbito permitido o enlaces. Conservamos la copia.' };
      // Las pruebas que el agente no pudo lanzar y solo menciona en sus pendientes (`orden`) también se ejecutan aquí.
      const mentioned = (output.draft.pendientes || []).flatMap(mentionedChecks);
      const initialCommands = [...new Set([...(await qualityCommands(cwd, task.app, await changed())),
        ...(output.checks || []).map(check => check.command).filter(command => localTest(command)), ...mentioned])];
      // The reviewer must see host results, rather than treating sandbox EPERM as a product defect.
      const hostChecks = await runChecks(cwd, initialCommands, progress);
      const beforeReview = await snapshot();
      if (beforeReview !== beforeHost) return { ...output, implementation: pending, checks: hostChecks, error: 'La copia cambió durante las pruebas. Conservamos el trabajo para revisarlo.' };
      const implementationPending = output.draft.pendientes || [];
      // Si LA TERRAZA ya pasó las pruebas fuera del sandbox, «no pude abrir el navegador (EPERM)» es una nota, no un bloqueo.
      const hostPassed = hostChecks.length > 0 && hostChecks.every(check => check.passed);
      const ranHere = item => mentionedChecks(item).length > 0 && mentionedChecks(item).every(command => hostChecks.some(check => check.command === command && check.passed));
      const sandboxOnly = item => hostPassed && ((/EPERM|sandbox/i.test(item) && !/^\s*PREGUNTA\s*:/i.test(item)) ||
        // «¿Me autorizas a ejecutar `node --test …`?» ya está contestado: LA TERRAZA las ejecutó y pasaron.
        (/aprobaci|autoriz|permis|ejecut|probad/i.test(item) && ranHere(item)));
      onProgress(task.id, 'Revisando el resultado y sus comprobaciones.');
      const review = await codex.implement({ ...task, agente: 'revision', agentProfile: task.reviewerProfile || defaultAgents.revision, qualityRequired: false,
        encargo: 'Revisa y corrige la entrega: ' + task.encargo,
        contexto: 'Petición original: ' + task.encargo + '\n' + task.contexto + '\n' + (specialistAcceptance[task.agente] || specialistAcceptance.codex) +
          '\nRecibes comprobaciones_locales ejecutadas realmente por LA TERRAZA fuera del sandbox. Resuelve o conserva cada pendiente del implementador. ' +
          'Las pruebas locales con passed=true ya están comprobadas; no las dejes pendientes por una restricción EPERM de tu sandbox. ' +
          'La revisión automática es esta misma pasada y no es un pendiente. En pendientes deja solo defectos o decisiones todavía sin resolver. ' +
          'Usa notas para información que no bloquea: falta de publicación posterior, aprobación visual no exigida o funciones fuera del encargo. No las conviertas en nuevos requisitos. ' +
          'No elimines pruebas ni rebajes requisitos para aprobar la entrega.',
        revision: { encargo: task.encargo, borrador: output.draft, comprobaciones_locales: hostChecks } }, cwd, allowed);
      output = { ...output, ...combinedUsage(output, review, task.contentEdit && !output.usage && !output.executionQuota && !output.quotaReceipts) };
      if (!review.draft || review.error || review.uncertain) return { ...output, implementation: pending,
        checks: hostChecks, error: review.error || 'La revisión independiente no terminó. Conservamos el trabajo para continuar.', quality: { reviewed: false } };
      const files = await changed();
      const afterReview = await snapshot();
      if (!afterReview) return { ...output, implementation: pending, checks: hostChecks, error: 'La revisión contiene archivos fuera del ámbito permitido o enlaces. Conservamos la copia.' };
      const unchanged = afterReview === beforeReview;
      const commands = [...new Set([...(await qualityCommands(cwd, task.app, files)),
        ...[...(output.checks || []), ...(review.checks || [])].map(check => check.command).filter(command => localTest(command)), ...mentioned])];
      output = { ...output, quality: { reviewed: true, reviewer: task.reviewerProfile?.name || defaultAgents.revision.name,
        provider: task.provider || 'codex', model: task.providerModel || task.codexModel, summary: review.draft.resumen,
        reviewResponseId: review.responseId, hostChecks },
        draft: { ...output.draft, comprobaciones: [...output.draft.comprobaciones || [], ...review.draft.comprobaciones || []],
          pendientes: (review.draft.pendientes || []).filter(item => !sandboxOnly(item)),
          notas: [...new Set([...(output.draft.notas || []), ...(review.draft.notas || []), ...(review.draft.pendientes || []).filter(sandboxOnly),
            ...hostChecks.flatMap(check => (check.suggestions || []).map(text => 'Sugerencia de diseño (Impeccable): ' + text))])] } };
      output.quality.implementationPending = implementationPending;
      return finalize(task, output, pending, async location => {
        const reusable = unchanged ? new Map(hostChecks.map(check => [check.command, check])) : new Map();
        const fresh = await runChecks(location, commands.filter(command => !reusable.has(command)), progress);
        return commands.map(command => reusable.get(command) || fresh.find(check => check.command === command));
      });
    }
    return finalize(task, output, pending);
  }

  async function continuation(delivery) {
    const artifact = delivery.implementation;
    if (artifact?.verified) return { commit: artifact.commit, base: artifact.base };
    if (!safeId.test(delivery.id) || !sha.test(artifact?.base || '')) throw new ImplementationError(409, 'Esta entrega no tiene una copia que se pueda continuar.');
    const cwd = worktree(delivery.id);
    if (await ref('HEAD', cwd) !== (artifact.start || artifact.base)) throw new ImplementationError(409, 'La copia de la entrega cambió de revisión.');
    const files = [...new Set([...(await git(['diff', '--name-only', '-z', 'HEAD'], cwd)).split('\0'),
      ...(await git(['ls-files', '--others', '--exclude-standard', '-z'], cwd)).split('\0')].filter(Boolean))];
    if (!files.length) return { commit: artifact.start || artifact.base, base: artifact.base };
    const allowed = pathsFor(delivery.app);
    if (files.length > 120 || files.some(file => excluded.test(file) ||
        (delivery.app === 'control' ? !terraceFile(file) : !allowed.some(prefix => file.startsWith(prefix))))) {
      throw new ImplementationError(409, 'La copia incluye archivos que requieren una revisión antes de continuar.');
    }
    for (const file of files) {
      const entry = await lstat(join(cwd, file)).catch(error => { if (error.code !== 'ENOENT') throw error; });
      if (entry && (!entry.isFile() || entry.size > 15 * 1024 * 1024 || relative(join(cwd, file), await realpath(join(cwd, file))))) {
        throw new ImplementationError(409, 'La copia contiene un archivo que no se puede incorporar al ajuste.');
      }
    }
    await git(['add', '-A', '--', ...files.map(file => ':(literal)' + file)], cwd);
    if (credential.test(await git(['diff', '--cached', '--unified=0'], cwd))) throw new ImplementationError(409, 'La copia contiene una posible credencial.');
    const commit = (await git(['stash', 'create'], cwd)).trim();
    if (!sha.test(commit)) throw new ImplementationError(409, 'No se pudo guardar el punto de continuación.');
    await git(['update-ref', 'refs/educame/checkpoints/' + randomUUID(), commit]);
    return { commit, base: artifact.base };
  }

  async function resolveMerge(cwd, delivery) {
    const start = await ref('HEAD', cwd);
    const allowed = pathsFor(delivery.app);
    const output = await codex.implement({ id: delivery.id, app: delivery.app, agente: 'codex', provider: delivery.provider, providerModel: delivery.providerModel, codexModel: delivery.codexModel, integration: true,
      encargo: 'Integra la entrega en la versión actual sin perder cambios existentes.',
      contexto: 'Resuelve los conflictos del merge en curso. Conserva las funcionalidades y pruebas de ambas versiones. ' +
        'El encargo que se integra es: ' + delivery.encargo + '\n' + (delivery.draft?.entrega || '') +
        '\nEdita los archivos en conflicto; no hagas commits, no publiques ni cambies de revisión. No elimines pruebas para hacerlas pasar.'
    }, cwd, allowed);
    if (delivery.id) await onIntegrationUsage?.(delivery, output);
    if (output.error || output.uncertain || await ref('HEAD', cwd) !== start) {
      throw new ImplementationError(409, 'No se pudo integrar esta entrega automáticamente. Su código sigue guardado.');
    }
    const files = [...new Set((await git(['diff', '--name-only', 'HEAD'], cwd)).split(/\r?\n/).filter(Boolean))];
    const untracked = (await git(['ls-files', '--others', '--exclude-standard', '-z'], cwd)).split('\0').filter(Boolean);
    files.push(...untracked.filter(file => !files.includes(file)));
    if (files.length > 120 || files.some(file => excluded.test(file) ||
        (delivery.app === 'control' ? !terraceFile(file) : !allowed.some(prefix => file.startsWith(prefix))))) {
      throw new ImplementationError(409, 'La integración necesita una revisión de su alcance. Las copias están conservadas.');
    }
    for (const file of files) {
      const entry = await lstat(join(cwd, file)).catch(error => { if (error.code !== 'ENOENT') throw error; });
      if (entry && (!entry.isFile() || entry.size > 15 * 1024 * 1024 || relative(join(cwd, file), await realpath(join(cwd, file))))) {
        throw new ImplementationError(409, 'La integración contiene un archivo no permitido.');
      }
    }
    if (files.length) await git(['add', '-A', '--', ...files.map(file => ':(literal)' + file)], cwd);
    const patch = await git(['diff', '--cached', '--no-ext-diff', '--no-textconv', '--unified=0'], cwd);
    if (await git(['diff', '--name-only', '--diff-filter=U'], cwd) || credential.test(patch) ||
        /^\+(?:<<<<<<< |>>>>>>> |=======$)/m.test(patch)) throw new ImplementationError(409, 'La integración no se completó. Se ha conservado la copia para corregirla.');
    await git(['-c', 'commit.gpgsign=false', 'commit', '--no-edit'], cwd);
  }

  async function finalize(task, output, pending, rerun) {
    if (!output.draft) return { ...output, implementation: pending };
    const reject = error => ({ ...output, error, implementation: pending });
    if (task.qualityRequired && output.quality?.reviewed !== true) return reject('Falta completar la revisión independiente de este encargo.');
    if (task.qualityRequired && output.draft.pendientes?.length) return reject('La revisión conserva puntos pendientes. Pide que el agente los resuelva antes de subir.');
    const cwd = worktree(task.id);
    const allowed = pathsFor(task.app);
    if (await ref('HEAD', cwd) !== pending.start) return reject('La copia cambió de revisión durante el encargo. Requiere revisión manual.');
    const changedFiles = async () => new Set([
      ...(await git(['diff', '--name-only', '--no-renames', '-z', 'HEAD'], cwd)).split('\0').filter(Boolean),
      ...(await git(['ls-files', '--others', '--exclude-standard', '-z'], cwd)).split('\0').filter(Boolean),
    ]);
    let changes = await changedFiles();
    // Una iteración que solo comprueba lo ya hecho no es «sin cambios»: entrega lo de las iteraciones anteriores
    // desde la base, con las mismas comprobaciones de alcance, credenciales y pruebas.
    if (!changes.size && sha.test(pending.base || '') && pending.start !== pending.base &&
        await git(['merge-base', '--is-ancestor', pending.base, pending.start], cwd).then(() => true, () => false) &&
        (await git(['diff', '--name-only', pending.base, pending.start], cwd)).trim()) {
      await git(['reset', '--soft', pending.base], cwd);
      pending = { ...pending, start: pending.base };
      changes = await changedFiles();
    }
    if (!changes.size) return reject('El agente entregó una revisión sin cambios de código.');
    const files = [...changes];
    if (task.contentEdit) {
      try { await task.contentEdit.verify(cwd, files); }
      catch (error) { return reject(error.message); }
    }
    if (files.length > 120 || files.some(file => task.app === 'control' ? !terraceFile(file) :
      excluded.test(file) || !allowed.some(prefix => file.startsWith(prefix)))) {
      return reject('La entrega contiene archivos fuera del ámbito permitido. La copia aislada conserva los cambios.');
    }
    for (const file of files) {
      const entry = await lstat(join(cwd, file)).catch(error => { if (error.code !== 'ENOENT') throw error; });
      if (entry && (!entry.isFile() || entry.size > 15 * 1024 * 1024 || relative(join(cwd, file), await realpath(join(cwd, file))))) {
        return reject('La entrega contiene un enlace, un archivo especial o un archivo demasiado grande.');
      }
    }
    // Un agente en Windows puede escribir CRLF en archivos que el repositorio guarda con LF; Git lo marcaría como
    // error de formato. Se respeta el final de línea que el archivo ya tiene (o LF si es nuevo).
    for (const file of files) {
      const content = await readFile(join(cwd, file)).catch(() => null);
      if (!content || content.includes(0) || !content.includes('\r\n')) continue;
      const previous = await git(['show', 'HEAD:' + file], cwd).catch(() => '');
      if (previous.includes('\r\n')) continue;
      await writeFile(join(cwd, file), content.toString('utf8').replace(/\r\n/g, '\n'));
    }
    const literal = files.map(file => ':(literal)' + file);
    await git(['add', '-A', '--', ...literal], cwd);
    const staged = await git(['diff', '--cached', '--no-renames', '--unified=0', '--', ...literal], cwd);
    if (credential.test(staged)) return reject('Hay un valor que parece una credencial. La entrega requiere revisión.');
    if (!(await git(['diff', '--cached', '--check'], cwd).then(() => true, () => false))) return reject('Git encontró errores de formato en la entrega.');
    if (rerun) {
      const tree = await git(['write-tree'], cwd);
      output.checks = await rerun(cwd);
      const clean = await git(['diff', '--quiet'], cwd).then(() => true, () => false);
      const after = await changedFiles();
      if (!clean || files.length !== after.size || files.some(file => !after.has(file)) ||
          await ref('HEAD', cwd) !== pending.start || await git(['write-tree'], cwd) !== tree) {
        return reject('La copia cambió durante las pruebas. Revísala antes de volver a comprobar.');
      }
    }
    if (!output.checks?.length) return reject('Falta una prueba ejecutada con éxito dentro de la copia aislada.');
    if (output.checks.some(check => !check.passed)) return reject('Quedan pruebas con errores. La copia aislada conserva los cambios.');
    const author = task.contentEdit ? null : ({ codex: 'Codex', 'claude-local': 'Claude', claude: 'Claude', openai: 'OpenAI API' })[task.provider || 'codex'];
    await git(['-c', 'commit.gpgsign=false', 'commit', '-m', 'Educame: ' + task.agente + ' · ' + task.encargo.replace(/\s+/g, ' ').slice(0, 95),
      ...(author ? ['-m', 'Agente: ' + author] : [])], cwd);
    const commit = await ref('HEAD', cwd);
    const result = { ...output, implementation: { ...pending, commit, files, verified: true } };
    const temp = receipt(task.id) + '.' + randomUUID() + '.tmp';
    await writeFile(temp, JSON.stringify({ fingerprint: task.fingerprint, result }), { flush: true });
    await rename(temp, receipt(task.id));
    await commitBranch(result.implementation);
    return result;
  }

  async function revalidate(delivery) {
    if (!safeId.test(delivery.id) || !canRevalidate(delivery)) throw new ImplementationError(409, 'Esta entrega necesita un seguimiento que añada o corrija las pruebas.');
    const recovered = await recover(delivery);
    if (recovered?.implementation?.verified) return recovered;
    const { base, branch: name, start = base } = delivery.implementation;
    if (name !== branch(delivery.id) || !sha.test(base) || !sha.test(start)) {
      throw new ImplementationError(409, 'No se puede verificar el origen de esta copia.');
    }
    const { draft, responseId, usage, tokens, executionQuota, quotaReceipts, checks, quality } = delivery;
    if (delivery.qualityRequired && (!quality?.reviewed || draft.pendientes?.length)) {
      return complete(delivery, { draft, responseId, usage, tokens, executionQuota, quotaReceipts, checks }, { base, branch: name, start });
    }
    return finalize(delivery, { draft, responseId, usage, tokens, executionQuota, quotaReceipts, checks, quality }, { base, branch: name, start },
      cwd => runChecks(cwd, checks.map(check => check.command)));
  }

  async function repair(delivery) {
    const { base, branch: name, start = base } = delivery.implementation;
    if (!safeId.test(delivery.id) || name !== branch(delivery.id) || !sha.test(start) ||
        await ref('HEAD', worktree(delivery.id)) !== start) throw new ImplementationError(409, 'La copia cambió; se conserva para revisión.');
    const checks = (delivery.checks || []).filter(check => localTest(check.command));
    if (!checks.length) throw new ImplementationError(409, 'El encargo necesita una comprobación compatible.');
    let result = await codex.implement({ ...delivery, agente: delivery.agente || 'codex', repair: true,
      encargo: 'Completa y corrige este encargo: ' + delivery.encargo,
      contexto: 'Continúa el código existente. Completa el objetivo original y corrige las pruebas que fallan sin eliminarlas. ' +
        'No hagas commits ni publiques. Las pruebas se ejecutarán también fuera del sandbox.\n' +
        JSON.stringify(checks.filter(check => !check.passed).map(({ command, diagnostic, reason }) => ({ command, diagnostic, reason })))
    }, worktree(delivery.id), pathsFor(delivery.app));
    result = { ...result, ...combinedUsage(delivery, result) };
    if (result.error || result.uncertain || !result.draft) return { ...delivery,
      usage: result.usage, tokens: result.tokens, executionQuota: result.executionQuota, quotaReceipts: result.quotaReceipts,
      error: result.error || 'No se pudo terminar la corrección automática.' };
    if (delivery.qualityRequired) return complete(delivery, { ...result, checks: [...checks, ...(result.checks || [])] }, { base, branch: name, start });
    const commands = [...new Set([...checks, ...(result.checks || [])].map(check => check.command).filter(command => localTest(command)))];
    return finalize(delivery, result, { base, branch: name, start }, cwd => runChecks(cwd, commands));
  }

  async function push(id, artifact) {
    if (!safeId.test(id) || artifact?.branch !== branch(id) || !sha.test(artifact?.commit || '') || !sha.test(artifact?.base || '')) {
      throw new ImplementationError(409, 'La entrega no tiene una revisión lista para subir.');
    }
    const name = 'refs/heads/' + artifact.branch;
    if (await ref(name).catch(() => '') !== artifact.commit) throw new ImplementationError(409, 'La rama local ya no coincide con la entrega.');
    const pushUrl = (await git(['remote', 'get-url', '--push', 'origin']).catch(() => '')).trim();
    const repo = github.exec(pushUrl)?.[1];
    if (!repo && !localRemote) throw new ImplementationError(409, 'Configura un remoto origin de GitHub para subir la rama.');
    const remote = async () => (await git(['ls-remote', '--heads', 'origin', name], root, 35_000)).split(/\s+/)[0];
    try {
      const previous = await remote();
      if (previous && previous !== artifact.commit) throw new ImplementationError(409, 'GitHub ya tiene otra revisión en esa rama.');
      if (!previous) {
        try {
          await git(['push', '--force-with-lease=' + name + ':', 'origin', artifact.commit + ':' + name], root, 120_000);
        } catch (error) {
          if (await remote() !== artifact.commit) throw error;
        }
      }
      if (await remote() !== artifact.commit) throw new Error('unexpected remote');
    } catch (error) {
      if (error instanceof ImplementationError) throw error;
      throw new ImplementationError(502, 'No se pudo verificar la subida a GitHub. Reintenta la misma entrega para comprobarla.');
    }
    const link = repo ? 'https://github.com/' + repo : '';
    return { branch: artifact.branch, commit: artifact.commit, url: link && link + '/compare/main...' + encodeURIComponent(artifact.branch) + '?expand=1' };
  }

  async function review(artifact) {
    if (!artifact?.verified || !sha.test(artifact.commit) || !sha.test(artifact.base) ||
        !(await git(['merge-base', '--is-ancestor', artifact.base, artifact.commit]).then(() => true, () => false))) {
      throw new ImplementationError(409, 'No se pudo verificar el historial de la entrega.');
    }
    const patch = await git(['diff', '--no-ext-diff', '--no-textconv', '--no-renames', artifact.base, artifact.commit]);
    return { patch: patch.slice(0, 90_000), truncated: patch.length > 90_000 };
  }

  async function terraceRevision(artifact) {
    if (!artifact?.verified || !sha.test(artifact.commit) || !sha.test(artifact.base) ||
        await ref(artifact.commit + '^').catch(() => '') !== artifact.base) {
      throw new ImplementationError(409, 'La propuesta de LA TERRAZA todavía no tiene un commit verificable.');
    }
    const files = (await git(['diff', '--name-only', '--no-renames', '-z', artifact.base, artifact.commit])).split('\0').filter(Boolean);
    if (!files.length || files.some(file => !terraceFile(file))) throw new ImplementationError(409, 'La propuesta contiene archivos fuera de LA TERRAZA.');
    return files;
  }

  async function reviewTerrace(artifact) {
    const files = await terraceRevision(artifact);
    return { files, ...await review(artifact) };
  }

  async function verifiedWorktree(id, artifact) {
    const cwd = worktree(id);
    return await ref('HEAD', cwd).catch(() => '') === artifact.commit &&
      !(await git(['status', '--porcelain'], cwd)).trim();
  }

  async function applyTerrace(artifact, published) {
    await terraceRevision(artifact);
    const head = await base();
    if ((await git(['branch', '--show-current'])).trim() !== 'main') {
      throw new ImplementationError(409, 'Abre la rama main del proyecto antes de aplicar la propuesta.');
    }
    const target = published || artifact.commit;
    if (await git(['merge-base', '--is-ancestor', target, head]).then(() => true, () => false)) return;
    if (published && await ref('refs/remotes/origin/main').catch(() => '') !== published) {
      throw new ImplementationError(409, 'La versión de GitHub cambió. Vuelve a comprobar la entrega.');
    }
    if (!published && head !== artifact.base) throw new ImplementationError(409, 'La revisión local cambió. Fusiona la entrega en GitHub y actualiza desde allí, o pide una propuesta sobre el código actual.');
    if ((await git(['status', '--porcelain', '--untracked-files=no'])).trim()) {
      throw new ImplementationError(409, 'Hay cambios de Git sin guardar. Guarda tu trabajo antes de aplicar la propuesta.');
    }
    try { await git(['merge', '--ff-only', target]); }
    catch { throw new ImplementationError(409, 'Git no pudo aplicar esta revisión. Comprueba la rama y los archivos locales.'); }
    return true;
  }

  return { base, execute, recover, revalidate, repair, continuation, resolveMerge, runChecks, push, worktree, verifiedWorktree, review, reviewTerrace, applyTerrace };
}
