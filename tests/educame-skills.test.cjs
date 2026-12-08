const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join, resolve } = require('node:path');

test('las skills de Educame son válidas y Claude ve las mismas que Codex', async () => {
  const { differences, skillNames, source } = await import('../scripts/sync-skills.mjs');
  const names = skillNames();
  for (const expected of ['contexto-app', 'qa-juegos', 'ux-paridad', 'campana-app', 'cierre-entrega', 'adaptar-app', 'editor-video',
    'playwright-educame', 'seo-audit', 'analytics', 'performance-web', 'frontend-design-educame', 'remotion-educame',
    'diseno-juego-educativo', 'verificar-publicacion']) {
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
  const { readSkillCatalog } = await import('../scripts/educame-dashboard/skill-catalog.mjs');
  const { categories, skills } = await readSkillCatalog(resolve(__dirname, '..'));
  assert.deepEqual(skills.map(skill => skill.id).sort(), names.sort());
  assert.ok(skills.every(skill => skill.synced && Object.hasOwn(categories, skill.category)));
  assert.ok(skills.find(skill => skill.id === 'diseno-juego-educativo').agents.includes('juegos'));
});
