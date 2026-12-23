const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

test('Claude distingue sesión cerrada, comprobación fallida y reconexión sin reiniciar', async () => {
  const { createClaudeLocal } = await import('../scripts/educame-dashboard/claude-local.mjs');
  let response = { code: 1, stdout: '{"loggedIn":false}' }, calls = 0;
  const agent = createClaudeLocal({ executable: 'ensayo', run: async () => { calls++; return response; } });
  assert.match((await agent.status()).message, /Inicia sesión/);
  response = { code: 0, stdout: '{"loggedIn":true}' };
  const [catalog, status] = await Promise.all([agent.models(true), agent.status(true)]);
  assert.equal(calls, 2);
  assert.equal(status.ready, true);
  assert.equal(catalog[0].id, 'sonnet');
  response = { code: 1, stdout: 'respuesta incompleta' };
  assert.match((await agent.status(true)).message, /No se pudo comprobar/);
  assert.deepEqual(await agent.models(), []);
  response = { code: 'ENOENT', stdout: '' };
  assert.match((await agent.status(true)).message, /No se encontró/);
});

test('Claude local conserva uso real y límites, y rechaza una entrega incompleta', async () => {
  const { createClaudeLocal } = await import('../scripts/educame-dashboard/claude-local.mjs');
  const values = new Map(), calls = [];
  let broken = false;
  const store = { transaction: callback => callback(), operation: key => values.get(key),
    writeOperation: (key, value) => values.set(key, value) };
  const agent = createClaudeLocal({ root: process.cwd(), store, run: async (_executable, args) => {
    calls.push(args);
    if (args[0] === 'auth') return { code: 0, stdout: '{"loggedIn":true}' };
    const schema = JSON.parse(args[args.indexOf('--json-schema') + 1]);
    const value = schema.properties.resumen ? { resumen: 'Cambio', entrega: 'Cambio de ensayo', comprobaciones: [],
      pendientes: [], aprendizaje: null } : { answer: 'Respuesta de prueba' };
    return { code: broken ? 1 : 0, stdout: [
      { type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Bash', id: 'check', input: { command: 'npm.cmd test' } }] } },
      { type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'check', content: 'passed' }] } },
      { type: 'rate_limit_event', rate_limit_info: { unifiedWindows: { five_hour: { utilization: .25, resetsAt: 9999999999 } } } },
      { type: 'result', is_error: broken, usage: { input_tokens: 10, output_tokens: 3, cache_read_input_tokens: 5 },
        structured_output: broken ? undefined : value, session_id: 'session' },
    ].map(row => JSON.stringify(row)).join('\n') };
  } });
  assert.equal((await agent.status()).ready, true);
  assert.equal((await agent.ask({ model: 'sonnet', text: 'consulta', history: [] })).answer, 'Respuesta de prueba');
  assert.equal(values.get('claude-local-usage').tokens, 18);
  assert.equal(values.get('claude-local-limits').windows[0].usedPercent, 25);
  assert.equal(calls[1][calls[1].indexOf('--tools') + 1], '');
  const delivery = await agent.implement({ id: 'ensayo', agente: 'mantenimiento', app: 'profesor',
    encargo: 'Cambio de ensayo', providerModel: 'sonnet' }, process.cwd(), ['apps/profesor/']);
  assert.equal(delivery.error, undefined);
  assert.deepEqual(delivery.checks, [{ command: 'npm.cmd test', passed: true }]);
  broken = true;
  await assert.rejects(agent.ask({ model: 'sonnet', text: 'consulta', history: [] }), /no completó/);
  await assert.rejects(agent.ask({ model: 'sonnet', text: 'consulta', attachments: ['fake'] }), /referencias visuales/);
});

test('el reparto automático conserva el motor y el contexto al reabrir sin duplicar la ejecución', async t => {
  const { createChat } = await import('../scripts/educame-dashboard/chat.mjs');
  const { openPanelStore } = await import('../scripts/educame-dashboard/store.mjs');
  const directory = await mkdtemp(join(tmpdir(), 'educame-auto-'));
  let store, chat, choices = 0, calls = 0;
  const adapter = { status: async () => ({ ready: true }), models: async () => [{ id: 'sonnet' }],
    coordinate: async ({ history }) => {
      calls++;
      if (calls === 2) assert.equal(history[0].answer, 'Respuesta guardada');
      return { plan: { action: 'answer', reply: 'Respuesta guardada', tasks: [] } };
    } };
  const providers = { get: provider => {
    assert.equal(provider, 'claude-local'); return adapter;
  }, choose: async () => { choices++; return { provider: 'claude-local', model: 'sonnet', reason: 'Prueba de reparto' }; } };
  function open() {
    store = openPanelStore(directory, { revision: 0, tasks: [], reviews: {}, pushes: {} });
    chat = createChat({ store, providers, runner: {}, implementation: {}, readDelivery: async () => null,
      assertIdle() {}, instance: 'test' });
  }
  t.after(async () => { chat.close(); await chat.wait(); store.close(); await rm(directory, { recursive: true, force: true }); });
  open();
  const body = { id: randomUUID(), provider: 'automatic', model: 'automatic', text: 'Analiza el contenido', mode: 'auto' };
  await chat.send(body); await chat.wait();
  chat.close(); store.close(); open();
  await chat.send(body); await chat.wait();
  assert.equal(choices, 1); assert.equal(calls, 1);
  const message = (await chat.read()).messages[0];
  assert.equal(message.provider, 'claude-local'); assert.equal(message.selection.reason, 'Prueba de reparto');
  await chat.send({ ...body, id: randomUUID(), provider: 'claude-local', model: 'sonnet', text: 'Continúa' });
  await chat.wait();
  assert.equal(calls, 2);
});

test('Claude local recupera la entrega si se queda sin turnos y avisa del límite de uso sin tratarlo como fallo', async () => {
  const { createClaudeLocal, limitMessage } = await import('../scripts/educame-dashboard/claude-local.mjs');
  const calls = [];
  let mode = 'turns';
  const value = { resumen: 'Cambio', entrega: 'Cambio de ensayo', comprobaciones: [], pendientes: [], aprendizaje: null };
  const agent = createClaudeLocal({ root: process.cwd(), run: async (_executable, args) => {
    if (args[0] === 'auth') return { code: 0, stdout: '{"loggedIn":true}' };
    calls.push(args);
    const resumed = args.includes('--resume');
    const rows = mode === 'limit' || (mode === 'resume-limit' && resumed) ? [{ type: 'assistant', error: 'rate_limit', message: { content: [] } },
      { type: 'result', is_error: true, result: "You've hit your limit", session_id: 's1' }] :
      [{ type: 'result', is_error: !resumed, subtype: resumed ? 'success' : 'error_max_turns', session_id: 's1', structured_output: resumed ? value : undefined }];
    return { code: resumed || mode === 'limit' ? 0 : 1, stdout: rows.map(row => JSON.stringify(row)).join('\n') };
  } });
  const task = { id: 'ensayo', agente: 'mantenimiento', app: 'profesor', encargo: 'Cambio de ensayo', providerModel: 'sonnet' };
  const delivery = await agent.implement(task, process.cwd(), ['apps/profesor/']);
  assert.equal(delivery.error, undefined);
  assert.equal(delivery.draft.entrega, 'Cambio de ensayo');
  assert.equal(calls[0][calls[0].indexOf('--max-turns') + 1], '120', 'una implementación tiene margen de turnos');
  assert.equal(calls[1][calls[1].indexOf('--resume') + 1], 's1', 'pide la entrega sobre la misma sesión');
  assert.equal(calls[1][calls[1].indexOf('--tools') + 1], '', 'sin herramientas: solo entrega');
  mode = 'limit';
  assert.equal((await agent.implement(task, process.cwd(), ['apps/profesor/'])).error, limitMessage);
  mode = 'resume-limit';
  const before = calls.length;
  assert.equal((await agent.implement(task, process.cwd(), ['apps/profesor/'])).error, limitMessage);
  assert.equal(calls.length - before, 2, 'conserva el aviso si la cuota se agota al pedir la entrega');
});

test('Claude local reconoce rate_limit_error explícito sin reintentar ni confundirlo con consumo o texto', async () => {
  const { createClaudeLocal, limitMessage } = await import('../scripts/educame-dashboard/claude-local.mjs');
  const value = { resumen: 'Cambio', entrega: 'Cambio de ensayo', comprobaciones: [], pendientes: [], aprendizaje: null };
  const task = { id: 'ensayo', agente: 'mantenimiento', app: 'profesor', encargo: 'Cambio de ensayo', providerModel: 'sonnet' };
  const open = async events => {
    const calls = [];
    const agent = createClaudeLocal({ root: process.cwd(), run: async (_executable, args) => {
      if (args[0] === 'auth') return { code: 0, stdout: '{"loggedIn":true}' };
      calls.push(args);
      return { code: 0, stdout: events.map(row => JSON.stringify(row)).join('\n') };
    } });
    return { calls, delivery: await agent.implement(task, process.cwd(), ['apps/profesor/']) };
  };
  const incomplete = { type: 'result', subtype: 'error_max_turns', session_id: 's1' };
  for (const event of [
    { type: 'assistant', error: 'rate_limit_error', message: { content: [] } },
    { type: 'error', error: { type: 'rate_limit_error', message: 'Rate limited' } },
    { type: 'assistant', message: { error: 'rate_limit_error', content: [] } },
    { type: 'assistant', message: { error: { type: 'rate_limit_error' }, content: [] } },
    { type: 'assistant', error: 'rate_limit', message: { content: [] } }
  ]) {
    const { calls, delivery } = await open([event, incomplete]);
    assert.equal(delivery.error, limitMessage, JSON.stringify(event));
    assert.equal(calls.length, 1, 'no gasta un turno de reanudación');
  }
  const { calls, delivery } = await open([
    { type: 'rate_limit_event', rate_limit_info: { status: 'allowed', unifiedWindows: { five_hour: { utilization: .5 } } } },
    { type: 'assistant', message: { content: [{ type: 'text', text: 'El tipo rate_limit_error es de la API' }] } },
    { type: 'result', is_error: false, result: 'Documentado rate_limit_error', session_id: 's1', structured_output: value }]);
  assert.equal(delivery.error, undefined);
  assert.equal(delivery.draft.entrega, 'Cambio de ensayo');
  assert.equal(calls.length, 1);
});
