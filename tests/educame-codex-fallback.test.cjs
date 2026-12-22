const { test } = require('node:test');
const assert = require('node:assert/strict');

function setup({ codexUsed = 100, claudeReady = true, resetsAt = Math.floor(Date.now() / 1000) + 3600 } = {}) {
  const operations = {};
  const store = { operation: key => operations[key], writeOperation: (key, value) => { operations[key] = value; }, transaction: fn => fn() };
  const codex = { status: async () => ({ ready: true }), models: async () => [{ id: 'gpt', recommended: true }],
    usage: async () => ({ limitsFresh: true, windows: [{ usedPercent: codexUsed, resetsAt }] }) };
  const claudeLocal = { status: async () => ({ ready: claudeReady }), models: async () => claudeReady ? [{ id: 'sonnet', recommended: true }] : [] };
  return { store, codex, claudeLocal, operations };
}

test('el reparto respeta adjuntos, sesiones, cuotas, renovaciones y fallos de catálogo antes de enviar', async () => {
  const { createProviders } = await import('../scripts/educame-dashboard/api-agent.mjs');
  const local = setup({ codexUsed: 20 });
  const providers = createProviders({ ...local, root: '.', connections: {} });
  for (const text of ['seguir con el código', 'quitar duplicados', 'arregla el contexto']) {
    assert.equal((await providers.choose(text)).provider, 'codex');
  }
  assert.equal((await providers.choose('Mejora la UI')).provider, 'claude-local');
  assert.equal((await providers.choose('Diseño de pantalla', ['imagen'])).provider, 'codex');
  local.codex.usage = async () => { throw Error('sin datos'); };
  assert.equal((await providers.choose('arregla el código')).provider, 'codex');
  local.codex.models = async () => { throw Error('sin catálogo'); };
  assert.match((await providers.choose('corrige un error')).reason, /sin catálogo de Codex/);
  await assert.rejects(providers.choose('con imagen', ['id']), /catálogo/);
  local.codex.status = async () => { throw Error('cliente inaccesible'); };
  assert.match((await providers.automaticStatus()).message, /Solo Claude Code/);
  await assert.rejects(providers.choose('con imagen', ['id']), /imágenes/);
  local.claudeLocal.status = async () => ({ ready: false });
  assert.deepEqual((await providers.automaticStatus()).models, []);
  await assert.rejects(providers.choose('marketing'), /Conecta Codex/);
  const empty = setup();
  const limited = createProviders({ ...empty, root: '.', connections: {} });
  empty.operations['claude-local-limits'] = { windows: [{ usedPercent: 100, resetsAt: Date.now() / 1000 + 500 }] };
  assert.equal((await limited.automaticStatus()).ready, false);
  await assert.rejects(limited.choose('seguir'), /cuota/);
  empty.operations['claude-local-limits'].windows[0].resetsAt = 1;
  assert.equal((await limited.choose('seguir')).provider, 'claude-local');
  const renewed = createProviders({ ...setup({ resetsAt: 1 }), root: '.', connections: {} });
  assert.equal((await renewed.choose('seguir')).provider, 'codex');
});

test('Codex sin crédito pasa el mensaje a Claude Code y Codex con crédito se mantiene', async () => {
  const { createProviders } = await import('../scripts/educame-dashboard/api-agent.mjs');
  const empty = setup();
  const providers = createProviders({ ...empty, connections: { openaiKey: () => '', claudeKey: () => '' }, root: '.' });
  const chosen = await providers.fallback('codex');
  assert.equal(chosen.provider, 'claude-local');
  assert.equal(chosen.model, 'sonnet');
  assert.equal(chosen.fallbackFrom, 'codex');
  assert.match(chosen.reason, /Codex sin crédito.*Claude Code/);
  assert.equal(await providers.fallback('openai'), null, 'solo se sustituye a Codex');

  const ok = setup({ codexUsed: 60 });
  assert.equal(await createProviders({ ...ok, connections: { openaiKey: () => '', claudeKey: () => '' }, root: '.' }).fallback('codex'), null);
  const renewed = setup({ resetsAt: Math.floor(Date.now() / 1000) - 60 });
  assert.equal(await createProviders({ ...renewed, connections: { openaiKey: () => '', claudeKey: () => '' }, root: '.' }).fallback('codex'), null, 'un límite ya renovado no cuenta');
  const noClaude = setup({ claudeReady: false });
  assert.equal(await createProviders({ ...noClaude, connections: { openaiKey: () => '', claudeKey: () => '' }, root: '.' }).fallback('codex'), null);
  const claudeEmpty = setup();
  claudeEmpty.operations['claude-local-limits'] = { windows: [{ usedPercent: 100, resetsAt: Math.floor(Date.now() / 1000) + 600 }] };
  assert.equal(await createProviders({ ...claudeEmpty, connections: { openaiKey: () => '', claudeKey: () => '' }, root: '.' }).fallback('codex'), null);
});

test('la cola oculta preguntas respondidas y ofrece repetir con Claude lo que Codex no terminó', async () => {
  const { queueEntries, renderQueue } = await import('../scripts/educame-dashboard/queue-view.js');
  const batch = { id: 'b1', mode: 'implementacion', engine: 'codex', state: 'finished', queuedAt: '2026-12-04T21:44:00Z',
    tasks: [{ id: 't1', app: 'control', agente: 'codex', encargo: 'Añade la sección Software interesante a LA TERRAZA' }],
    jobs: { t1: { status: 'borrador', error: 'Codex interrumpió el encargo.' } } };
  const state = { batches: [batch], history: [], board: { pushes: {} }, automaticUploads: {} };
  const messages = [
    { id: 'q', state: 'question', text: 'quiero software interesante', reply: '¿En qué app?', answeredBy: 'a', at: '2026-12-04T21:43:00Z' },
    { id: 'a', state: 'error', text: 'en la terraza', replyTo: 'q', batchId: 'b1', provider: 'codex', at: '2026-12-04T21:44:00Z' },
  ];
  const entries = queueEntries(state, messages);
  assert.deepEqual(entries.map(row => row.status), ['attention'], 'la pregunta respondida no queda como «Necesita tu respuesta»');

  const element = (tag, className = '', text = '') => ({ tag, className, textContent: text, children: [], dataset: {}, childElementCount: 0,
    append(...items) { this.children.push(...items); this.childElementCount = this.children.length; }, prepend() {}, setAttribute() {}, querySelector: () => null });
  const host = { querySelectorAll: () => [], replaceChildren(...cards) { this.cards = cards; }, append() {} };
  const counters = {};
  global.document = { getElementById: id => (counters[id] = counters[id] || {}) };
  const calls = [];
  const button = (label, handler) => ({ tag: 'button', label, handler });
  renderQueue({ state, messages, host, element, button, respond() {}, adjust() {}, retryWithClaude: row => calls.push(row.title) });
  const buttons = host.cards[0].children.find(child => child.className === 'actions').children;
  const retry = buttons.find(item => item.label === 'Repetir con Claude');
  assert.ok(retry, 'aparece el botón');
  retry.handler();
  assert.deepEqual(calls, ['Añade la sección Software interesante a LA TERRAZA'], 'se repite el encargo completo, no solo «en la terraza»');

  // Pulsar dos veces no crea duplicados: con un reintento vivo de Claude ya no se ofrece otro.
  const retrying = [...messages, { id: 'c', state: 'working', provider: 'claude-local', text: 'Añade la sección Software interesante a LA TERRAZA', batchId: 'b2', at: '2026-12-04T23:00:00Z' }];
  const queuedBatch = { id: 'b2', mode: 'implementacion', engine: 'claude-local', state: 'queued', queuedAt: '2026-12-04T23:00:00Z',
    tasks: [{ id: 't2', app: 'control', agente: 'codex', encargo: 'Añade la sección Software interesante a LA TERRAZA' }], jobs: { t2: { status: 'pendiente' } } };
  const cancelled = [];
  renderQueue({ state: { ...state, batches: [queuedBatch, batch] }, messages: retrying, host, element, button, respond() {}, adjust() {},
    retryWithClaude: () => {}, cancel: id => cancelled.push(id) });
  const labels = host.cards.map(card => (card.children.find(child => child.className === 'actions')?.children || []).map(item => item.label));
  assert.ok(!labels.flat().includes('Repetir con Claude'), 'no se ofrece un segundo reintento');
  const quitar = host.cards[labels.findIndex(list => list.includes('Quitar de la cola'))].children.find(child => child.className === 'actions').children[0];
  quitar.handler();
  assert.deepEqual(cancelled, ['b2']);
  const gone = queueEntries({ ...state, batches: [{ ...queuedBatch, state: 'finished', cancelled: true }] }, []);
  assert.equal(gone[0].status, 'cancelled');

  // Un intento sustituido se puede descartar y deja de pedir atención.
  const delivery = { id: 't1', key: 'implementacion/t1', mode: 'implementacion', status: 'borrador', error: 'Codex interrumpió el encargo.' };
  const withDelivery = { ...state, history: [delivery] };
  const discarded = [];
  renderQueue({ state: withDelivery, messages, host, element, button, respond() {}, adjust() {}, discard: item => discarded.push(item.key) });
  host.cards[0].children.find(child => child.className === 'actions').children.find(item => item.label === 'Descartar').handler();
  assert.deepEqual(discarded, ['implementacion/t1']);
  const reviewed = { ...withDelivery, board: { pushes: {}, reviews: { 'implementacion/t1': { decision: 'descartada' } } } };
  assert.equal(queueEntries(reviewed, messages)[0].status, 'cancelled');

  // Cerrado desde el repositorio tras una subida fallida: completado y sin «Reintentar».
  const closed = { ...state, automaticUploads: { t1: { state: 'failed', message: 'Hay trabajo local pendiente de guardar.' } },
    batches: [{ ...batch, jobs: { t1: { status: 'borrador', externalCompletion: { revision: 'a'.repeat(40), summary: 'Integrado a mano.' } } } }] };
  const [row] = queueEntries(closed, messages);
  assert.equal(row.status, 'completed');
  assert.equal(row.publicationRetry, false);
  delete global.document;
});
