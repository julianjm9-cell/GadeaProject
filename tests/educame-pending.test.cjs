const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

test('Pendientes conserva edición y estado tras reinicio, no resiembra y rechaza escrituras antiguas', async () => {
  const { openPanelStore } = await import('../scripts/educame-dashboard/store.mjs');
  const { createPending, blocks, initialPending, claudeExtras } = await import('../scripts/educame-dashboard/pending.mjs');
  const dir = await mkdtemp(join(tmpdir(), 'educame-pending-'));
  const total = initialPending.length + claudeExtras.length;
  let store;
  try {
    store = openPanelStore(dir, {}); let pending = createPending(store);
    assert.equal(initialPending.length, 25);
    assert.equal(pending.list().length, total);
    const first = pending.list()[0];
    assert.equal(first.kind, 'linea', 'las líneas del informe se presentan como líneas de trabajo');
    pending.save(first.id, { ...first, title: 'Revisión personal', status: 'done' });
    assert.throws(() => pending.save(first.id, { ...first, title:'Obsoleta' }), error => error.status === 409);
    assert.throws(() => pending.save(null, { title:'', detail:'', block:blocks[0], status:'pending' }));
    assert.throws(() => pending.save(null, { title:'X', detail:'', block:blocks[0], status:'pending', kind:'cohete' }), /tipo/);
    pending.save(null, { title:'Una idea nueva', detail:'Conservar', block:'Ideas', status:'later', kind:'idea', owner:'propietario', priority:'alta' });
    store.close(); store = openPanelStore(dir, {}); pending = createPending(store);
    assert.equal(pending.list().length, total + 1);
    assert.equal(pending.list()[0].status, 'done');
    assert.equal(pending.list()[0].title, 'Revisión personal');
    const idea = pending.list().filter(x => x.title === 'Una idea nueva');
    assert.equal(idea.length, 1);
    assert.deepEqual([idea[0].owner, idea[0].priority], ['propietario', 'alta']);
  } finally { store?.close(); await rm(dir, { recursive:true, force:true }); }
});

test('Una lista ya sembrada recibe una sola vez los agentes, conectores y tareas añadidos', async () => {
  const { openPanelStore } = await import('../scripts/educame-dashboard/store.mjs');
  const { createPending, initialPending, claudeExtras, kinds, owners } = await import('../scripts/educame-dashboard/pending.mjs');
  const dir = await mkdtemp(join(tmpdir(), 'educame-pending-extras-'));
  let store;
  try {
    store = openPanelStore(dir, {});
    // Lista guardada con la versión anterior: sin tipos y con un pendiente editado por el propietario.
    const legacy = initialPending.map(({ kind, owner, priority, ...item }) => item);
    legacy[3] = { ...legacy[3], title: 'Editado por el propietario', revision: 2 };
    store.writeOperation('pending-library', { seeded: true, items: legacy });
    let list = createPending(store).list();
    assert.equal(list.length, initialPending.length + claudeExtras.length);
    assert.equal(list[3].title, 'Editado por el propietario', 'no se pisan ediciones');
    assert.ok(list.some(x => x.id === 'cl-agente-qa' && x.kind === 'agente'));
    assert.ok(list.filter(x => x.owner === 'propietario').length >= 5, 'hay tareas del propietario');
    for (const item of claudeExtras) assert.ok(kinds[item.kind] && owners[item.owner] !== undefined, item.id);
    // Si el propietario borra o cambia uno añadido, recargar no lo vuelve a crear.
    store.writeOperation('pending-library', { ...store.operation('pending-library'), items: store.operation('pending-library').items.filter(x => x.id !== 'cl-sentry') });
    store.close(); store = openPanelStore(dir, {});
    list = createPending(store).list();
    assert.equal(list.filter(x => x.id === 'cl-sentry').length, 0);
    assert.equal(new Set(list.map(x => x.id)).size, list.length, 'sin duplicados');
  } finally { store?.close(); await rm(dir, { recursive:true, force:true }); }
});
