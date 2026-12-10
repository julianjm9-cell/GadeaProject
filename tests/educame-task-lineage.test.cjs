const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { randomUUID } = require('node:crypto');

test('un objetivo conserva su resultado, reversión y título tras más de doce ajustes y reiniciar', async t => {
  const { openPanelStore } = await import('../scripts/educame-dashboard/store.mjs');
  const { createChat } = await import('../scripts/educame-dashboard/chat.mjs');
  const { queueEntries } = await import('../scripts/educame-dashboard/queue-view.js');
  const directory = await mkdtemp(join(tmpdir(), 'educame-lineage-'));
  let store = openPanelStore(directory, { pushes: {}, reviews: {} });
  let chat;
  t.after(async () => { chat?.close(); await chat?.wait(); store.close(); await rm(directory, { recursive: true, force: true }); });
  const id = randomUUID(), commit = 'a'.repeat(40), revision = 'b'.repeat(40);
  const batches = Array.from({ length: 16 }, (_, index) => ({ id: 'b' + index, mode: 'implementacion', state: 'finished',
    tasks: [{ id: 't' + index, encargo: index ? 'Ajuste técnico' : 'Petición original', continuar: index ? 't' + (index - 1) : undefined }],
    jobs: { ['t' + index]: { status: index === 15 ? 'completado' : 'borrador', error: 'Error anterior conservado' } } }));
  batches.forEach(batch => store.insert(batch));
  store.writeOperation('terrace-chat-v1', [{ id, taskId: 't0', taskIds: ['t0'], batchId: 'b0', state: 'error', mode: 'auto',
    text: 'Petición original', reply: 'Error anterior conservado' }]);
  store.writeBoard({ ...store.board(), pushes: { 'implementacion/t15': { commit, integratedRevision: revision } } });
  const open = () => createChat({ store, readDelivery: async () => { throw Error('No reejecutar'); }, runner: {}, codex: {}, assertIdle() {} });
  chat = open();
  let messages = (await chat.read()).messages;
  assert.equal(messages[0].state, 'answer');
  assert.equal(messages[0].previousError.reply, 'Error anterior conservado');
  assert.deepEqual(messages[0].resolutionTaskIds, ['t15']);
  const { createDots } = await import('../scripts/educame-dashboard/dots.mjs');
  const dots = createDots({ directory, store, chat });
  const queue = await dots.call({ tool: 'cola' });
  assert.equal(queue.items[0].state, 'answer');
  assert.equal(queue.items[0].published[0].taskId, 't15');
  assert.equal(queue.items[0].published[0].revision, revision);
  assert.equal(queue.items[0].tasks[0].id, 't15');
  assert.equal(queue.items[0].tasks[0].state, 'completado');
  assert.deepEqual(queue.batches, [], 'no exporta intentos sustituidos como trabajo pendiente');
  let rows = queueEntries({ batches: batches.toReversed(), board: store.board(), history: [], autopilot: { tasks: {}, questions: {} } }, messages);
  assert.equal(rows.length, 1); assert.equal(rows[0].title, 'Petición original'); assert.equal(rows[0].status, 'completed');
  chat.close(); await chat.wait(); store.close();
  store = openPanelStore(directory, {}); chat = open();
  store.writeBoard({ ...store.board(), pushes: { 'implementacion/t15': { commit, integratedRevision: revision, undoneRevision: 'c'.repeat(40) } } });
  messages = (await chat.read()).messages;
  rows = queueEntries({ batches: [], board: store.board(), history: [] }, messages);
  assert.equal(rows.length, 1); assert.equal(rows[0].status, 'undone');
  assert.match(messages[0].reply, /deshecho/);
});

test('el piloto no promete resolver tareas históricas que están fuera de su alcance', async () => {
  const { queueEntries } = await import('../scripts/educame-dashboard/queue-view.js');
  const [row] = queueEntries({ history: [], board: {}, autopilot: { since: '2026-12-10', tasks: {}, questions: {} },
    batches: [{ id: 'old', mode: 'implementacion', state: 'finished', finishedAt: '2026-12-01',
      tasks: [{ id: 'task', encargo: 'Trabajo conservado' }], jobs: { task: { status: 'interrumpido' } } }] });
  assert.equal(row.status, 'attention'); assert.equal(row.pilot, false);
});

test('un ajuste fallido y una pregunta contestada no se convierten en éxito ni en preguntas nuevas', async () => {
  const { queueEntries } = await import('../scripts/educame-dashboard/queue-view.js');
  const state = { board: {}, history: [], batches: [], autopilot: { questions: {} } };
  const rows = queueEntries(state, [{ id: 'q', state: 'question', answeredBy: 'r', text: 'Original' },
    { id: 'r', state: 'error', replyTo: 'q', text: 'Aclaración', reply: 'Falló la prueba' }]);
  assert.equal(rows.length, 1); assert.equal(rows[0].status, 'attention'); assert.equal(rows[0].title, 'Original');
});

test('una lectura concurrente al último resultado espera antes de ofrecer una propuesta parcial', async t => {
  const { createChat } = await import('../scripts/educame-dashboard/chat.mjs');
  let batch = { id: 'b', state: 'running', jobs: {} };
  let rows = [{ id: 'message', state: 'working', batchId: 'b', taskIds: ['a', 'b'],
    plan: { reply: 'Trabajando', tasks: [{ id: 'a' }, { id: 'b' }] } }];
  let saved = false;
  const store = { operation: () => rows, writeOperation: (_, value) => { rows = value; }, transaction: fn => fn(),
    board: () => ({}), batch: () => structuredClone(batch) };
  const chat = createChat({ store, assertIdle() {}, readDelivery: async id => {
    if (id === 'b' && !saved) { saved = true; batch.state = 'finished'; return null; }
    return { id, implementation: { verified: true, commit: 'a'.repeat(40), files: [] } };
  } });
  t.after(async () => { chat.close(); await chat.wait(); });
  assert.equal((await chat.read()).messages[0].state, 'working');
  const next = (await chat.read()).messages[0];
  assert.equal(next.state, 'proposal'); assert.equal(next.proposals.length, 2);
});
