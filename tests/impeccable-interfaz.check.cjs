// Comprobación de diseño de los encargos de interfaz (LA TERRAZA la añade sola cuando cambian HTML o CSS).
// Falla solo si el cambio introduce texto con contraste insuficiente; el resto se imprime como sugerencia.
// Manual: node --test tests/impeccable-interfaz.check.cjs (compara con refs/heads/main).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

test('Impeccable: el cambio no empeora el contraste del texto', async t => {
  const { createAudit, describe, marker } = await import(pathToFileURL(path.join(__dirname, '../scripts/educame-dashboard/impeccable.mjs')));
  let result;
  try { result = await createAudit()(process.cwd()); }
  catch (error) {
    // Sin red ni caché de npx la revisión no puede hacerse; no bloquea la entrega.
    t.skip('Impeccable no está disponible: ' + String(error.stderr || error.message).split(/\r?\n/)[0]);
    return;
  }
  if (!result.files.length) { t.skip('Sin cambios de HTML o CSS de interfaz.'); return; }
  for (const finding of result.suggestions) console.log(marker + describe(finding));
  assert.equal(result.blocking.length, 0, 'Contraste insuficiente introducido por el cambio:\n' + result.blocking.map(describe).join('\n'));
});
