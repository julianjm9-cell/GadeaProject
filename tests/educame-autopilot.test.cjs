const { test } = require('node:test');
const assert = require('node:assert/strict');

function fakeStore(batches, board = { pushes: {}, reviews: {} }) {
  const ops = {};
  return { ops, operation: key => ops[key] && structuredClone(ops[key]), writeOperation: (key, value) => { ops[key] = structuredClone(value); },
    transaction: fn => fn(), batches: () => batches, board: () => board };
}
const finished = (id, taskId, extra = {}) => ({ id, mode: 'implementacion', state: 'finished', finishedAt: new Date().toISOString(),
  tasks: [{ id: taskId, encargo: 'Rehacer HazloTú' }], jobs: { [taskId]: { status: 'borrador', error: 'La revisión conserva puntos pendientes.' } }, ...extra });

test('El encargo es un objetivo: itera con historial, cambia de motor si se atasca y solo pregunta sin avance', async () => {
  const { createAutopilot, maxRounds } = await import('../scripts/educame-dashboard/autopilot.mjs');
  const stuck = { provider: 'codex', implementation: { base: 'abc', verified: false }, draft: { pendientes: ['Rehacer la v2 con Claude Code.'] },
    checks: [{ passed: false, command: 'python -m pytest backend/tests/test_access_control.py' }, { passed: true, command: 'node --test a.cjs' }] };
  const deliveries = { 'implementacion/t1': stuck };
  const batches = [finished('b1', 't1')];
  const store = fakeStore(batches);
  const adjustments = [];
  const pilot = createAutopilot({ store, readDelivery: async key => deliveries[key], automatic: { status: () => ({}) }, runner: {},
    adjust: async input => { adjustments.push(input); } });
  await pilot.pump();
  assert.equal(adjustments.length, 1);
  assert.match(adjustments[0].taskId, /^auto-/);
  assert.equal(adjustments[0].key, 'implementacion/t1');
  assert.match(adjustments[0].contexto, new RegExp(`Iteración 1 de ${maxRounds}`));
  assert.match(adjustments[0].contexto, /OBJETIVO\nRehacer HazloTú/);
  assert.match(adjustments[0].contexto, /Rehacer la v2 con Claude Code/);
  assert.match(adjustments[0].contexto, /test_access_control/);
  assert.doesNotMatch(adjustments[0].contexto, /a\.cjs/, 'solo menciona las pruebas que fallaron');
  assert.match(adjustments[0].contexto, /PREGUNTA:/);
  assert.equal(adjustments[0].avoid, undefined);
  assert.equal(pilot.status().tasks[adjustments[0].taskId].round, 1);
  const next = async delivery => {
    const previous = batches.at(-1).tasks[0].id, current = adjustments.at(-1).taskId;
    batches.push({ ...finished('b' + batches.length, current), tasks: [{ id: current, encargo: 'Rehacer HazloTú', continuar: previous }] });
    deliveries['implementacion/' + current] = delivery;
    await pilot.pump();
    return current;
  };

  // Avanza: otra iteración con el mismo motor y el historial del intento anterior.
  await next({ ...stuck, draft: { pendientes: ['Falta el calendario.'] } });
  assert.equal(adjustments.length, 2);
  assert.equal(adjustments[1].avoid, undefined);
  assert.match(adjustments[1].contexto, /Intentos anteriores[\s\S]*Iteración 0 \(codex\): Rehacer la v2/);
  // Acaba igual que la anterior: la siguiente la hace el otro motor.
  await next({ ...stuck, draft: { pendientes: ['Falta el calendario.'] } });
  assert.equal(adjustments.length, 3);
  assert.equal(adjustments[2].avoid, 'codex');
  // Tampoco avanza con el otro motor: una pregunta con el historial y nada más.
  const last = await next({ ...stuck, provider: 'claude-local', draft: { pendientes: ['Falta el calendario.'] } });
  assert.equal(adjustments.length, 3);
  assert.match(pilot.status().questions[last].text, /las últimas acaban igual/);
  assert.equal(pilot.status().goals.t1.iterations, 4);
  await pilot.pump();
  assert.equal(adjustments.length, 3, 'mientras espera tu respuesta no hace nada más');
  pilot.answered(last);
  assert.equal(pilot.status().questions[last], undefined);
  assert.equal(pilot.status().goals.t1.stalls, 0, 'tu respuesta reinicia el contador de atascos');
});

test('Mientras avanza, el objetivo itera hasta su presupuesto y el agente puede declararlo imposible', async () => {
  const { createAutopilot, maxRounds } = await import('../scripts/educame-dashboard/autopilot.mjs');
  const deliveries = { 'implementacion/t1': { implementation: { base: 'abc' }, draft: { pendientes: ['Paso 0'] } } };
  const batches = [finished('b1', 't1')];
  const adjustments = [];
  const pilot = createAutopilot({ store: fakeStore(batches), readDelivery: async key => deliveries[key], automatic: { status: () => ({}) }, runner: {},
    adjust: async input => { adjustments.push(input); } });
  await pilot.pump();
  let previous = 't1';
  for (let round = 1; round <= maxRounds; round++) {
    const current = adjustments.at(-1).taskId;
    batches.push({ ...finished('b' + round, current), tasks: [{ id: current, encargo: 'x', continuar: previous }] });
    deliveries['implementacion/' + current] = { implementation: { base: 'abc' }, draft: { pendientes: ['Paso ' + 'abcdefghijklmnop'[round]] } };
    previous = current;
    await pilot.pump();
  }
  assert.equal(adjustments.length, maxRounds, 'cada iteración con avance sigue sola');
  assert.match(pilot.status().questions[previous].text, new RegExp(`He agotado las ${maxRounds} iteraciones`));

  const impossible = createAutopilot({ store: fakeStore([finished('i', 'i1')]), automatic: { status: () => ({}) }, runner: {}, adjust: async () => assert.fail(),
    readDelivery: async () => ({ implementation: { base: 'a' }, draft: { pendientes: ['IMPOSIBLE: la API externa no existe.'] } }) });
  await impossible.pump();
  assert.match(impossible.status().questions.i1.text, /no se puede cumplir así: la API externa no existe/);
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

test('Un lote pausado vuelve a intentarse tras una publicación o desconexión, sin repetir una reanudación aceptada', async () => {
  const { createAutopilot } = await import('../scripts/educame-dashboard/autopilot.mjs');
  const { queueEntries } = await import('../scripts/educame-dashboard/queue-view.js');
  let clock = Date.parse('2026-12-24T00:00:00Z'), calls = 0;
  const batches = [finished('lote', 'pausado', { state: 'paused', finishedAt: new Date(clock).toISOString() })];
  const store = fakeStore(batches);
  const start = () => createAutopilot({ store, now: () => clock, runner: { async resume(id) {
    assert.equal(id, 'lote');
    calls++;
    if (calls === 1) throw Object.assign(new Error('Publicación en curso'), { status: 409 });
    if (calls === 2) throw Object.assign(new Error('Claude sin conexión'), { status: 503 });
    return { state: 'running' };
  } } });
  let pilot = start();
  const row = () => queueEntries({ history: [], batches, board: store.board(), autopilot: pilot.status() })[0];
  await Promise.all([pilot.pump(), pilot.pump()]);
  assert.equal(calls, 1);
  clock += 15000;
  await pilot.pump();
  assert.equal(calls, 2);
  assert.match(row().detail, /Claude sin conexión/);
  pilot = start();
  clock += 15000;
  await pilot.pump();
  assert.equal(calls, 2, 'el reinicio conserva la espera');
  clock += 60000;
  await pilot.pump();
  await pilot.pump();
  assert.equal(calls, 3);
  assert.equal(row().status, 'attention', 'si se vuelve a pausar, el usuario puede retomar el lote');
  assert.equal(row().manualResume, true);
  batches[0].state = 'running';
  batches[0].jobs.pausado = { status: 'en curso' };
  assert.equal(row().status, 'running');
  assert.equal(row().manualResume, false);
});

test('Las tarjetas con piloto muestran «Resolviéndolo solo» o una pregunta, sin reintentos manuales', async () => {
  const { queueEntries } = await import('../scripts/educame-dashboard/queue-view.js');
  const state = { history: [], board: { pushes: {}, reviews: {} }, automaticUploads: {},
    autopilot: { maxRounds: 10, tasks: { 'auto-1': { round: 1 } }, questions: { t2: { text: '¿Quito esa parte?' } } },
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
  assert.match(rows['auto-1'].detail, /^Objetivo · iteración 1 de 10 · /);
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
