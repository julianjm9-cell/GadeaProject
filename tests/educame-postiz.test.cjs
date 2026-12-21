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
    if (url.pathname.endsWith('/upload-from-url')) { const file = JSON.parse(options.body).url.split('/').pop(); return Response.json({ id: 'media-' + file, path: 'https://redes.example.org/uploads/' + file }); }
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

test('Postiz publica carruseles en orden y stories de Instagram, y el resto de caminos los rechaza', async t => {
  const { createConnections } = await import('../scripts/educame-dashboard/connections.mjs');
  const directory = await mkdtemp(join(tmpdir(), 'educame-postiz-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const mock = fixture(); const origin = 'http://127.0.0.1:4317';
  const connections = await createConnections(directory, mock.fetchImpl);
  await connections.handle('/api/conexiones/postiz', 'POST', { url: 'https://redes.example.org', key: 'private-postiz-key' }, origin);
  mock.rows.push({ id: 'insta', name: 'Instagram ensayo', identifier: 'instagram-standalone' },
    { id: 'page', name: 'Página ensayo', identifier: 'facebook' }, { id: 'video', name: 'YouTube ensayo', identifier: 'youtube' });
  for (const channel of ['insta', 'page', 'video']) {
    await connections.handle('/api/conexiones/asignaciones', 'POST', { channel: 'postiz:' + channel, apps: ['profesor'], expectedApps: [] });
  }
  const images = ['https://media.example.org/1.png', 'https://media.example.org/2.png', 'https://media.example.org/3.png'];
  const base = { appId: 'profesor', app: 'Profesor', text: 'Carrusel de ensayo', mode: 'scheduled',
    scheduledAt: new Date(Date.now() + 3600000).toISOString() };
  const carousel = { ...base, id: randomUUID(), channels: ['postiz:insta', 'postiz:page'], mediaType: 'carousel', mediaUrls: images.join('\n') };
  const receipt = await connections.handle('/api/publicaciones', 'POST', carousel, origin);
  assert.deepEqual(receipt.results.map(result => result.providerStatus), ['queued', 'queued']);
  for (const post of mock.posts) {
    assert.deepEqual(post.posts[0].value[0].image.map(item => item.path.split('/').pop()), ['1.png', '2.png', '3.png']);
  }
  const instagram = mock.posts.find(post => post.posts[0].integration.id === 'insta');
  assert.equal(instagram.posts[0].settings.post_type, 'post');
  const story = { ...base, id: randomUUID(), channels: ['postiz:insta'], mediaType: 'image', mediaUrl: images[0], placement: 'story' };
  await connections.handle('/api/publicaciones', 'POST', story, origin);
  assert.equal(mock.posts.at(-1).posts[0].settings.post_type, 'story');
  assert.equal(mock.posts.at(-1).posts[0].value[0].image.length, 1);
  const sent = mock.posts.length;
  const refuse = (body, pattern) => assert.rejects(connections.handle('/api/publicaciones', 'POST', { ...base, id: randomUUID(), ...body }, origin), pattern);
  await refuse({ channels: ['postiz:insta'], mediaType: 'carousel', mediaUrls: [images[0]] }, /de 2 a 10/);
  await refuse({ channels: ['postiz:insta'], mediaType: 'carousel', mediaUrls: [images[0], images[0]] }, /repite/);
  await refuse({ channels: ['postiz:insta'], mediaType: 'carousel', mediaUrls: Array.from({ length: 11 }, (_, i) => `https://media.example.org/${i}.png`) }, /de 2 a 10/);
  await refuse({ channels: ['postiz:insta'], mediaType: 'carousel', mediaUrls: [images[0], 'http://127.0.0.1/2.png'] }, /HTTPS pública/);
  await refuse({ channels: ['postiz:video'], mediaType: 'carousel', mediaUrls: images, title: 'Ensayo', kids: 'no', privacy: 'private' }, /no admite carruseles/);
  await refuse({ channels: ['postiz:page'], mediaType: 'image', mediaUrl: images[0], placement: 'story' }, /solo se publican en Instagram/);
  await refuse({ channels: ['postiz:insta'], mediaType: 'carousel', mediaUrls: images, placement: 'story' }, /imagen o un vídeo/);
  await refuse({ channels: ['postiz:insta'], mediaType: 'image', mediaUrl: images[0], placement: 'portada' }, /dónde publicar/);
  assert.equal(mock.posts.length, sent);
});
