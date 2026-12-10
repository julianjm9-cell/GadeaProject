const { test } = require('node:test');
const assert = require('node:assert/strict');

test('la bitácora distingue firmas, integraciones y áreas sin atribuir commits antiguos a un agente', async () => {
  const { agentOf, areaOf } = await import('../scripts/bitacora.mjs');
  assert.equal(agentOf('Integra cambios', 'Agente: Codex\n'), 'Codex');
  assert.equal(agentOf('Mejora', 'Co-Authored-By: Claude <noreply@example.org>'), 'Claude');
  assert.equal(agentOf('Merge pull request', ''), 'Integración');
  assert.equal(agentOf('Cambio antiguo', ''), 'Sin firmar');
  assert.equal(areaOf(['scripts/educame-dashboard.mjs', 'apps/cambridge/index.html', 'docs/relevos/test.md']), 'terraza, cambridge, relevos');
});

test('la bitácora distingue un cierre explícito de notas históricas y conserva relevos pendientes', async () => {
  const { isOpenHandoff } = await import('../scripts/bitacora.mjs');
  const names = ['uno.md', 'uno-cierre.md', 'dos.md', 'tres.md'];
  assert.equal(isOpenHandoff('uno.md', names), false);
  assert.equal(isOpenHandoff('uno-cierre.md', names), false);
  assert.equal(isOpenHandoff('dos.md', names, '# Encargo\nEstado: cerrado\n'), false);
  assert.equal(isOpenHandoff('tres.md', names, 'El estado cerrado se discutió.\nEstado: pendiente\n'), true);
});
