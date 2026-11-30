const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, readFile, rm } = require('node:fs/promises');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const { randomUUID } = require('node:crypto');

function providerMock() {
  const calls = [];
  let denyPublish = false;
  const respond = data => Response.json(data);
  const fetchImpl = async (value, options = {}) => {
    const url = new URL(value); calls.push({ url: value, options });
    if (url.hostname === 'api.instagram.com') return respond({ data: [{ access_token: 'ig-short-secret', user_id: 'ig-user',
      permissions: 'instagram_business_basic,instagram_business_content_publish' }] });
    if (url.hostname === 'graph.instagram.com') {
      if (url.pathname === '/access_token' || url.pathname === '/refresh_access_token') return respond({ access_token: 'ig-long-secret', expires_in: 5184000 });
      if (url.pathname.endsWith('/me')) return respond({ user_id: 'ig-user', username: 'IG de ensayo' });
      if (url.pathname.endsWith('/media_publish')) {
        if (denyPublish) throw new Error('simulated lost response');
        return respond({ id: 'ig-post' });
      }
      if (url.pathname.endsWith('/media')) return respond({ id: 'container' });
      return respond({ status_code: 'FINISHED' });
    }
    if (url.hostname === 'graph.facebook.com') {
      if (url.pathname.endsWith('/oauth/access_token')) return respond({ access_token: 'fb-secret', expires_in: 5184000 });
      if (url.pathname.endsWith('/me/accounts')) return respond({ data: [{ id: 'fb-page', name: 'Página de ensayo',
        access_token: 'page-secret', tasks: ['CREATE_CONTENT'] }] });
      return respond({ id: 'fb-post', status: { video_status: 'ready' } });
    }
    if (url.hostname === 'oauth2.googleapis.com') return respond({ access_token: 'yt-secret', refresh_token: 'yt-refresh',
      expires_in: 1, scope: 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly' });
    if (url.hostname === 'www.googleapis.com') {
      if (url.pathname.endsWith('/channels')) return respond({ items: [{ id: 'yt-channel', snippet: { title: 'Canal de ensayo' } }] });
      if (url.pathname.startsWith('/upload/') && options.method === 'POST') return new Response('', { headers: { Location: 'https://www.googleapis.com/upload/test-session' } });
      if (options.method === 'PUT') return respond({ id: 'yt-video' });
      return respond({ items: [{ status: { uploadStatus: 'processed', privacyStatus: 'private' } }] });
    }
    if (url.hostname === 'open.tiktokapis.com') {
      if (url.pathname.endsWith('/token/')) return respond({ access_token: 'tt-secret', refresh_token: 'tt-rotated',
        open_id: 'tt-user', expires_in: 3600, scope: 'user.info.basic,video.upload' });
      if (url.pathname.includes('/user/info/')) return respond({ data: { user: { display_name: 'TikTok de ensayo' } }, error: { code: 'ok' } });
      if (url.pathname.includes('/inbox/')) return respond({ data: { publish_id: 'tt-publish', upload_url: 'https://upload.tiktokapis.com/test' }, error: { code: 'ok' } });
      return respond({ data: { status: 'SEND_TO_USER_INBOX' }, error: { code: 'ok' } });
    }
    if (url.hostname === 'upload.tiktokapis.com') return new Response('', { status: 201 });
    throw new Error('Unexpected request ' + value);
  };
  return { calls, fetchImpl, deny: () => { denyPublish = true; } };
}

for (const provider of ['instagram', 'facebook', 'tiktok', 'youtube']) {
  test(provider + ' autoriza por app, conserva secretos y valida la publicación directa', async () => {
    const { createDirectSocial } = await import('../scripts/educame-dashboard/direct-social.mjs');
    let data;
    const vault = { get: () => data, set: async (_key, value) => { data = value; } };
    const mock = providerMock();
    const social = createDirectSocial({ vault, fetchImpl: mock.fetchImpl });
    await social.configure(provider, { clientId: 'client', clientSecret: 'client-secret' });
    const start = await social.begin(provider, 'profesor', 'http://127.0.0.1:4317');
    const nonce = new URL(start.url).searchParams.get('state');
    await assert.rejects(social.finish(provider, new URLSearchParams({ state: nonce, code: 'code' }), 'http://127.0.0.1:6666'), /caducado/);
    await social.finish(provider, new URLSearchParams({ state: nonce, code: 'code' }), 'http://127.0.0.1:4317');
    await assert.rejects(social.finish(provider, new URLSearchParams({ state: nonce, code: 'code' }), 'http://127.0.0.1:4317'), /caducado/);
    const reopened = createDirectSocial({ vault, fetchImpl: mock.fetchImpl });
    const channel = reopened.channels()[0];
    assert.equal(channel.service, provider); assert.equal(channel.canPublish, true);
    assert.deepEqual(channel.apps, ['profesor']);
    assert.doesNotMatch(JSON.stringify(reopened.status()), /secret|refresh_token|access_token/);
    const body = { mode: 'shareNow', mediaType: provider === 'instagram' ? 'image' : 'video',
      mediaUrl: 'https://example.org/video.mp4', text: 'Ensayo', title: 'Ensayo', kids: 'no', privacy: 'private' };
    assert.throws(() => reopened.validate(channel, { ...body, mode: 'addToQueue' }), /enviar ahora/);
    reopened.validate(channel, body);
    if (provider === 'youtube') assert.throws(() => reopened.validate(channel, { ...body, privacy: '' }), /visibilidad/);
    const sent = await reopened.publish(channel.id, body, async () => Buffer.from('fake-video'));
    assert.ok(sent.id);
    const row = { ...sent, channelId: channel.id };
    let checkpoints = 0;
    const refreshed = await reopened.refresh(row, async () => { checkpoints++; });
    assert.equal(refreshed.providerStatus, provider === 'tiktok' ? 'draft' : 'sent');
    if (provider === 'instagram') {
      assert.equal(checkpoints, 1);
      mock.deny();
      const uncertain = { id: 'container', container: true, channelId: channel.id };
      await assert.rejects(reopened.refresh(uncertain, async () => {}), /no confirmó/);
      const before = mock.calls.length;
      assert.match((await reopened.refresh(uncertain, async () => {})).message, /anterior no quedó confirmada/);
      assert.equal(mock.calls.length, before + 1);
    }
    const second = await reopened.begin(provider, 'ingles', 'http://127.0.0.1:4317');
    await reopened.finish(provider, new URLSearchParams({ state: new URL(second.url).searchParams.get('state'), code: 'second' }), 'http://127.0.0.1:4317');
    assert.equal(reopened.channels().length, 1);
    assert.deepEqual(reopened.channels()[0].apps, ['profesor', 'ingles']);
    await reopened.disconnect(channel.id);
    assert.equal(reopened.channels().length, 0);
  });
}

test('una conexión directa publica sin Buffer, cifra el acceso y evita repetir un envío al reiniciar', async t => {
  const { createConnections } = await import('../scripts/educame-dashboard/connections.mjs');
  const directory = await mkdtemp(join(tmpdir(), 'educame-direct-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const mock = providerMock(), origin = 'http://127.0.0.1:4317';
  let connections = await createConnections(directory, mock.fetchImpl);
  await connections.handle('/api/conexiones/directas/instagram/configurar', 'POST', { clientId: 'client', clientSecret: 'client-secret' }, origin);
  const start = await connections.handle('/api/conexiones/directas/instagram/autorizar', 'POST', { app: 'profesor' }, origin);
  await connections.directFinish('instagram', new URLSearchParams({ state: new URL(start.url).searchParams.get('state'), code: 'code' }), origin);
  const channels = (await connections.handle('/api/conexiones/directas', 'GET', {}, origin)).channels;
  assert.doesNotMatch(await readFile(join(directory, 'connections-vault.json'), 'utf8'), /client-secret|ig-long-secret/);
  const body = { id: randomUUID(), appId: 'profesor', app: 'Profesor Particular', channels: [channels[0].id],
    text: 'Ensayo', mode: 'shareNow', mediaType: 'image', mediaUrl: 'https://example.org/photo.jpg' };
  const entry = await connections.handle('/api/publicaciones', 'POST', body, origin);
  assert.equal(entry.results[0].id, 'container');
  connections = await createConnections(directory, mock.fetchImpl);
  const before = mock.calls.length;
  assert.deepEqual(await connections.handle('/api/publicaciones', 'POST', body, origin), entry);
  assert.equal(mock.calls.length, before);
  const published = await connections.handle('/api/publicaciones/actualizar', 'POST', { id: body.id }, origin);
  assert.equal(published.results[0].id, 'ig-post');
  assert.equal(published.results[0].providerStatus, 'sent');
});

test('la descarga de vídeo rechaza destinos locales antes de abrir la conexión', async () => {
  const { downloadSocialVideo } = await import('../scripts/educame-dashboard/social-media-download.mjs');
  await assert.rejects(downloadSocialVideo('https://127.0.0.1/test'), /servidor público/);
  await assert.rejects(downloadSocialVideo('http://example.org/video'), /HTTPS/);
});
