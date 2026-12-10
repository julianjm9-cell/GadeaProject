const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { mkdtemp, mkdir, readFile, writeFile, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { once } = require('node:events');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');

const fixtureKey = 'terrace-chat-v1';
const revision = 'a'.repeat(40);
async function temporary(t, beforeRemove = async () => {}) {
  const directory = await mkdtemp(join(tmpdir(), 'educame-dots-'));
  t.after(async () => { await beforeRemove(); await rm(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); });
  return directory;
}
async function fixture(t) {
  let finish = async () => {};
  const directory = await temporary(t, () => finish());
  const { openPanelStore } = await import('../scripts/educame-dashboard/store.mjs');
  const { createDots } = await import('../scripts/educame-dashboard/dots.mjs');
  const { createChat } = await import('../scripts/educame-dashboard/chat.mjs');
  let store, chat, dots;
  const batches = [], calls = [];
  const catalog = { apps: [{ id: 'ingles', name: 'Inglés', product: 'CAMBRIDGE', existing: true },
    { id: 'gadeos', name: 'Personal', product: 'GADEOS', personal: true }] };
  const adapter = { status: async () => ({ ready: true }), models: async () => [{ id: 'ficticio', recommended: true }],
    coordinate: async ({ text }) => {
      calls.push(text);
      return { plan: text.includes('aclaración') && !text.includes('Tema de vocabulario') ? { action: 'clarify', reply: '¿Qué tema?', tasks: [] } :
        { action: 'implement', reply: 'En cola', tasks: [{ app: 'ingles', agent: 'juegos', request: text, after: null }] } };
    } };
  const providers = { get: () => adapter, choose: async () => ({ provider: 'codex', model: 'ficticio' }),
    list: async () => [{ id: 'codex', label: 'Codex', ready: true, privateCredential: 'NEVER_EXPORT' }] };
  function open() {
    store = openPanelStore(directory, { tasks: [], memory: [], reviews: {}, pushes: {}, revision: 0 });
    chat = createChat({ store, codex: adapter, providers, appCatalog: () => catalog, instance: randomUUID(),
      runner: { start: async batch => { batches.push(batch); return { id: 'batch-' + batches.length, state: 'queued' }; } },
      readDelivery: async () => null, assertIdle() {} });
    dots = createDots({ directory, store, chat, providers, appCatalog: { read: () => catalog },
      deploymentStatus: async () => ({ state: 'synced', hostinger: { revision } }),
      fetchImpl: async () => Response.json({ apps: { CAMBRIDGE: { paused: false, private: false } } }) });
    return dots;
  }
  async function close() { chat.close(); await chat.wait(); store.close(); }
  open(); finish = close;
  return { directory, batches, calls, providers, get dots() { return dots; }, get store() { return store; }, get chat() { return chat; },
    async restart() { await close(); open(); } };
}

test('Dots usa la cola real, conserva IDs tras reiniciar y no reenvía ni siquiera un fallo ya registrado', async t => {
  const f = await fixture(t);
  await f.dots.configure(true, 'http://127.0.0.1:4317');
  const savedToken = JSON.parse(await readFile(join(f.directory, 'dots-client.json'))).token;
  const input = { id: randomUUID(), app: 'ingles', text: 'Mejora las pistas' };
  await Promise.all([f.dots.call({ tool: 'encargar', input }), f.dots.call({ tool: 'encargar', input })]);
  await f.chat.wait();
  assert.equal(f.batches.length, 1);
  assert.equal(f.store.operation(fixtureKey).length, 1);
  assert.equal(f.batches[0].tasks[0].app, 'ingles');
  await f.restart();
  f.dots.authorize('Bearer ' + savedToken);
  await f.dots.call({ tool: 'encargar', input });
  assert.equal(f.batches.length, 1);
  await assert.rejects(f.dots.call({ tool: 'encargar', input: { ...input, text: 'Otra petición' } }), { status: 409 });
  const rows = f.store.operation(fixtureKey);
  f.store.writeOperation(fixtureKey, [{ ...rows[0], state: 'error', reply: 'Error ficticio' }]);
  await f.dots.call({ tool: 'encargar', input });
  assert.equal(f.batches.length, 1);
  assert.equal((await f.dots.call({ tool: 'encargo', input: { id: input.id } })).state, 'error');
});

test('Dots recupera un envío interrumpido antes del chat y responde una aclaración sin duplicar la tarea', async t => {
  const f = await fixture(t);
  const input = { id: randomUUID(), app: 'ingles', text: 'Necesito aclaración' };
  await f.dots.call({ tool: 'encargar', input }); await f.chat.wait();
  assert.equal((await f.dots.call({ tool: 'encargo', input: { id: input.id } })).question, '¿Qué tema?');
  const answer = { id: randomUUID(), app: 'ingles', text: 'Tema de vocabulario', replyTo: input.id };
  await f.dots.call({ tool: 'encargar', input: answer }); await f.chat.wait();
  assert.equal(f.batches.length, 1);
  assert.equal(f.store.operation(fixtureKey).find(row => row.id === input.id).answeredBy, answer.id);
  const resolvedQuestion = await f.dots.call({ tool: 'encargo', input: { id: input.id } });
  assert.equal(resolvedQuestion.state, 'answered');
  assert.equal(resolvedQuestion.answeredBy, answer.id);
  assert.equal(resolvedQuestion.question, undefined);
  // Persisted intent but no chat entry: the same retry must finish submitting once.
  const retry = { id: randomUUID(), app: 'ingles', text: 'Intento pendiente' };
  const fingerprint = require('node:crypto').createHash('sha256').update(JSON.stringify({ ...retry, provider: 'automatic' })).digest('hex');
  f.store.writeOperation('dots-receipts-v1', { ...f.store.operation('dots-receipts-v1'), [retry.id]: { fingerprint } });
  await f.restart();
  await f.dots.call({ tool: 'encargar', input: retry }); await f.chat.wait();
  assert.equal(f.store.operation(fixtureKey).filter(row => row.id === retry.id).length, 1);
});

test('estado diferencia fuentes, oculta conversaciones y credenciales y acredita GitHub con recibos', async t => {
  const f = await fixture(t);
  f.store.writeOperation(fixtureKey, [{ id: randomUUID(), state: 'answer', mode: 'ask', text: 'CONVERSACION_PRIVADA', reply: 'Nunca exportar' },
    { id: randomUUID(), state: 'proposal', mode: 'change', text: 'Encargo visible', reply: 'Subido a GitHub', taskIds: ['task-1'] }]);
  let status = await f.dots.call({ tool: 'estado' });
  assert.equal(status.apps[0].state, 'public');
  assert.equal(status.apps[1].state, 'unknown');
  assert.equal(status.queue.items.length, 1);
  assert.deepEqual(status.queue.items[0].published, []);
  assert.doesNotMatch(JSON.stringify(status), /NEVER_EXPORT|CONVERSACION_PRIVADA/);
  await assert.rejects(f.dots.call({ tool: 'encargo', input: { id: f.store.operation(fixtureKey)[0].id } }), { status: 404 });
  f.store.writeBoard({ ...f.store.board(), pushes: { 'implementacion/task-1': { integratedRevision: revision } } });
  status = await f.dots.call({ tool: 'cola' });
  assert.equal(status.items[0].published[0].revision, revision);
  await assert.rejects(f.dots.call({ tool: 'desplegar' }), { status: 400 });
  await assert.rejects(f.dots.call({ tool: 'encargar', input: { id: randomUUID(), app: 'ingles', text: 'Hola', shell: 'whoami' } }), { status: 400 });
});

test('fallos de red se indican como desconocidos sin presentar la caché como estado real', async t => {
  const f = await fixture(t);
  const { createDots } = await import('../scripts/educame-dashboard/dots.mjs');
  const dots = createDots({ directory: f.directory, store: f.store, chat: f.chat, providers: f.providers,
    appCatalog: { read: () => ({ apps: [{ id: 'ingles', product: 'CAMBRIDGE', state: 'public' }] }) },
    deploymentStatus: async () => { throw Error('offline'); }, fetchImpl: async () => { throw Error('offline'); } });
  const status = await dots.call({ tool: 'estado' });
  assert.equal(status.apps[0].state, 'unknown'); assert.equal(status.release.state, 'unknown');
});

test('cola ve los encargos locales antes de planificar y los lotes directos sin exportar su contexto privado', async t => {
  const f = await fixture(t);
  f.chat.close();
  const id = randomUUID();
  f.store.writeOperation(fixtureKey, [{ id, text: 'Encargo local por planificar', mode: 'auto', state: 'queued' },
    { id: randomUUID(), text: 'CONSULTA_GENERAL', mode: 'auto', state: 'answer', plan: { action: 'answer' } }]);
  f.store.insert({ id: 'legacy-batch', state: 'queued', mode: 'implementacion',
    tasks: [{ id: 'legacy-task', app: 'ingles', agente: 'juegos', contexto: 'CONTEXTO_PRIVADO' }], jobs: {} });
  const data = await f.dots.call({ tool: 'cola' });
  assert.equal(data.items[0].id, id);
  assert.equal(data.batches[0].tasks[0].id, 'legacy-task');
  assert.doesNotMatch(JSON.stringify(data), /CONSULTA_GENERAL|CONTEXTO_PRIVADO/);
});

test('el HTTP real exige bearer y Origin, no revela la clave y la revocación invalida el cliente', async t => {
  let stop = async () => {};
  const directory = await temporary(t, () => stop());
  const { createDashboard } = await import('../scripts/educame-dashboard.mjs');
  const { callTerrace } = await import('../scripts/educame-dots.mjs');
  const server = await createDashboard({ directory, apiKey: '', fetchImpl: async () => Response.json({}) });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  stop = () => new Promise(resolve => server.close(resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const post = (path, body, headers = {}) => fetch(origin + path, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
  assert.equal((await post('/api/dots/tools', { tool: 'cola' })).status, 401);
  const enabled = await post('/api/dots/conexion', { enabled: true }).then(r => r.json());
  assert.equal(enabled.enabled, true); assert.equal(enabled.token, undefined); assert.equal(enabled.digest, undefined);
  const configFile = join(directory, 'dots-client.json');
  const config = JSON.parse(await readFile(configFile));
  const auth = { Authorization: 'Bearer ' + config.token };
  assert.equal((await post('/api/dots/tools', { tool: 'cola' }, { ...auth, Origin: 'https://other.invalid' })).status, 403);
  assert.equal((await post('/api/dots/tools', { tool: 'cola' }, { Authorization: 'Bearer ' + 'x'.repeat(43) })).status, 401);
  const queue = await callTerrace({ configFile, tool: 'cola' });
  assert.deepEqual(queue.items, []);
  const clientUrl = require('node:url').pathToFileURL(join(__dirname, '../scripts/educame-dots.mjs')).href;
  const { stdout } = await promisify(execFile)(process.execPath, ['--input-type=module', '-e',
    `import { main } from ${JSON.stringify(clientUrl)}; await main(['cola'], process.argv[1]);`, configFile], { windowsHide: true });
  assert.deepEqual(JSON.parse(stdout).items, []);
  await post('/api/dots/conexion', { enabled: false });
  assert.equal((await post('/api/dots/tools', { tool: 'cola' }, auth)).status, 401);
  await assert.rejects(readFile(configFile), { code: 'ENOENT' });
  await post('/api/dots/conexion', { enabled: true });
  assert.notEqual(JSON.parse(await readFile(configFile)).token, config.token);
  const badConfig = join(directory, 'remote.json');
  await writeFile(badConfig, JSON.stringify({ ...config, origin: 'https://example.com' }));
  let leaked = false;
  await assert.rejects(callTerrace({ configFile: badConfig, tool: 'cola', fetchImpl: () => { leaked = true; } }), /Configuración/);
  assert.equal(leaked, false);
});

test('instala una skill local reutilizable sin sobrescribir una skill ajena', async t => {
  const home = await temporary(t);
  const root = join(home, 'proyecto');
  const target = join(root, '.agents', 'skills', 'educame-terraza');
  await mkdir(target, { recursive: true });
  await writeFile(join(target, 'SKILL.md'), '---\nname: educame-terraza\n---\nPrueba');
  const { installDotsSkill } = await import('../scripts/install-dots-skill.mjs');
  const result = await installDotsSkill({ root, home });
  assert.match(await readFile(join(result.directory, 'scripts', 'terraza.mjs'), 'utf8'), /dots-client\.json/);
  await installDotsSkill({ root, home });
  await rm(join(result.directory, '.educame-managed'));
  await assert.rejects(installDotsSkill({ root, home }), /Ya existe/);
});
