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
