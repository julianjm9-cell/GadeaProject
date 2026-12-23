import { access, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { OperationError } from './operations.mjs';
import { runCommand } from './run-command.mjs';

// Con tiempo límite para todo el árbol: un git colgado (fetch, credenciales) no bloquea la subida para siempre.
const exec = runCommand;
// Las tres formas invocan tests/run-unit.cjs en el ejecutor local.
export function publicationChecks(sources, withUnit) {
  const commands = new Set(withUnit ? ['npm.cmd test'] : []);
  for (const { checks } of sources) for (const { command } of checks) {
    commands.add(/^(?:npm(?:\.cmd)? test|node(?:\.exe)? tests\/run-unit\.cjs)$/.test(command) ? 'npm.cmd test' : command);
  }
  return [...commands];
}
const stateKey = 'simple-publication-v1';
const lastPublishedKey = stateKey + '-last-published';
const queuedKey = stateKey + '-queued';
const revision = /^[a-f0-9]{40}$/;
const privateFile = /(^|\/)(\.env(?:\.|$)|\.git(?:\/|$)|\.educame-agents(?:\/|$)|(?:secrets|credentials)(?:\.|\/|$))|\.(?:pem|key|p12|pfx|sqlite|dump)$/i;
const credential = /^\+(?!\+\+).*?(?:-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:sk-|ghp_|github_pat_|AIza)[A-Za-z0-9_-]{20,})/m;

export function createPublication({ root, directory, store, implementation, readDelivery, revalidate, repair, assertIdle,
  onApplied, localRemote = false }) {
  let active;
  let pumping;
  const pending = () => store.operation(queuedKey);
  const git = (args, cwd = root) => exec('git', ['-c', 'core.hooksPath=' + join(directory, 'agent-empty-hooks'),
    '-c', 'commit.gpgsign=false', ...args], { cwd, windowsHide: true, timeout: 120_000, maxBuffer: 8 * 1024 * 1024,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'Never' } }).then(result => result.stdout.trim());
  const read = () => store.operation(stateKey);
  const livePublication = () => {
    const job = read();
    if (!['preparing', 'publishing'].includes(job?.state) || !Number.isInteger(job.workerPid)) return false;
    try { process.kill(job.workerPid, 0); return true; } catch { return false; }
  };
  const save = update => {
    const next = { ...read(), ...update, updatedAt: new Date().toISOString() };
    store.writeOperation(stateKey, next);
    return next;
  };
  const cwdFor = id => join(directory, 'worktrees', 'publication-' + id);
  const ancestor = (before, after, cwd) => git(['merge-base', '--is-ancestor', before, after], cwd).then(() => true, () => false);
  const remoteHead = async () => (await git(['ls-remote', '--heads', 'origin', 'refs/heads/main'])).split(/\s/)[0];
  async function sync() {
    const url = await git(['remote', 'get-url', '--push', 'origin']);
    if (!localRemote && !/^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)[\w.-]+\/[\w.-]+(?:\.git)?$/.test(url)) {
      throw new OperationError(409, 'El proyecto necesita su repositorio de GitHub configurado.');
    }
    await git(['fetch', '--no-tags', '--no-recurse-submodules', 'origin', '+refs/heads/main:refs/remotes/origin/main']);
    return git(['rev-parse', 'refs/remotes/origin/main']);
  }
  async function clean() {
    if (await git(['branch', '--show-current']) !== 'main' || await git(['status', '--porcelain', '--untracked-files=no'])) {
      throw new OperationError(409, 'Hay trabajo local pendiente de guardar. Conserva esos cambios antes de preparar la publicación.');
    }
    return git(['rev-parse', 'HEAD']);
  }
  function status() {
    const queued = pending();
    if (queued) return { ...queued, lastPublished: store.operation(lastPublishedKey) };
    const job = read();
    if (!active && !livePublication() && ['preparing', 'publishing'].includes(job?.state)) {
      return save({ state: job.state === 'publishing' ? 'retry' : 'failed',
        message: 'El proceso se interrumpió. Puedes retomarlo desde aquí.' });
    }
    return job ? { ...job, lastPublished: store.operation(lastPublishedKey) } : job;
  }
  function background(action) {
    save({ workerPid: process.pid });
    active = Promise.resolve().then(action).catch(error => {
      const publishing = read()?.state === 'publishing';
      save({ state: publishing ? 'retry' : 'failed', message: error.status ? error.message :
        'No se pudo completar este paso. Comprueba el acceso a GitHub y vuelve a intentarlo.' });
    }).finally(() => { active = null; });
  }
  async function prepare({ keys, uploadId = null }) {
    if (!Array.isArray(keys) || keys.length > 12 || keys.some(key => !/^implementacion\/[a-z0-9][a-z0-9-]{0,63}$/.test(key)) ||
        new Set(keys).size !== keys.length) throw new OperationError(400, 'Selecciona las entregas que quieres preparar.');
    if (active || livePublication()) throw new OperationError(409, 'Los cambios ya se están procesando.');
    assertIdle();
    const id = randomUUID();
    save({ id, uploadId, undoOf: null, undoSources: [], state: 'preparing', phase: 'Preparando cambios', keys, sources: [], files: [], checks: [], candidate: null,
      message: '', root: null, remote: null, requiresRestart: false, requiresWeb: false, acceptedAt: null,
      startedAt: new Date().toISOString(), preparedAt: null, publishedAt: null, localCommits: 0 });
    background(async () => {
      const head = await clean();
      const remote = await sync();
      const sources = [];
      for (const [index, key] of keys.entries()) {
        save({ phase: 'Comprobando entrega ' + (index + 1) + ' de ' + keys.length });
        let delivery = await readDelivery(key);
        if (!delivery.implementation?.verified) delivery = await revalidate(delivery);
        if (!delivery.implementation?.verified && repair) {
          save({ phase: 'Corrigiendo automáticamente el encargo ' + (index + 1) + ' de ' + keys.length });
          delivery = await repair(delivery);
        }
        if (!delivery.implementation?.verified) throw new OperationError(409,
          'Una entrega necesita ajustes porque sus pruebas siguen fallando. Abre el resultado y escribe qué debe corregir el agente.');
        await implementation.review(delivery.implementation);
        if (await git(['rev-parse', 'refs/heads/' + delivery.implementation.branch]) !== delivery.implementation.commit) {
          throw new OperationError(409, 'La revisión de una entrega cambió. Vuelve a prepararla.');
        }
        sources.push({ key, commit: delivery.implementation.commit, title: delivery.draft?.resumen || delivery.encargo, app: delivery.app,
          provider: delivery.provider || 'codex', providerModel: delivery.providerModel || delivery.codexModel,
          quality: delivery.quality, checks: delivery.checks || [] });
      }
      const cwd = cwdFor(id);
      await mkdir(join(directory, 'worktrees'), { recursive: true });
      await git(['worktree', 'add', '--detach', cwd, head]);
      save({ phase: 'Uniendo los cambios', root: head, remote, sources });
      for (const commit of [remote, ...sources.map(item => item.commit)]) {
        if (!(await ancestor(commit, await git(['rev-parse', 'HEAD'], cwd), cwd))) {
          try { await git(['merge', '--no-edit', commit], cwd); }
          catch {
            if (!await git(['diff', '--name-only', '--diff-filter=U'], cwd)) throw new OperationError(409, 'No se pudo unir la versión. Los cambios están guardados.');
            save({ phase: 'Adaptando los cambios a la versión actual' });
            const source = sources.find(item => item.commit === commit);
            const delivery = source ? await readDelivery(source.key) : { app: 'ecosistema',
              provider: sources[0]?.provider || 'codex', providerModel: sources[0]?.providerModel,
              encargo: 'Integra las versiones local y remota conservando sus cambios.' };
            await implementation.resolveMerge(cwd, delivery);
          }
        }
      }
      const candidate = await git(['rev-parse', 'HEAD'], cwd);
      const files = (await git(['diff', '--name-only', '--no-renames', remote, candidate], cwd)).split('\n').filter(Boolean);
      const patch = await git(['diff', '--no-ext-diff', '--no-textconv', '--unified=0', remote, candidate], cwd);
      if (files.some(file => privateFile.test(file)) || credential.test(patch)) {
        throw new OperationError(409, 'La publicación contiene un archivo privado o una posible credencial. Requiere revisión.');
      }
      try { await git(['diff', '--check', remote, candidate], cwd); }
      catch { throw new OperationError(409, 'Hay errores de formato que deben corregirse antes de publicar.'); }
      const withUnit = files.length && await access(join(cwd, 'tests/run-unit.cjs')).then(() => true, () => false);
      const commands = publicationChecks(sources, withUnit);
      if (files.length && !commands.length) throw new OperationError(409, 'Esta versión necesita una comprobación antes de publicarse.');
      const checks = files.length ? await implementation.runChecks(cwd, commands, (_, index, total) =>
        save({ phase: 'Revisando los cambios (' + index + '/' + total + ')' })) : [];
      // Con el equipo cargado algunas pruebas fallan por tiempo: las que fallan se repiten una vez antes de decidir.
      const failed = checks.filter(check => !check.passed);
      if (failed.length) {
        let retryIndex = 0;
        const again = await implementation.runChecks(cwd, failed.map(check => check.command), () =>
          save({ phase: 'Repitiendo las pruebas que fallaron (' + (++retryIndex) + '/' + failed.length + ')' }));
        for (const result of again) checks.splice(checks.findIndex(check => check.command === result.command), 1, { ...result, retried: true });
      }
      save({ checks });
      if (checks.some(check => !check.passed)) throw new OperationError(409, checks.every(check => check.passed || check.reason === 'timeout') ?
        'Las pruebas agotaron el tiempo de espera con el equipo ocupado. Se reintentará la subida.' :
        'La versión conjunta tiene una prueba pendiente. Pide ajustes antes de aceptarla.');
      if (await git(['status', '--porcelain'], cwd) || await git(['rev-parse', 'HEAD'], cwd) !== candidate) {
        throw new OperationError(409, 'Las pruebas modificaron la copia. Vuelve a revisar y preparar los cambios.');
      }
      const localFiles = (await git(['diff', '--name-only', head, candidate], cwd)).split('\n');
      save({ state: 'ready', phase: 'Lista para aceptar', candidate, files, checks, preparedAt: new Date().toISOString(),
        localCommits: Number(await git(['rev-list', '--count', remote + '..' + head], cwd)),
        requiresRestart: localFiles.some(file => file.startsWith('scripts/educame-dashboard') || file === 'scripts/educame-agents.mjs'),
        requiresWeb: files.some(file => /^(?:apps\/|backend\/|admin\/|marketing\/|infra\/|docker-compose|compose\.)/.test(file)) });
      if (uploadId) await publish(read());
    });
    return read();
  }
  async function accept({ id, candidate }) {
    const plan = status();
    if (plan?.id !== id || !revision.test(candidate || '') || plan.candidate !== candidate) {
      throw new OperationError(409, 'La versión cambió. Vuelve a comprobar los cambios antes de aceptarlos.');
    }
    if (plan.state === 'published') return plan;
    if (active) {
      if (plan.state === 'publishing') return plan;
      throw new OperationError(409, 'Espera a que terminen las comprobaciones.');
    }
    if (!['ready', 'retry'].includes(plan.state)) throw new OperationError(409, 'Comprueba los cambios antes de aceptarlos.');
    assertIdle();
    save({ state: 'publishing', phase: 'Aplicando y publicando', message: '', acceptedAt: plan.acceptedAt || new Date().toISOString() });
    background(() => publish(plan));
    return read();
  }
  async function publish(plan) {
      const candidate = plan.candidate;
      save({ state: 'publishing', phase: 'Subiendo cambios', acceptedAt: plan.acceptedAt || new Date().toISOString() });
      const head = await clean();
      if (![plan.root, candidate].includes(head)) throw new OperationError(409, 'La versión local cambió. Prepara de nuevo los cambios.');
      for (const item of plan.sources) {
        const delivery = await readDelivery(item.key);
        if (delivery.implementation?.commit !== item.commit) throw new OperationError(409, 'Una entrega cambió después de la comprobación.');
        const review = store.board().reviews[item.key];
        if (review?.decision === 'descartada') throw new OperationError(409, 'Una entrega está descartada; quítala de la subida.');
        if (review?.decision === 'cambios' && review.date > plan.preparedAt) throw new OperationError(409, 'Se pidieron ajustes después de preparar la versión.');
      }
      let online = await remoteHead();
      if (online !== plan.remote && online !== candidate) throw new OperationError(409, 'GitHub tiene cambios nuevos. Vuelve a preparar para incluirlos.');
      if (head !== candidate) {
        await git(['merge', '--ff-only', candidate]);
        if (plan.requiresRestart) onApplied();
      }
      if (online !== candidate) {
        try { await git(['push', 'origin', candidate + ':refs/heads/main']); }
        catch {
          online = await remoteHead();
          if (online !== candidate) throw new OperationError(502, 'Los cambios están aplicados en este equipo y falta confirmar la subida. Pulsa Reintentar publicación.');
        }
      }
      if (await remoteHead() !== candidate) throw new OperationError(409, 'GitHub cambió durante la publicación. Vuelve a comprobar el estado.');
      await git(['fetch', '--no-tags', 'origin', '+refs/heads/main:refs/remotes/origin/main']);
      store.transaction(() => {
        const board = store.board();
        const reviews = { ...board.reviews }, pushes = { ...board.pushes };
        for (const item of plan.sources) {
          const delivery = item.key.slice('implementacion/'.length);
          reviews[item.key] = { decision: 'aprobada', commit: item.commit, note: '', date: new Date().toISOString() };
          pushes[item.key] = { ...pushes[item.key], branch: 'codex/educame-' + delivery, commit: item.commit,
            app: item.app, integratedRevision: candidate };
        }
        for (const item of plan.undoSources || []) {
          pushes[item.key] = { ...pushes[item.key], undoneRevision: candidate };
          reviews[item.key] = { decision: 'cambios', note: 'Subida deshecha', commit: item.commit, date: new Date().toISOString() };
        }
        store.writeBoard({ ...board, revision: board.revision + 1, reviews, pushes });
      });
      save({ state: 'published', phase: 'Cambios publicados', message: '', publishedAt: new Date().toISOString() });
      if (plan.files?.length || plan.undoOf) store.writeOperation(lastPublishedKey, read());
  }
  async function undo({ id, candidate }) {
    const current = status();
    if (current?.undoOf === id) return current;
    const previous = store.operation(lastPublishedKey) || current;
    if (active) throw new OperationError(409, 'Espera a que termine la operación actual.');
    assertIdle();
    if (previous?.state !== 'published' || previous.undoOf || previous.id !== id || previous.candidate !== candidate) {
      throw new OperationError(409, 'La última subida cambió. Actualiza el panel antes de deshacer.');
    }
    const undoId = randomUUID();
    save({ id: undoId, undoOf: id, state: 'preparing', phase: 'Preparando la versión anterior',
      candidate: null, uploadId: null, keys: [], sources: [], message: '' });
    background(async () => {
      const head = await clean();
      const remote = await sync();
      if (head !== candidate || remote !== candidate) throw new OperationError(409,
        'Hay cambios posteriores a esta subida. No se pueden deshacer automáticamente.');
      const cwd = cwdFor(undoId);
      await git(['worktree', 'add', '--detach', cwd, head]);
      await git(['read-tree', '--reset', '-u', previous.remote], cwd);
      await git(['commit', '--allow-empty', '-m', 'Deshacer última subida de Educame'], cwd);
      const corrected = await git(['rev-parse', 'HEAD'], cwd);
      const files = (await git(['diff', '--name-only', head, corrected], cwd)).split('\n').filter(Boolean);
      const commands = await access(join(cwd, 'tests/run-unit.cjs')).then(() => ['npm.cmd test'], () => []);
      const checks = await implementation.runChecks(cwd, commands, () => save({ phase: 'Comprobando la versión anterior' }));
      if (checks.some(check => !check.passed) || await git(['status', '--porcelain'], cwd) ||
          await git(['rev-parse', 'HEAD'], cwd) !== corrected ||
          await git(['rev-parse', 'HEAD^{tree}'], cwd) !== await git(['rev-parse', previous.remote + '^{tree}'], cwd)) {
        throw new OperationError(409, 'La versión anterior no superó las comprobaciones. Se conserva la subida actual.');
      }
      save({ root: head, remote, candidate: corrected, files, checks, sources: [], undoSources: previous.sources,
        requiresRestart: previous.requiresRestart, requiresWeb: previous.requiresWeb, preparedAt: new Date().toISOString() });
      await publish(read());
    });
    return read();
  }
  async function upload({ keys, id }) {
    if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id || '')) throw new OperationError(400, 'La solicitud de subida no es válida.');
    if (!Array.isArray(keys) || !keys.length || keys.length > 12 || new Set(keys).size !== keys.length ||
        keys.some(key => !/^implementacion\/[a-z0-9][a-z0-9-]{0,63}$/.test(key))) throw new OperationError(400, 'Selecciona las entregas que quieres subir.');
    if (pending()) {
      if (pending().uploadId === id && JSON.stringify(pending().keys) === JSON.stringify(keys)) return status();
      throw new OperationError(409, 'Ya hay una subida guardada en espera. Se realizará al terminar el trabajo actual.');
    }
    const current = status();
    if (current?.uploadId === id) {
      if (JSON.stringify(current.keys) !== JSON.stringify(keys)) throw new OperationError(409, 'La selección de cambios cambió.');
      if (active || livePublication() || current.state === 'published' || current.state === 'failed') return current;
      if (['ready', 'retry'].includes(current.state)) return accept({ id: current.id, candidate: current.candidate });
    }
    try { assertIdle(); }
    catch (error) {
      if (error.status !== 409 || active) throw error;
      // Resolve keys now, so only existing deliveries enter this durable queue.
      await Promise.all(keys.map(readDelivery));
      store.writeOperation(queuedKey, { id, uploadId: id, keys, state: 'queued',
        phase: 'Subida guardada. Continuará al terminar el trabajo actual.', queuedAt: new Date().toISOString() });
      return status();
    }
    return prepare({ keys, uploadId: id });
  }
  function pump() {
    if (pumping) return pumping;
    pumping = (async () => {
      const queued = pending();
      if (!queued || active || livePublication()) return;
      try { assertIdle(); }
      catch (error) { if (error.status === 409) return; throw error; }
      store.writeOperation(queuedKey, null);
      try { await prepare({ keys: queued.keys, uploadId: queued.uploadId }); }
      catch (error) {
        if (error.status === 409) store.writeOperation(queuedKey, queued);
        else save({ ...queued, state: 'failed', message: error.message });
      }
    })().finally(() => { pumping = undefined; });
    return pumping;
  }
  return { status, prepare, accept, upload, undo, pump, busy: (includeQueued = true) => Boolean(active || livePublication() || (includeQueued && pending())),
    async wait() { await pumping; await active; } };
}
