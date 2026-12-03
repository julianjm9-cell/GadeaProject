const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, rm, readFile } = require('node:fs/promises');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const { randomUUID } = require('node:crypto');

function fixture() {
  const rows = [], posts = [], calls = [];
  let loseResponse = false;
  const fetchImpl = async (value, options = {}) => {
    const url = new URL(value); calls.push({ url, options });
    assert.equal(url.origin, 'https://redes.example.org');
    assert.equal(options.headers.Authorization, 'private-postiz-key');
    if (url.pathname.endsWith('/me')) return Response.json({ organization: { id: 'educame' } });
    if (url.pathname.endsWith('/integrations/connect')) return Response.json({ url: 'https://redes.example.org/integrations/connect/private-link' });
    if (url.pathname.endsWith('/integrations')) return Response.json(rows);
    if (url.pathname.endsWith('/upload-from-url')) return Response.json({ id: 'media', path: 'https://redes.example.org/uploads/media.mp4' });
    if (url.pathname.endsWith('/posts') && options.method === 'POST') {
      const body = JSON.parse(options.body); posts.push(body);
      if (loseResponse) throw new Error('Lost response');
      return Response.json(body.posts.map(post => ({ postId: 'published-' + posts.length, integration: post.integration.id })));
    }
    if (url.pathname.endsWith('/posts')) return Response.json({ posts: [{ id: 'published-1', state: 'PUBLISHED' }] });
    throw new Error('Unexpected request');
  };
  return { rows, posts, calls, fetchImpl, lose: () => { loseResponse = true; } };
}

test('Postiz conserva el destino de OAuth al reiniciar, no cruza apps y detecta asignaciones antiguas', async () => {
  const { createPostiz } = await import('../scripts/educame-dashboard/postiz.mjs');
  let config; const vault = { get: () => config, set: async (_, value) => { config = value; } };
  const mock = fixture();
  let adapter = createPostiz({ vault, fetchImpl: mock.fetchImpl });
  await adapter.connect({ url: 'https://redes.example.org', key: 'private-postiz-key' });
  await adapter.begin('facebook', 'profesor', 'http://127.0.0.1:4317');
  await assert.rejects(adapter.begin('facebook', 'ingles', 'http://127.0.0.1:4317'), /Termina la conexión/);
  const nonce = config.pending.state;
  adapter = createPostiz({ vault, fetchImpl: mock.fetchImpl });
  mock.rows.push({ id: 'page', name: 'Página de ensayo', identifier: 'facebook' });
  await assert.rejects(adapter.finish(nonce, 'http://127.0.0.1:9999'), /caducado/);
  await adapter.finish(nonce, 'http://127.0.0.1:4317');
  assert.deepEqual((await adapter.channels())[0].apps, ['profesor']);
  await assert.rejects(adapter.finish(nonce, 'http://127.0.0.1:4317'), /caducado/);
  await adapter.assign('postiz:page', ['ingles'], ['profesor']);
  await assert.rejects(adapter.assign('postiz:page', ['eso'], ['profesor']), /otra ventana/);
  assert.deepEqual((await adapter.channels())[0].apps, ['ingles']);
  assert.doesNotMatch(JSON.stringify(await adapter.status()), /private-postiz-key|private-link/);
});

test('Postiz programa sin Buffer y un reenvío tras reiniciar no duplica una publicación incierta', async t => {
  const { createConnections } = await import('../scripts/educame-dashboard/connections.mjs');
  const directory = await mkdtemp(join(tmpdir(), 'educame-postiz-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const mock = fixture(); const origin = 'http://127.0.0.1:4317';
  let connections = await createConnections(directory, mock.fetchImpl);
  await connections.handle('/api/conexiones/postiz', 'POST', { url: 'https://redes.example.org', key: 'private-postiz-key' }, origin);
  mock.rows.push({ id: 'video', name: 'YouTube ensayo', identifier: 'youtube' });
  await connections.handle('/api/conexiones/asignaciones', 'POST', { channel: 'postiz:video', apps: ['ingles'], expectedApps: [] });
  const body = { id: randomUUID(), appId: 'ingles', app: 'Inglés', channels: ['postiz:video'], text: 'Ensayo', title: 'Ensayo',
    mode: 'scheduled', scheduledAt: new Date(Date.now() + 3600000).toISOString(), mediaType: 'video', mediaUrl: 'https://example.org/video.mp4', kids: 'no', privacy: 'private' };
  await assert.rejects(connections.handle('/api/publicaciones', 'POST', { ...body, appId: 'profesor' }, origin), /asignados/);
  const receipt = await connections.handle('/api/publicaciones', 'POST', body, origin);
  assert.equal(receipt.results[0].providerStatus, 'queued');
  assert.equal(mock.posts[0].type, 'schedule'); assert.equal(mock.posts[0].posts[0].settings.type, 'private');
  assert.equal(mock.posts[0].posts[0].settings.selfDeclaredMadeForKids, 'no');
  assert.doesNotMatch(await readFile(join(directory, 'connections-vault.json'), 'utf8'), /private-postiz-key/);
  const refreshed = await connections.handle('/api/publicaciones/actualizar', 'POST', { id: body.id }, origin);
  assert.equal(refreshed.results[0].providerStatus, 'sent');
  mock.lose(); const uncertain = { ...body, id: randomUUID(), mode: 'shareNow' };
  const before = await connections.handle('/api/publicaciones', 'POST', uncertain, origin);
  assert.equal(before.results[0].status, 'sin confirmar');
  connections = await createConnections(directory, mock.fetchImpl);
  assert.deepEqual(await connections.handle('/api/publicaciones', 'POST', uncertain, origin), before);
  assert.equal(mock.posts.length, 2);
});
