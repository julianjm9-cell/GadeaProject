const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join, dirname } = require('node:path');

async function fixture(t) {
  const { openPanelStore } = await import('../scripts/educame-dashboard/store.mjs');
  const { createRunner, RunnerError } = await import('../scripts/educame-dashboard/runner.mjs');
  const directory = await mkdtemp(join(tmpdir(), 'educame-runner-queue-'));
  let store = openPanelStore(directory, { memory: [], tasks: [], revision: 0 });
  let runner;
  let busy = false;
  const calls = [];
  const options = { model: 'ensayo', readiness: async () => { if (busy) throw new RunnerError(409, 'Publicación en curso'); },
    baseRevision: async () => 'a'.repeat(40), generator: () => async task => {
      calls.push(task.id);
      return { draft: { resumen: task.id, entrega: task.encargo, comprobaciones: [], pendientes: [] } };
    } };
  const open = () => { runner = createRunner(store, directory, options); return runner; };
  open();
  t.after(async () => { runner.close(); await runner.wait(); store.close(); assert.equal(dirname(directory), tmpdir()); await rm(directory, { recursive: true, force: true }); });
  return { directory, calls, options, get store() { return store; }, get runner() { return runner; }, setBusy(value) { busy = value; },
    async reopen() { runner.close(); await runner.wait(); store.close(); store = openPanelStore(directory, {}); open(); } };
}

const task = id => ({ id, app: 'profesor', agente: 'juegos', encargo: 'Ensayo ' + id });
const request = id => ({ mode: 'real', engine: 'codex', tasks: [task(id)], enqueue: true });

for (const [engine, selectedModel] of [['codex', 'modelo-codex'], ['claude-local', 'sonnet']]) {
  test(`el motor ${engine} y su modelo llegan a todas las tareas tras reabrir la cola`, async t => {
    const f = await fixture(t);
    const { createChat } = await import('../scripts/educame-dashboard/chat.mjs');
    const received = [];
    f.options.generator = () => async task => {
      received.push([task.provider, task.codexModel, task.providerModel]);
      return { draft: { resumen: task.id, entrega: task.encargo, comprobaciones: [], pendientes: [] } };
    };
    f.setBusy(true);
    const adapter = {
      status: async () => ({ ready: true }),
      models: async () => [{ id: selectedModel }],
      coordinate: async ({ model }) => {
        assert.equal(model, selectedModel);
        return { plan: { action: 'implement', reply: 'Preparando cambios', tasks: [
          { app: 'profesor', agent: 'juegos', request: 'Mejora las pistas', after: null },
          { app: 'control', agent: 'codex', request: 'Ajusta el foco', after: null },
        ] } };
      },
    };
    const chat = createChat({ store: f.store, runner: f.runner, providers: {
      get: provider => { assert.equal(provider, engine); return adapter; },
      fallback: async () => assert.fail('Una selección explícita conserva el motor solicitado'),
    },
      readDelivery: async () => null, assertIdle() {} });
    try {
      const body = { id: require('node:crypto').randomUUID(), provider: engine, model: selectedModel,
        explicitEngine: true, text: 'Mejora las pistas y ajusta el foco' };
      await chat.send(body);
      await chat.wait();
      await chat.send(body);
      const [row] = (await chat.read()).messages;
      assert.equal(row.explicitEngine, true);
      assert.equal(row.model, selectedModel);
      assert.equal(f.store.batch(row.batchId).state, 'queued');
    } finally { chat.close(); await chat.wait(); }
    await f.reopen();
    f.setBusy(false);
    await f.runner.pump();
    await f.runner.wait();
    const expected = engine === 'codex' ? [engine, selectedModel, undefined] : [engine, undefined, selectedModel];
    assert.deepEqual(received, [expected, expected]);
  });
}

test('quitar un duplicado persiste, no se ejecuta y conserva el progreso del siguiente',async t=>{
 const f=await fixture(t);let release;
 const gate=new Promise(resolve=>{release=resolve;});
 f.options.generator=()=>async task=>{f.calls.push(task.id);f.runner.progress(task.id,'Comprobando los cambios (1/1).');await gate;return{draft:{resumen:'Ensayo',entrega:task.encargo,comprobaciones:[],pendientes:[]}};};
 f.setBusy(true);const duplicate=await f.runner.start(request('duplicado'));const next=await f.runner.start(request('conservado'));
 assert.equal(f.runner.cancel(duplicate.id).cancelled,true);assert.equal(f.runner.cancel(duplicate.id).cancelled,true);
 await f.reopen();assert.equal(f.store.batch(duplicate.id).cancelled,true);
 f.setBusy(false);await f.runner.pump();
 try{
  for(let i=0;i<50&&!f.calls.length;i++)await new Promise(resolve=>setTimeout(resolve,10));
  assert.deepEqual(f.calls,['conservado']);
  assert.equal(f.store.batch(next.id).jobs.conservado.progress.message,'Comprobando los cambios (1/1).');
  assert.throws(()=>f.runner.cancel(next.id),{status:409});
 }finally{release();}
 await f.runner.wait();assert.equal(f.store.batch(next.id).state,'finished');
});

test('dos trabajos quedan guardados durante una publicación y continúan en orden tras reiniciar', async t => {
  const f = await fixture(t);
  f.setBusy(true);
  const first = await f.runner.start(request('primero'));
  const second = await f.runner.start(request('segundo'));
  assert.equal(first.state, 'queued'); assert.equal(second.state, 'queued');
  assert.equal((await f.runner.start(request('primero'))).id, first.id);
  assert.equal(f.runner.queued().length, 2);
  assert.deepEqual(f.calls, []);
  await f.reopen();
  f.setBusy(false);
  await f.runner.pump(); await f.runner.wait();
  await f.runner.pump(); await f.runner.wait();
  assert.deepEqual(f.calls, ['primero', 'segundo']);
  assert.equal(f.store.batch(first.id).state, 'finished');
  assert.equal(f.store.batch(second.id).state, 'finished');
});

test('recupera trabajos interrumpidos sin reenviar pasos inciertos y deja pasar los siguientes', async t => {
  const f = await fixture(t);
  f.setBusy(true);
  const first = await f.runner.start({ ...request('pendiente'), tasks: [task('incierto'), task('pendiente')] });
  const frozen = f.store.batch(first.id);
  Object.assign(frozen, { state: 'paused', pid: null });
  frozen.jobs.incierto = { status: 'en curso', fingerprint: 'original' };
  f.store.update(frozen);
  await f.runner.start(request('siguiente'));
  f.setBusy(false);
  await f.runner.pump(); await f.runner.wait();
  assert.equal(f.store.batch(first.id).jobs.incierto.status, 'interrumpido');
  assert.deepEqual(f.calls, ['pendiente']);
  await f.runner.pump(); await f.runner.wait();
  assert.deepEqual(f.calls, ['pendiente', 'siguiente']);
});

test('dos servidores que comparten la cola no ejecutan dos veces el mismo encargo', async t => {
  const f = await fixture(t);
  f.setBusy(true);
  await f.runner.start(request('unico'));
  const { createRunner } = await import('../scripts/educame-dashboard/runner.mjs');
  const other = createRunner(f.store, f.directory, f.options);
  f.setBusy(false);
  await Promise.all([f.runner.pump(), other.pump()]);
  await Promise.all([f.runner.wait(), other.wait()]);
  other.close();
  assert.deepEqual(f.calls, ['unico']);
});

test('un fallo de una tarea no impide completar la tarea independiente de otra app', async t => {
  const f = await fixture(t);
  f.options.generator = () => async input => input.app === 'control' ? { error: 'Error de ensayo' } :
    { draft: { resumen: 'Funciona', entrega: 'Hecho', comprobaciones: [], pendientes: [] } };
  await f.reopen();
  await f.runner.start({ ...request('bueno'), tasks: [{ ...task('malo'), app: 'control' }, task('bueno')] });
  await f.runner.wait();
  const batch = f.runner.latest();
  assert.equal(batch.state, 'finished');
  assert.equal(batch.jobs.malo.status, 'fallido');
  assert.equal(batch.jobs.bueno.status, 'borrador');
});

test('el recibo de cuota de una ejecución se conserva tras reabrir la cola', async t => {
  const f = await fixture(t);
  f.options.generator = () => async () => ({
    draft: { resumen: 'Ensayo', entrega: 'Hecho', comprobaciones: [], pendientes: [] },
    executionQuota: { window: 'daily', percent: 0.25 },
    limits: { usedPercent: 70 },
  });
  await f.reopen();
  const batch = await f.runner.start(request('con-cuota'));
  await f.runner.wait();
  await f.reopen();
  assert.deepEqual(f.runner.latest().jobs['con-cuota'].consumption,
    { quotas: [{ window: 'daily', percent: 0.25 }] });
  assert.equal(f.runner.latest().id, batch.id);
});
