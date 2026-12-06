const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

test('Pendientes conserva edición y estado tras reinicio, no resiembra y rechaza escrituras antiguas', async () => {
  const { openPanelStore } = await import('../scripts/educame-dashboard/store.mjs');
  const { createPending, blocks } = await import('../scripts/educame-dashboard/pending.mjs');
  const dir = await mkdtemp(join(tmpdir(), 'educame-pending-'));
  let store;
  try {
    store = openPanelStore(dir, {}); let pending = createPending(store);
    assert.equal(pending.list().length, 25);
    const first = pending.list()[0];
    pending.save(first.id, { ...first, title: 'Revisión personal', status: 'done' });
    assert.throws(() => pending.save(first.id, { ...first, title:'Obsoleta' }), error => error.status === 409);
    assert.throws(() => pending.save(null, { title:'', detail:'', block:blocks[0], status:'pending' }));
    pending.save(null, { title:'Una idea nueva', detail:'Conservar', block:'Ideas', status:'later' });
    store.close(); store = openPanelStore(dir, {}); pending = createPending(store);
    assert.equal(pending.list().length, 26);
    assert.equal(pending.list()[0].status, 'done');
    assert.equal(pending.list()[0].title, 'Revisión personal');
    assert.equal(pending.list().filter(x => x.title === 'Una idea nueva').length, 1);
  } finally { store?.close(); await rm(dir, { recursive:true, force:true }); }
});
