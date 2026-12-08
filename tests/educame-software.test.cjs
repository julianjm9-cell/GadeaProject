const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

test('Software interesante valida estado y categoría y acepta fichas antiguas sin ellos', async () => {
  const { validateTool } = await import(pathToFileURL(path.join(__dirname, '../scripts/educame-dashboard/software.mjs')));
  const tool = { name: 'Herramienta', url: 'https://ejemplo.test/', summary: 'Resumen.', uses: 'Uso' };
  assert.deepEqual(validateTool(tool), { ...tool, status: 'por-probar', category: '' });
  assert.equal(validateTool({ ...tool, status: 'la-uso', category: '  Vídeo   con IA ' }).category, 'Vídeo con IA');
  assert.equal(validateTool({ ...tool, status: 'descartada' }).status, 'descartada');
  for (const bad of [{ ...tool, status: 'otra' }, { ...tool, category: 'x'.repeat(41) }, { ...tool, category: 3 }]) {
    assert.throws(() => validateTool(bad), { status: 400 });
  }
});
