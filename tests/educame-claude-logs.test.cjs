const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, mkdir, rm, writeFile, utimes } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

test('Claude logs suma el consumo de hoy y de 7 días sin duplicar respuestas en streaming', async () => {
  const { createClaudeLogs, localDay } = await import('../scripts/educame-dashboard/claude-logs.mjs');
  const folder = await mkdtemp(join(tmpdir(), 'claude-logs-'));
  try {
    const now = new Date();
    const today = now.toISOString();
    const old = new Date(now.getTime() - 3 * 86_400_000).toISOString();
    const ancient = new Date(now.getTime() - 30 * 86_400_000).toISOString();
    const line = (id, timestamp, model, usage) => JSON.stringify({ type: 'assistant', requestId: 'r-' + id, timestamp,
      message: { id, model, usage } });
    await mkdir(join(folder, 'proyecto'), { recursive: true });
    await writeFile(join(folder, 'proyecto', 'sesion.jsonl'), [
      line('a', today, 'claude-opus-5-5', { input_tokens: 1, output_tokens: 1 }),
      line('a', today, 'claude-opus-5-5', { input_tokens: 10, output_tokens: 20, cache_read_input_tokens: 100 }),
      line('b', old, 'claude-sonnet-5-5', { input_tokens: 5, output_tokens: 5 }),
      line('c', ancient, 'claude-sonnet-5-5', { input_tokens: 999, output_tokens: 999 }),
      line('d', today, '<synthetic>', { input_tokens: 50, output_tokens: 50 }),
      JSON.stringify({ type: 'user', message: { content: 'hola' } }), '{ roto',
    ].join('\n'));
    const usage = createClaudeLogs({ folder, interval: 0 });
    const result = await usage();
    assert.deepEqual(result.today, { tokens: 130, output: 20, messages: 1 });
    assert.deepEqual(result.week, { tokens: 140, output: 25, messages: 2 });
    assert.deepEqual(result.models, [{ model: 'claude-opus-5-5', tokens: 130 }, { model: 'claude-sonnet-5-5', tokens: 10 }]);
    assert.equal(result.sessions, 1);
    assert.match(localDay(), /^\d{4}-\d{2}-\d{2}$/);

    const stale = new Date(now.getTime() - 20 * 86_400_000);
    await utimes(join(folder, 'proyecto', 'sesion.jsonl'), stale, stale);
    assert.equal((await usage()).sessions, 0, 'los registros antiguos no se vuelven a leer');
    assert.equal((await createClaudeLogs({ folder: join(folder, 'no-existe') })()).week.tokens, 0);

    // Los registros guardan UTC; «hoy» sigue el día local del panel.
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 15);
    await writeFile(join(folder, 'proyecto', 'limite-dia.jsonl'), line('local-midnight', midnight.toISOString(),
      'claude-sonnet-5-5', { input_tokens: 2, output_tokens: 1 }));
    assert.deepEqual((await usage()).today, { tokens: 3, output: 1, messages: 1 });
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});
