const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, mkdir, rm, readFile, symlink, writeFile } = require('node:fs/promises');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const { randomUUID } = require('node:crypto');

function fixture() {
  const rows = [], posts = [], calls = [], uploads = [];
  let loseResponse = false, failUpload = false;
  const fetchImpl = async (value, options = {}) => {
    const url = new URL(value); calls.push({ url, options });
    assert.equal(url.origin, 'https://redes.example.org');
    assert.equal(options.headers.Authorization, 'private-postiz-key');
    if (url.pathname.endsWith('/me')) return Response.json({ organization: { id: 'educame' } });
    if (url.pathname.endsWith('/integrations/connect')) return Response.json({ url: 'https://redes.example.org/integrations/connect/private-link' });
    if (url.pathname.endsWith('/integrations')) return Response.json(rows);
    if (url.pathname.endsWith('/upload')) {
      if (failUpload) return new Response('', { status: 500 });
      assert.ok(options.body instanceof FormData); assert.equal(options.headers['Content-Type'], undefined);
      const file = options.body.get('file'); uploads.push({ name: file.name, type: file.type, text: await file.text() });
      return Response.json({ id: 'local-' + file.name, path: 'https://redes.example.org/uploads/' + file.name });
    }
    if (url.pathname.endsWith('/upload-from-url')) { const file = JSON.parse(options.body).url.split('/').pop(); return Response.json({ id: 'media-' + file, path: 'https://redes.example.org/uploads/' + file }); }
    if (url.pathname.endsWith('/posts') && options.method === 'POST') {
      const body = JSON.parse(options.body); posts.push(body);
      if (loseResponse) throw new Error('Lost response');
      return Response.json(body.posts.map(post => ({ postId: 'published-' + posts.length, integration: post.integration.id })));
    }
    if (url.pathname.endsWith('/posts')) return Response.json({ posts: [{ id: 'published-1', state: 'PUBLISHED' }] });
    throw new Error('Unexpected request');
  };
  return { rows, posts, calls, uploads, fetchImpl, lose: () => { loseResponse = true; }, failUploads: value => { failUpload = value; } };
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

test('un envío preparado sube sus archivos locales, no se repite sin querer y no sale de las piezas aprobadas', async t => {
  const { createConnections } = await import('../scripts/educame-dashboard/connections.mjs');
  const directory = await mkdtemp(join(tmpdir(), 'educame-postiz-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const piece = join(directory, 'marketing', 'renders', 'profesor', 'profesor-2027-01', 'tres-frases-4x5');
  const packages = join(directory, 'marketing', 'piezas', 'programacion');
  await mkdir(piece, { recursive: true }); await mkdir(packages, { recursive: true });
  for (const name of ['escena-01.png', 'escena-02.png']) await writeFile(join(piece, name), 'contenido ' + name);
  await writeFile(join(piece, 'pieza.json'), JSON.stringify({ estado: 'aprobada' }));
  await writeFile(join(directory, 'secreto.png'), 'no');
  const files = ['escena-01.png', 'escena-02.png'].map(name => 'marketing/renders/profesor/profesor-2027-01/tres-frases-4x5/' + name);
  const send = (id, change) => ({ id: 'profesor-2027-01/' + id, app: 'profesor', pieza: 'tres-frases', relacion: '4:5', red: 'instagram',
    fecha: '2099-01-18T20:30:00+01:00', tipo: 'imagenes', archivos: files, texto: 'Texto aprobado', enlace: 'https://educame.tech/profesor?utm_source=x',
    formatoPanel: 'carousel', ...change });
  await writeFile(join(packages, 'lote.json'), JSON.stringify({ avisos: [], envios: [
    send('a/instagram-feed'), send('b/facebook-feed', { red: 'facebook' }), send('c/instagram-story-1', { formatoPanel: 'story', tipo: 'imagen', archivos: [files[0]] }),
    send('d/instagram-feed', { archivos: [files[0], '../secreto.png'] }), send('e/instagram-feed', { archivos: [files[0], 'secreto.png'] }),
    send('f/linkedin-feed', { red: 'linkedin', aMano: true }), send('g/instagram-feed', { archivos: [files[0], files[1].replace('escena-02', 'escena-09')] }),
  ] }));
  // Una carpeta enlazada dentro de renders tampoco puede sacar archivos de fuera.
  const outside = join(directory, 'fuera');
  await mkdir(outside); await writeFile(join(outside, 'x.png'), 'no'); await writeFile(join(outside, 'pieza.json'), '{"estado":"aprobada"}');
  await symlink(outside, join(directory, 'marketing', 'renders', 'enlace'), 'junction');
  const { createPreparedPosts } = await import('../scripts/educame-dashboard/prepared-posts.mjs');
  const escapes = ['D:\\fuera\\x.png', 'Z:/fuera/x.png', 'D:x.png', '\\\\servidor\\compartido\\x.png', '//servidor/compartido/x.png', '/etc/x.png',
    join(piece, 'escena-01.png'), 'marketing/renders/../../secreto.png', 'marketing/renders/enlace/x.png'];
  const hostile = join(directory, 'hostil');
  await mkdir(join(hostile, 'marketing', 'piezas', 'programacion'), { recursive: true });
  await symlink(join(directory, 'marketing', 'renders'), join(hostile, 'marketing', 'renders'), 'junction');
  await writeFile(join(hostile, 'marketing', 'piezas', 'programacion', 'lote.json'), JSON.stringify({ envios: escapes.map((path, index) => send(`h${index}/instagram-feed`, { formatoPanel: 'image', archivos: [path] })) }));
  const hostilePosts = createPreparedPosts(hostile);
  for (const [index, post] of (await hostilePosts.list()).entries()) {
    assert.match(post.problem, /no es una pieza/, escapes[index]);
    await assert.rejects(hostilePosts.load(post.id), /no es una pieza/, escapes[index]);
  }

  const mock = fixture(), origin = 'http://127.0.0.1:4317';
  const connections = await createConnections(directory, mock.fetchImpl, { root: directory });
  const publish = body => connections.handle('/api/publicaciones', 'POST', { id: randomUUID(), appId: 'profesor', app: 'Profesor', text: 'Texto aprobado',
    mode: 'scheduled', scheduledAt: '2099-01-18T19:30:00.000Z', mediaType: 'carousel', channels: ['postiz:insta'], ...body }, origin);
  const list = async () => new Map((await connections.handle('/api/publicaciones/preparadas', 'GET', {}, origin)).map(post => [post.id.split('/')[1], post]));
  await connections.handle('/api/conexiones/postiz', 'POST', { url: 'https://redes.example.org', key: 'private-postiz-key' }, origin);
  mock.rows.push({ id: 'insta', name: 'Instagram ensayo', identifier: 'instagram-standalone' }, { id: 'page', name: 'Página ensayo', identifier: 'facebook' });
  for (const channel of ['insta', 'page']) await connections.handle('/api/conexiones/asignaciones', 'POST', { channel: 'postiz:' + channel, apps: ['profesor'], expectedApps: [] });

  let posts = await list();
  assert.deepEqual([...posts.keys()], ['a', 'b', 'c', 'd', 'e', 'g']);
  assert.equal(posts.get('a').problem, ''); assert.equal(posts.get('a').text, 'Texto aprobado');
  assert.match(posts.get('b').text, /utm_source=x$/);
  assert.equal(posts.get('c').placement, 'story'); assert.equal(posts.get('c').mediaType, 'image');
  assert.match(posts.get('d').problem, /no es una pieza/); assert.match(posts.get('e').problem, /no es una pieza/);
  assert.match(posts.get('g').problem, /Falta escena-09/);

  const prepared = 'profesor-2027-01/a/instagram-feed';
  await assert.rejects(publish({ prepared: 'profesor-2027-01/d/instagram-feed' }), /no es una pieza/);
  await assert.rejects(publish({ prepared: 'otro' }), /No se encuentra/);
  await assert.rejects(publish({ prepared, channels: ['postiz:page'] }), /otra red/);
  await assert.rejects(publish({ prepared, mediaType: 'image' }), /formato no coincide/);
  assert.equal(mock.uploads.length, 0);

  mock.failUploads(true);
  const failed = await publish({ prepared });
  assert.equal(failed.results[0].status, 'rechazada'); assert.match(failed.results[0].message, /No se ha publicado nada/);
  assert.equal(mock.posts.length, 0); assert.equal((await list()).get('a').sent, false);
  mock.failUploads(false);
  const receipt = await publish({ prepared });
  assert.equal(receipt.results[0].providerStatus, 'queued'); assert.equal(receipt.prepared, prepared);
  assert.deepEqual(mock.uploads, [{ name: 'escena-01.png', type: 'image/png', text: 'contenido escena-01.png' },
    { name: 'escena-02.png', type: 'image/png', text: 'contenido escena-02.png' }]);
  assert.deepEqual(mock.posts[0].posts[0].value[0].image.map(item => item.id), ['local-escena-01.png', 'local-escena-02.png']);
  assert.equal(mock.posts[0].date, '2099-01-18T19:30:00.000Z');
  assert.equal((await list()).get('a').sent, true);
  await assert.rejects(publish({ prepared }), /ya consta/);
  await publish({ prepared, repeat: true });
  assert.equal(mock.posts.length, 2);

  await publish({ prepared: 'profesor-2027-01/c/instagram-story-1', mediaType: 'image', placement: 'story' });
  assert.equal(mock.posts[2].posts[0].settings.post_type, 'story');
  await writeFile(join(piece, 'pieza.json'), JSON.stringify({ estado: 'borrador' }));
  await assert.rejects(publish({ prepared: 'profesor-2027-01/b/facebook-feed', channels: ['postiz:page'] }), /cambiado desde su aprobación/);
});
