const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, readdirSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

test('La base del panel se copia una vez al día y conserva las 7 copias más recientes', async () => {
  const { openPanelStore } = await import('../scripts/educame-dashboard/store.mjs');
  const { DatabaseSync } = await import('node:sqlite');
  const directory = mkdtempSync(join(tmpdir(), 'panel-copia-'));
  const store = openPanelStore(directory, { memory: [], tasks: [] });
  try {
    store.writeOperation('prueba', { valor: 1 });
    for (let day = 1; day <= 9; day++) assert.ok(store.dailyBackup(`2026-12-0${day}`));
    assert.equal(store.dailyBackup('2026-12-09'), null, 'el mismo día no repite la copia');
    const copies = readdirSync(join(directory, 'backups')).sort();
    assert.deepEqual(copies, ['03', '04', '05', '06', '07', '08', '09'].map(day => `diaria-2026-12-${day}.sqlite`));
    const copy = new DatabaseSync(join(directory, 'backups', copies.at(-1)), { readOnly: true });
    assert.equal(JSON.parse(copy.prepare("SELECT value FROM state WHERE key = 'prueba'").get().value).valor, 1);
    assert.equal(copy.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    copy.close();
  } finally { store.close(); rmSync(directory, { recursive: true, force: true }); }
});
