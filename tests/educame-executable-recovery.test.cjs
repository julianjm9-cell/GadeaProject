const { test } = require('node:test');
const assert = require('node:assert/strict');
const { join } = require('node:path');

test('una actualización de Windows no conserva una ruta de Codex eliminada y elige la versión numérica reciente', async () => {
  const { localExecutable } = await import('../scripts/educame-dashboard/local-executables.mjs');
  const base = join(process.cwd(), 'programas');
  const found = localExecutable('codex', { platform: 'win32',
    env: { EDUCAME_CODEX_EXECUTABLE: join(base, 'codex-eliminado.exe'), ProgramFiles: base },
    list: () => ['OpenAI.Codex_26.9_x64', 'OpenAI.Codex_26.12_x64'],
    exists: path => !path.endsWith('codex-eliminado.exe'),
  });
  assert.equal(found, join(base, 'WindowsApps', 'OpenAI.Codex_26.12_x64', 'app', 'resources', 'codex.exe'));
});

test('Codex y Claude recuperan su ejecutable tras actualizarse sin reiniciar LA TERRAZA', async () => {
  const { createCodex } = await import('../scripts/educame-dashboard/codex.mjs');
  const { createClaudeLocal } = await import('../scripts/educame-dashboard/claude-local.mjs');
  let version = 'anterior'; const calls = [];
  const codex = createCodex({ executable: () => version, execute: async value => { calls.push(value); return { code: 0 }; } });
  const claude = createClaudeLocal({ executable: () => version, run: async value => { calls.push(value); return { code: 0, stdout: '{"loggedIn":true}' }; } });
  await codex.status(true); await claude.status(true);
  version = 'actualizada';
  assert.equal((await codex.status(true)).ready, true);
  assert.equal((await claude.status(true)).ready, true);
  assert.deepEqual(calls, ['anterior', 'anterior', 'actualizada', 'actualizada']);
});
