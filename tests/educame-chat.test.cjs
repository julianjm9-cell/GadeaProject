const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { execFile } = require('node:child_process');
const { once } = require('node:events');
const { mkdir, mkdtemp, readFile, rm, writeFile } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join, dirname } = require('node:path');
const run = require('node:util').promisify(execFile);

test('Subchats separan contexto, historial, respuestas e identificadores sin borrar el chat general', async () => {
  const { createChat } = await import('../scripts/educame-dashboard/chat.mjs');
  let rows = [];
  const received = [];
  const batches = [];
  const chat = createChat({ store: {
    operation: () => rows, writeOperation: (_key, value) => { rows = value; }, transaction: work => work(),
    board: () => ({ tasks: [], links: [] }), batch: () => ({ state: 'queued', jobs: {} }),
  }, codex: { status: async () => ({ ready: true }), models: async () => [{ id: 'ficticio' }],
    coordinate: async () => ({ plan: { action: 'implement', reply: 'Preparar landing',
      tasks: [{ app: 'ecosistema', agent: 'codex', request: 'Crear landing para Demo', after: null }] } }),
    ask: async input => { received.push(input); return { answer: 'Respuesta ficticia' }; } },
    runner: { start: async batch => { batches.push(batch); return { id: 'lote-ficticio', state: 'queued' }; } }, readDelivery: async () => null,
    appCatalog: () => ({ apps: [{ id: 'demo', name: 'Demo', existing: false }] }), assertIdle() {}, instance: 'test' });
  const send = async (scope, text) => {
    const body = { id: randomUUID(), model: 'ficticio', mode: 'ask', text, ...(scope ? { scope } : {}) };
    await chat.send(body); await chat.wait(); return body;
  };
  try {
    await send('', 'General');
    const first = await send('demo/app', 'App');
    assert.equal(received[1].history.length, 0);
    assert.match(received[1].text, /Aplicación: Demo.*Sección: app/);
    await send('demo/landing', 'Landing');
    assert.equal(received[2].history.length, 0);
    await send('demo/app', 'Otra pregunta');
    assert.equal(received[3].history[0].message, 'App');
    await assert.rejects(chat.send({ ...first, scope: 'demo/redes' }), { status: 409 });
    rows = rows.map(row => row.id === first.id ? { ...row, state: 'question' } : row);
    await assert.rejects(chat.send({ ...first, id: randomUUID(), scope: 'demo/redes', replyTo: first.id }), { status: 409 });
    await assert.rejects(chat.send({ ...first, id: randomUUID(), scope: {} }), { status: 400 });
    await assert.rejects(chat.send({ ...first, id: randomUUID(), scope: 'desconocida/app' }), { status: 400 });
    await assert.rejects(chat.send({ ...first, id: randomUUID(), mode: 'change' }), { status: 400 });
    assert.equal((await chat.read()).messages.length, 4);
    await chat.send({ id: randomUUID(), model: 'ficticio', mode: 'auto', scope: 'demo/landing', text: 'Crea la landing' });
    await chat.wait();
    assert.match(batches[0].tasks[0].contexto, /Aplicación: Demo.*Sección: landing/);
    assert.match(batches[0].tasks[0].contexto, /ecosistema/);
  } finally { chat.close(); await chat.wait(); }
});

test('Chat usa el modelo elegido y aplica una revisión del panel solo después de confirmarla', { timeout: 120_000 }, async t => {
  const { createDashboard } = await import('../scripts/educame-dashboard.mjs');
  const temporary = await mkdtemp(join(tmpdir(), 'educame-chat-test-'));
  const root = join(temporary, 'repo');
  const directory = join(temporary, 'data');
  const git = (...args) => run('git', args, { cwd: root, windowsHide: true }).then(({ stdout }) => stdout.trim());
  const file = 'scripts/educame-dashboard/theme.css';
  await mkdir(dirname(join(root, file)), { recursive: true });
  await mkdir(join(root, 'apps'), { recursive: true });
  await writeFile(join(root, file), 'body { color: black; }\n');
  await writeFile(join(root, 'apps/demo.js'), 'export const demo = 1;\n');
  await mkdir(join(root, 'tests'), { recursive: true });
  await writeFile(join(root, 'tests/check.test.cjs'), "require('node:test')('estilos', () => {});\n");
  await git('init', '-b', 'main');
  await git('config', 'user.email', 'test@example.invalid');
  await git('config', 'user.name', 'Educame Test');
  await git('add', '.');
  await git('-c', 'commit.gpgsign=false', 'commit', '-m', 'Original');
  const original = await git('rev-parse', 'HEAD');
  const received = [];
  const codex = {
    status: async () => ({ ready: true }),
    models: async () => [{ id: 'ensayo-a', label: 'Ensayo A' }, { id: 'ensayo-b', label: 'Ensayo B', recommended: true }],
    ask: async input => { received.push(input); return { answer: 'Una respuesta de prueba.', tokens: 40 }; },
    implement: async (task, cwd) => {
      received.push(task);
      const target = task.encargo === 'Cambia la app pública' ? 'apps/demo.js' : file;
      await writeFile(join(cwd, target), task.id === 'publicado' ? '/* Cambio desde GitHub */\n' : '/* Cambio propuesto */\n');
      return { draft: { resumen: 'Una propuesta de prueba.', entrega: 'Ajusta los estilos.', comprobaciones: [], pendientes: [] },
        checks: [{ command: 'node --test tests/check.test.cjs', passed: true }] };
    },
  };
  const servers = new Set();
  let restartCount = 0;
  const start = async () => {
    const server = await createDashboard({ directory, repositoryRoot: root, codex, apiKey: '',
      implementationOptions: { localRemote: true }, restartProcess: () => { restartCount++; } });
    servers.add(server);
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    return { server, base: 'http://127.0.0.1:' + server.address().port };
  };
  const close = async server => { await new Promise(resolve => server.close(resolve)); servers.delete(server); };
  t.after(async () => {
    for (const server of servers) await close(server);
    assert.equal(dirname(temporary), tmpdir());
    await rm(temporary, { recursive: true, force: true, maxRetries: 5, retryDelay: 80 });
  });
  const { base, server } = await start();
  const get = path => fetch(base + path).then(response => response.json());
  const post = (path, body, origin = base) => fetch(base + path, { method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  async function finished() {
    for (let i = 0; i < 250; i++) {
      const state = await get('/api/chat');
      if (!['working', 'queued'].includes(state.messages.at(-1)?.state)) return state.messages.at(-1);
      await new Promise(resolve => setTimeout(resolve, 40));
    }
    assert.fail('El mensaje siguió en ejecución.');
  }

  assert.equal((await get('/api/chat/modelos')).models[1].id, 'ensayo-b');
  const ask = { id: randomUUID(), text: '¿Qué es Git?', mode: 'ask', model: 'ensayo-b' };
  assert.equal((await post('/api/chat', ask, 'http://localhost:9000')).status, 403);
  assert.equal((await post('/api/chat', { ...ask, model: 'no-disponible' })).status, 400);
  assert.equal((await post('/api/chat', ask)).status, 202);
  assert.equal((await finished()).tokens, 40);
  assert.equal((await post('/api/chat', ask)).status, 202);
  assert.equal(received.length, 1);
  assert.equal(received[0].model, 'ensayo-b');
  await post('/api/chat', { ...ask, id: randomUUID(), text: '¿Y un commit?' });
  await finished();
  assert.equal(received[1].history[0].message, ask.text);

  const change = { id: randomUUID(), mode: 'change', model: 'ensayo-a', text: 'Mejora el estilo del panel' };
  assert.equal((await post('/api/chat', change)).status, 202);
  const proposal = await finished();
  assert.equal(proposal.state, 'proposal');
  assert.equal(received.at(-1).codexModel, 'ensayo-a');
  assert.equal(received.at(-1).app, 'control');
  assert.match((await get('/api/chat/propuesta?id=' + change.id)).patch, /Cambio propuesto/);
  assert.equal(await git('rev-parse', 'HEAD'), original);
  const apply = { id: change.id, commit: proposal.proposal.commit };
  assert.equal((await post('/api/chat/aplicar', { ...apply, commit: original })).status, 409);
  await writeFile(join(root, file), 'body { color: blue; }\n');
  assert.equal((await post('/api/chat/aplicar', apply)).status, 409);
  assert.match(await readFile(join(root, file), 'utf8'), /blue/);
  await writeFile(join(root, file), 'body { color: black; }\n');
  assert.equal((await (await post('/api/chat/aplicar', apply)).json()).needsRestart, true);
  assert.equal((await post('/api/chat/aplicar', apply)).status, 200);
  assert.equal(await git('rev-parse', 'HEAD'), apply.commit);
  assert.match(await readFile(join(root, file), 'utf8'), /Cambio propuesto/);
  await post('/api/chat', { ...change, id: randomUUID(), text: 'Cambia la app pública' });
  assert.equal((await finished()).state, 'error');
  assert.equal(await git('rev-parse', 'HEAD'), apply.commit);
  const stopping = once(server, 'close');
  assert.equal((await post('/api/chat/reiniciar', {})).status, 202);
  await stopping;
  servers.delete(server);
  assert.equal(restartCount, 1);
  const restarted = await start();
  const restored = await fetch(restarted.base + '/api/chat').then(response => response.json());
  assert.equal(restored.needsRestart, false);
  assert.equal(restored.messages[2].state, 'applied');
  assert.equal(restored.messages[0].reply, 'Una respuesta de prueba.');

  const remote = join(temporary, 'origin.git');
  await git('init', '--bare', remote);
  await git('remote', 'add', 'origin', remote);
  await git('push', 'origin', 'main');
  const request = (path, body) => fetch(restarted.base + path, body ? { method: 'POST',
    headers: { Origin: restarted.base, 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined);
  const tasks = [{ id: 'publicado', agente: 'codex', app: 'control', encargo: 'Actualiza el tema del panel.' }];
  assert.equal((await request('/api/encargos', { tasks, mode: 'implementacion', engine: 'codex' })).status, 202);
  let panel;
  for (let i = 0; i < 250; i++) {
    panel = await request('/api/panel').then(response => response.json());
    if (!panel.batch.running) break;
    await new Promise(resolve => setTimeout(resolve, 40));
  }
  const delivery = panel.history.find(item => item.id === 'publicado');
  const { commit } = delivery.implementation;
  const { key } = delivery;
  assert.equal((await request('/api/revisar', { key, commit, decision: 'aprobada', note: '', revision: panel.board.revision })).status, 200);
  assert.equal((await request('/api/encargos/publicar', { key, commit })).status, 200);
  assert.equal((await request('/api/encargos/aplicar', { key, commit, fromGithub: true })).status, 409);
  await git('push', 'origin', commit + ':main');
  assert.equal((await request('/api/encargos/aplicar', { key, commit, fromGithub: true }).then(response => response.json())).needsRestart, true);
  assert.equal(await git('rev-parse', 'HEAD'), commit);
  assert.match(await readFile(join(root, file), 'utf8'), /Cambio desde GitHub/);
});

test('Codex directo devuelve preguntas estructuradas y rechaza respuestas inválidas', async () => {
  const { createCodex } = await import('../scripts/educame-dashboard/codex.mjs');
  let value = { action: 'clarify', answer: '¿Qué nivel necesitas?' };
  const codex = createCodex({ execute: async (_program, args, input) => {
    const schema = JSON.parse(await readFile(args[args.indexOf('--output-schema') + 1], 'utf8'));
    assert.deepEqual(schema.properties.action.enum, ['answer', 'clarify']);
    assert.ok(args.includes('read-only'));
    assert.match(input, /pregunta de forma breve y concreta/);
    return { code: 0, stdout: [
      JSON.stringify({ type: 'item.completed', item: { type: 'agent_message', text: JSON.stringify(value) } }),
      JSON.stringify({ type: 'turn.completed', usage: { input_tokens: 4, output_tokens: 3 } }),
    ].join('\n') };
  } });
  const input = { text: 'Ayúdame a preparar una clase', model: 'ficticio', history: [] };
  assert.deepEqual(await codex.ask(input), { action: 'clarify', answer: value.answer, tokens: 7 });
  value = { action: 'answer', answer: 'Una propuesta de clase.' };
  assert.equal((await codex.ask(input)).action, 'answer');
  value = { action: 'implement', answer: 'No permitido' };
  await assert.rejects(codex.ask(input), /respuesta válida/);
});


test('una pregunta directa sobrevive a recrear el chat y conserva el encargo al responder sin ejecutar cambios', async () => {
  const { createChat } = await import('../scripts/educame-dashboard/chat.mjs');
  let rows = [], calls = 0;
  const options = { store: {
    operation: () => rows, writeOperation: (_key, value) => { rows = value; }, transaction: work => work(),
  }, codex: { status: async () => ({ ready: true }), models: async () => [{ id: 'ficticio' }],
    ask: async input => {
      calls++;
      if (calls === 1) return { action: 'clarify', answer: '¿Qué nivel?' };
      assert.match(input.text, /Petición original: Prepara una clase sin examen/);
      assert.match(input.text, /Aclaración: ¿Qué nivel\?/);
      assert.match(input.text, /Primero de ESO/);
      return { action: 'answer', answer: 'Clase de ensayo para primero.' };
    } }, runner: { start: () => assert.fail('Una consulta no inicia cambios') }, assertIdle() {} };
  let chat = createChat(options);
  const question = { id: randomUUID(), model: 'ficticio', mode: 'ask', text: 'Prepara una clase sin examen' };
  await chat.send(question); await chat.wait();
  assert.equal((await chat.read()).messages[0].state, 'question');
  chat.close(); chat = createChat(options);
  try {
    assert.equal((await chat.read()).messages[0].reply, '¿Qué nivel?');
    const reply = { ...question, mode: 'auto', id: randomUUID(), replyTo: question.id, text: 'Primero de ESO' };
    await chat.send(reply); await chat.wait();
    await chat.send(reply); await chat.wait();
    assert.equal(calls, 2);
    assert.equal(rows[0].answeredBy, reply.id);
    assert.equal(rows[1].state, 'answer');
    assert.equal(rows[1].mode, 'ask');
    await assert.rejects(chat.send({ ...reply, id: randomUUID() }), { status: 409 });
  } finally { chat.close(); await chat.wait(); }
});

test('una entrega directa reparada en main se cierra sin repetirla y conserva su fallo anterior', async () => {
  const { createChat } = await import('../scripts/educame-dashboard/chat.mjs');
  const id = randomUUID(), taskId = 'terraza-' + id;
  let rows = [{ id, taskId, batchId: 'old-batch', mode: 'change', state: 'proposal', reply: 'Prueba pendiente' }], writes = 0;
  const completion = { revision: 'a'.repeat(40), summary: 'Ajustes y aclaraciones reparados.' };
  const store = { operation: () => rows, writeOperation: (_key, next) => { rows = next; writes++; }, transaction: work => work(),
    batch: () => ({ jobs: { [taskId]: { externalCompletion: completion } } }) };
  const chat = createChat({ store, readDelivery: () => assert.fail('No se debe reabrir la copia obsoleta'),
    runner: { start: () => assert.fail('No debe repetirse el agente') } });
  try {
    const first = await chat.read();
    assert.equal(first.messages[0].state, 'answer');
    assert.equal(first.messages[0].previousError.reply, 'Prueba pendiente');
    assert.deepEqual(first.messages[0].externalCompletions, [completion]);
    await chat.read(); assert.equal(writes, 1);
  } finally { chat.close(); await chat.wait(); }
});
test('el formulario de Encargos usa el catálogo y aplica la selección solo al envío', async t => {
  const { setImmediate: settle } = require('node:timers/promises');
  const { setupChat } = await import('../scripts/educame-dashboard/chat.js');
  const html = await readFile(new URL('../scripts/educame-dashboard/index.html', require('node:url').pathToFileURL(__filename)), 'utf8');
  const nodes = new Map();
  class Control extends EventTarget {
    value = '';
    dataset = {};
    options = [];
    append(...children) { this.options.push(...children); }
    replaceChildren(...children) { this.options = children; this.value = children[0]?.value || ''; }
    querySelectorAll() { return []; }
    closest() { return { hidden: true }; }
    focus() {}
  }
  for (const [, id] of html.matchAll(/\bid="([^"]+)"/g)) nodes.set(id, new Control());
  const get = id => nodes.get(id);
  const form = get('chat-form');
  const input = new Control(), submit = new Control();
  form.elements = { text: input };
  form.querySelector = selector => selector === '[type=submit]' ? submit : null;
  get('chat-restart').querySelector = () => new Control();
  const orderProvider = get('order-provider'), orderModel = get('order-model');
  const store = () => {
    const values = new Map();
    return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  };
  const globals = {
    document: { getElementById: get }, window: new EventTarget(), localStorage: store(), sessionStorage: store(),
    Option: class { constructor(text, value) { this.text = text; this.value = value; } },
  };
  for (const [key, value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  const formMarkup = html.match(/<form id="chat-form">([\s\S]*?)<\/form>/)[1];
  assert.doesNotMatch(html.match(/<select id="chat-model"[^>]*>/)[0], /\brequired\b/,
    'el catálogo de Opciones vacío no debe impedir el envío con un modelo del encargo');
  assert.match(formMarkup, /<textarea\b[^>]*>[\s\S]*?<\/textarea>\s*<\/label>\s*<div class="chat-toolbar order-engine">\s*<label>Motor del encargo<select id="order-provider">[\s\S]*?<\/select><\/label>\s*<label>Modelo del encargo<select id="order-model"><option value="">Predeterminado<\/option><\/select><\/label>/);
  const css = await readFile(new URL('../scripts/educame-dashboard/terrace.css', require('node:url').pathToFileURL(__filename)), 'utf8');
  assert.match(css, /\.chat-toolbar\.order-engine\s*\{\s*grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(css, /@media \(max-width: 620px\)\s*\{\s*\.chat-toolbar, \.chat-toolbar\.order-engine\s*\{\s*grid-template-columns:\s*minmax\(0, 1fr\)/);
  assert.match(css, /:focus-visible\s*\{[^}]*outline:\s*2px solid/);
  const providerMarkup = formMarkup.match(/<select id="order-provider">([\s\S]*?)<\/select>/)[1];
  assert.deepEqual([...providerMarkup.matchAll(/<option value="([^"]*)">([^<]+)<\/option>/g)].map(([, value, label]) => [value, label]),
    [['', 'Predeterminado'], ['codex', 'Codex'], ['claude-local', 'Claude']]);
  const codexModels = [{ id: 'ensayo', label: 'Ensayo', recommended: true }, { id: 'habitual', label: 'Habitual' }];
  const claudeModels = [{ id: 'sonnet', label: 'Sonnet', recommended: true }, { id: 'opus', label: 'Opus' }];
  localStorage.setItem('terrace-chat-model-codex', 'habitual');
  const posted = [];
  let releaseClaude;
  let loseReceipt = false;
  let claudeCatalogOffline = false;
  let codexCatalogOffline = false;
  setupChat({ api: async (path, method, body) => {
    if (path === '/api/apps/catalogo') return { apps: [] };
    if (path.startsWith('/api/chat/modelos?provider=')) {
      const engine = new URLSearchParams(path.split('?')[1]).get('provider');
      const claude = engine === 'claude-local';
      if (claude && claudeCatalogOffline) throw Error('Catálogo de ensayo no disponible');
      if (engine === 'codex' && codexCatalogOffline) return { ready: false, models: [], message: 'Catálogo de ensayo no disponible' };
      if (claude && releaseClaude === null) await new Promise(resolve => { releaseClaude = resolve; });
      return { ready: true, models: engine === 'automatic' ? [{ id: 'automatic', label: 'Automático' }] : claude ? claudeModels : codexModels };
    }
    assert.equal(path, '/api/chat');
    if (method === 'POST') {
      posted.push(body);
      if (loseReceipt) throw Error('Se perdió el recibo de ensayo');
    }
    return { messages: [] };
  }, element: () => new Control(), formMessage() {}, getState: () => undefined }).open();
  await settle();
  const select = async (control, value) => {
    assert.ok(control !== orderModel || control.options.some(option => option.value === value));
    control.value = value;
    control.dispatchEvent(new Event('change'));
    await settle();
  };
  const send = async (provider, model, explicitEngine) => {
    assert.equal(submit.disabled, false);
    input.value = 'Encargo de ensayo';
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await settle();
    const body = posted.at(-1);
    assert.deepEqual([body.provider, body.model, body.explicitEngine], [provider, model, explicitEngine]);
    assert.equal(input.value, '');
    assert.equal(orderProvider.value, '');
    assert.equal(orderModel.value, '');
  };
  await send('codex', 'habitual', undefined);
  await select(orderProvider, 'codex');
  await send('codex', 'habitual', true);
  await select(orderProvider, 'claude-local');
  assert.deepEqual(orderModel.options.map(option => option.value), ['', 'sonnet', 'opus']);
  await select(orderModel, 'opus');
  await select(orderProvider, 'codex');
  assert.equal(orderModel.value, '');
  assert.deepEqual(orderModel.options.map(option => option.value), ['', 'ensayo', 'habitual']);
  releaseClaude = null;
  await select(orderProvider, 'claude-local');
  assert.equal(submit.disabled, true);
  assert.equal(get('chat-model').required, false);
  await select(orderProvider, 'codex');
  releaseClaude();
  await settle();
  assert.deepEqual(orderModel.options.map(option => option.value), ['', 'ensayo', 'habitual']);
  codexCatalogOffline = true;
  input.value = 'Encargo de ensayo';
  get('chat-refresh-models').dispatchEvent(new Event('click'));
  await settle();
  assert.deepEqual(orderModel.options.map(option => option.value), ['']);
  assert.equal(orderModel.disabled, true);
  assert.equal(get('order-model-status').textContent, 'Catálogo de ensayo no disponible');
  assert.equal(submit.disabled, true);
  form.dispatchEvent(new Event('submit', { cancelable: true }));
  assert.equal(posted.length, 2);
  assert.equal(input.value, 'Encargo de ensayo');
  assert.equal(get('chat-model').options.length, 0);
  await select(orderProvider, 'claude-local');
  assert.equal(get('chat-model').required, false);
  await send('claude-local', 'sonnet', true);
  codexCatalogOffline = false;
  get('chat-refresh-models').dispatchEvent(new Event('click'));
  await settle();
  await select(orderProvider, 'claude-local');
  await select(orderModel, 'opus');
  loseReceipt = true;
  input.value = 'Encargo de ensayo';
  form.dispatchEvent(new Event('submit', { cancelable: true }));
  await settle();
  assert.equal(input.value, 'Encargo de ensayo');
  assert.equal(orderModel.value, 'opus');
  claudeCatalogOffline = true;
  get('chat-refresh-models').dispatchEvent(new Event('click'));
  await settle();
  assert.deepEqual(orderModel.options.map(option => option.value), ['', 'opus']);
  assert.equal(orderModel.value, 'opus');
  get('chat-general').dispatchEvent(new Event('click'));
  await settle();
  assert.equal(orderProvider.value, 'claude-local');
  assert.equal(orderModel.value, 'opus');
  loseReceipt = false;
  await send('claude-local', 'opus', true);
  claudeCatalogOffline = false;
  assert.equal(posted[3].id, posted[4].id);
  await send('codex', 'habitual', undefined);
  assert.equal(posted.length, 6);
  assert.equal(localStorage.getItem('terrace-chat-provider'), null);
  assert.equal(localStorage.getItem('terrace-chat-model-codex'), 'habitual');
  assert.equal(localStorage.getItem('terrace-chat-model-claude-local'), null);
  await select(orderModel, 'ensayo');
  await send('codex', 'ensayo', true);
  await select(get('chat-provider'), 'automatic');
  assert.equal(orderModel.disabled, true);
  await send('automatic', 'automatic', undefined);
});
