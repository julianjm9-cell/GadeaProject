const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

test('las skills de Educame son válidas y Claude ve las mismas que Codex', async () => {
  const { differences, skillNames, source } = await import('../scripts/sync-skills.mjs');
  const names = skillNames();
  for (const expected of ['contexto-app', 'qa-juegos', 'ux-paridad', 'campana-app', 'cierre-entrega', 'adaptar-app', 'editor-video']) {
    assert.ok(names.includes(expected), 'falta la skill ' + expected);
  }
  for (const name of names) {
    const text = readFileSync(join(source, name, 'SKILL.md'), 'utf8');
    const header = /^---\r?\nname: ([a-z0-9-]+)\r?\ndescription: (.+)\r?\n---/.exec(text);
    assert.ok(header, name + ' necesita cabecera name/description');
    assert.equal(header[1], name, 'el nombre coincide con la carpeta');
    assert.ok(header[2].length > 60 && header[2].length <= 1024, name + ': la descripción dice qué hace y cuándo usarla');
  }
  assert.deepEqual(differences(), [], 'ejecuta npm run skills para copiar las skills a .claude/skills');
});
