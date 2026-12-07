const { test } = require('node:test');
const assert = require('node:assert/strict');

function fakeStore(batches, board = { pushes: {}, reviews: {} }) {
  const ops = {};
  return { ops, operation: key => ops[key] && structuredClone(ops[key]), writeOperation: (key, value) => { ops[key] = structuredClone(value); },
    transaction: fn => fn(), batches: () => batches, board: () => board };
}
const finished = (id, taskId, extra = {}) => ({ id, mode: 'implementacion', state: 'finished', finishedAt: new Date().toISOString(),
  tasks: [{ id: taskId, encargo: 'Rehacer HazloTú' }], jobs: { [taskId]: { status: 'borrador', error: 'La revisión conserva puntos pendientes.' } }, ...extra });

test('El piloto corrige solo dos veces y después pregunta; nunca deja un encargo sin salida', async () => {
  const { createAutopilot, maxRounds } = await import('../scripts/educame-dashboard/autopilot.mjs');
  const deliveries = {
    'implementacion/t1': { implementation: { base: 'abc', verified: false }, draft: { pendientes: ['Rehacer la v2 con Claude Code.'] },
      checks: [{ passed: false, command: 'python -m pytest backend/tests/test_access_control.py' }, { passed: true, command: 'node --test a.cjs' }] },
  };
  const batches = [finished('b1', 't1')];
  const store = fakeStore(batches);
  const adjustments = [];
  const pilot = createAutopilot({ store, readDelivery: async key => deliveries[key], automatic: { status: () => ({}) }, runner: {},
    adjust: async input => { adjustments.push(input); } });
  await pilot.pump();
  assert.equal(adjustments.length, 1);
  assert.match(adjustments[0].taskId, /^auto-/);
  assert.equal(adjustments[0].key, 'implementacion/t1');
  assert.match(adjustments[0].contexto, /Ajuste automático 1 de 2/);
  assert.match(adjustments[0].contexto, /Rehacer la v2 con Claude Code/);
  assert.match(adjustments[0].contexto, /test_access_control/);
  assert.doesNotMatch(adjustments[0].contexto, /a\.cjs/, 'solo menciona las pruebas que fallaron');
  assert.match(adjustments[0].contexto, /PREGUNTA:/);
  assert.equal(pilot.status().tasks[adjustments[0].taskId].round, 1);

  // La segunda ronda también falla: tras maxRounds, una pregunta y ningún ajuste más.
  let current = adjustments[0].taskId, previous = 't1';
  for (let round = 2; round <= maxRounds + 1; round++) {
    batches.push({ ...finished('b' + round, current), tasks: [{ id: current, encargo: 'Rehacer HazloTú', continuar: previous }] });
    previous = current;
    deliveries['implementacion/' + current] = deliveries['implementacion/t1'];
    await pilot.pump();
    if (round <= maxRounds) current = adjustments.at(-1).taskId;
  }
  assert.equal(adjustments.length, maxRounds);
  const question = pilot.status().questions[current];
  assert.match(question.text, /Lo he intentado 2 veces/);
  assert.match(question.text, /Dime cómo seguir/);
  await pilot.pump();
  assert.equal(adjustments.length, maxRounds, 'mientras espera tu respuesta no hace nada más');
  pilot.answered(current);
  assert.equal(pilot.status().questions[current], undefined);
});

test('El piloto pregunta lo que el agente marca como PREGUNTA, reintenta subidas pasajeras y retoma colas', async () => {
  const { createAutopilot } = await import('../scripts/educame-dashboard/autopilot.mjs');
  let clock = Date.parse('2026-12-07T18:00:00Z');
  const deliveries = {
    'implementacion/q': { implementation: { base: 'a' }, draft: { pendientes: ['PREGUNTA: ¿La sección va en el menú o dentro de HazloTú?'] } },
    'implementacion/u': { implementation: { base: 'a', verified: true } },
  };
  const batches = [finished('bq', 'q', { finishedAt: new Date(clock).toISOString() }), finished('bu', 'u', { finishedAt: new Date(clock).toISOString() }),
    { id: 'bp', mode: 'implementacion', state: 'paused', queuedAt: new Date(clock).toISOString(), tasks: [], jobs: {} },
    finished('old', 'viejo', { finishedAt: '2026-12-01T10:00:00Z' })];
  const store = fakeStore(batches);
  const retries = [], resumed = [], adjustments = [];
  const pilot = createAutopilot({ store, now: () => clock, readDelivery: async key => deliveries[key] || { implementation: { base: 'a' } },
    automatic: { status: () => ({ u: { state: 'failed', message: 'Hay trabajo local pendiente de guardar.' } }), retry: id => retries.push(id) },
    runner: { resume: async id => { resumed.push(id); } }, adjust: async input => adjustments.push(input) });
  await pilot.pump();
  assert.match(pilot.status().questions.q.text, /^¿La sección va en el menú/);
  assert.deepEqual(retries, ['u']);
  assert.deepEqual(resumed, ['bp']);
  assert.deepEqual(adjustments, [], 'no toca encargos anteriores a la activación');
  await pilot.pump();
  assert.deepEqual(retries, ['u'], 'espera unos minutos entre reintentos');
  assert.deepEqual(resumed, ['bp'], 'retoma una cola una sola vez');
  clock += 4 * 60_000;
  await pilot.pump();
  assert.deepEqual(retries, ['u', 'u']);
});

test('Las tarjetas con piloto muestran «Resolviéndolo solo» o una pregunta, sin reintentos manuales', async () => {
  const { queueEntries } = await import('../scripts/educame-dashboard/queue-view.js');
  const state = { history: [], board: { pushes: {}, reviews: {} }, automaticUploads: {},
    autopilot: { maxRounds: 2, tasks: { 'auto-1': { round: 1 } }, questions: { t2: { text: '¿Quito esa parte?' } } },
    batches: [
      { id: 'a', mode: 'implementacion', state: 'finished', tasks: [{ id: 't1', encargo: 'Uno' }], jobs: { t1: { status: 'borrador', error: 'Pendientes' } } },
      { id: 'b', mode: 'implementacion', state: 'finished', tasks: [{ id: 't2', encargo: 'Dos' }], jobs: { t2: { status: 'borrador' } } },
      { id: 'c', mode: 'implementacion', state: 'running', tasks: [{ id: 'auto-1', encargo: 'Tres' }], jobs: { 'auto-1': { status: 'en curso' } } },
    ] };
  const rows = Object.fromEntries(queueEntries(state, []).map(row => [row.id, row]));
  assert.equal(rows.t1.status, 'fixing');
  assert.equal(rows.t2.status, 'question');
  assert.equal(rows.t2.detail, '¿Quito esa parte?');
  assert.equal(rows.t2.publicationRetry, false);
  assert.match(rows['auto-1'].detail, /^Ajuste automático 1 de 2 · /);
  assert.equal(queueEntries(state, [])[0].id, 't2', 'las preguntas van primero');
});

test('Sin cuota de Claude el piloto reintenta con otro motor sin gastar rondas ni preguntar', async () => {
  const { createAutopilot } = await import('../scripts/educame-dashboard/autopilot.mjs');
  const { limitMessage } = await import('../scripts/educame-dashboard/claude-local.mjs');
  let clock = Date.now();
  const batches = [finished('bl', 'l1', { jobs: { l1: { status: 'interrumpido', error: limitMessage } } })];
  const store = fakeStore(batches);
  const adjustments = [];
  const pilot = createAutopilot({ store, now: () => clock, readDelivery: async () => ({ implementation: { base: 'a' } }),
    automatic: { status: () => ({}) }, runner: {}, adjust: async input => { adjustments.push(input); } });
  await pilot.pump();
  assert.equal(adjustments.length, 1);
  assert.equal(adjustments[0].avoid, 'claude-local');
  assert.equal(pilot.status().tasks[adjustments[0].taskId].round, 0, 'el límite no cuenta como intento');
  assert.doesNotMatch(adjustments[0].contexto, /límite de uso/);
  // El reintento también choca con el límite: espera 20 minutos antes de volver a probar.
  const retry = adjustments[0].taskId;
  batches.push(finished('bl2', retry, { tasks: [{ id: retry, encargo: 'x', continuar: 'l1' }], jobs: { [retry]: { status: 'interrumpido', error: limitMessage } } }));
  await pilot.pump();
  assert.equal(adjustments.length, 1);
  clock += 21 * 60_000;
  await pilot.pump();
  assert.equal(adjustments.length, 2);
  assert.deepEqual(pilot.status().questions, {});
});
