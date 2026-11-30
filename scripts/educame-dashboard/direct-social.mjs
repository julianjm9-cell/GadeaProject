import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { OperationError } from './operations.mjs';
import { downloadSocialVideo } from './social-media-download.mjs';

const graphVersion = 'v27.0';
const facebook = 'https://graph.facebook.com/' + graphVersion;
const instagram = 'https://graph.instagram.com/' + graphVersion;
export const socialProviders = {
  instagram: { name: 'Instagram', portal: 'https://developers.facebook.com/apps/',
    scopes: ['instagram_business_basic', 'instagram_business_content_publish'] },
  facebook: { name: 'Facebook', portal: 'https://developers.facebook.com/apps/',
    scopes: ['pages_show_list', 'pages_read_engagement', 'pages_manage_posts', 'publish_video'] },
  tiktok: { name: 'TikTok', portal: 'https://developers.tiktok.com/apps/',
    scopes: ['user.info.basic', 'video.upload'] },
  youtube: { name: 'YouTube', portal: 'https://console.cloud.google.com/apis/credentials',
    scopes: ['https://www.googleapis.com/auth/youtube.upload', 'https://www.googleapis.com/auth/youtube.readonly'] },
};
const callback = provider => 'https://educame.tech/api/social-oauth/' + provider + '/callback';
const fingerprint = client => createHash('sha256').update(client.id + ':' + client.secret).digest('hex');
const expiry = seconds => Date.now() + (Number(seconds) > 0 ? Number(seconds) : 3600) * 1000;
const safeId = value => typeof value === 'string' && /^[a-zA-Z0-9_:.@-]{1,200}$/.test(value);

export function createDirectSocial({ vault, fetchImpl = fetch }) {
  const state = () => vault.get('directSocial') || { clients: {}, accounts: [], pending: {} };
  let writing = Promise.resolve();
  const refreshing = new Map();
  function update(change) {
    const work = writing.then(() => vault.set('directSocial', change(structuredClone(state()))));
    writing = work.catch(() => {});
    return work;
  }
  async function request(url, { method = 'GET', token, form, body, raw, headers = {} } = {}) {
    let response;
    try {
      response = await fetchImpl(url, { method, redirect: 'error', signal: AbortSignal.timeout(raw ? 120000 : 30000),
        headers: { ...(token ? { Authorization: 'Bearer ' + token } : {}),
          ...(form ? { 'Content-Type': 'application/x-www-form-urlencoded' } :
            body ? { 'Content-Type': 'application/json' } : {}), ...headers },
        ...(form ? { body: new URLSearchParams(form) } : body ? { body: JSON.stringify(body) } : raw ? { body: raw } : {}) });
    } catch { throw new OperationError(502, 'La red no confirmó la respuesta. Consulta el recibo antes de repetir el envío.'); }
    if (!response.ok) throw new OperationError(response.status === 401 ? 401 : 502,
      'La red respondió HTTP ' + response.status + '. Revisa los permisos y reconecta el perfil si ha caducado.');
    return response;
  }
  async function json(url, options) {
    const response = await request(url, options);
    const data = await response.json().catch(() => null);
    if (!data || data.error && data.error.code !== 'ok') throw new OperationError(502, 'La red rechazó la operación. Revisa sus permisos y el estado del perfil.');
    return data;
  }
  const channels = () => state().accounts.map(account => ({
    id: account.id, name: account.name, handle: account.name, service: account.provider,
    provider: 'direct', apps: account.apps, assignmentRequired: true, isQueuePaused: false, insights: false,
    canPublish: account.canPublish && !account.reconnect, isDisconnected: Boolean(account.reconnect),
    publicationMode: account.provider === 'tiktok' ? 'inbox' : 'direct',
  }));
  function status() {
    return { providers: Object.entries(socialProviders).map(([id, info]) => ({ id, ...info,
      configured: Boolean(state().clients[id]), clientId: state().clients[id]?.id || '', callback: callback(id) })),
      channels: channels() };
  }
  async function configure(provider, body) {
    if (!Object.hasOwn(socialProviders, provider) || !safeId(body.clientId) ||
        typeof body.clientSecret !== 'string' || body.clientSecret.length > 4000 || /[\r\n]/.test(body.clientSecret)) {
      throw new OperationError(400, 'Introduce el identificador y el secreto de la aplicación de desarrollador.');
    }
    await update(data => {
      const previous = data.clients[provider];
      const secret = body.clientSecret || (previous?.id === body.clientId ? previous.secret : '');
      if (!secret) throw new OperationError(400, 'Falta el secreto de la aplicación.');
      data.clients[provider] = { id: body.clientId, secret };
      return data;
    });
    return { saved: true };
  }
  async function begin(provider, app, origin) {
    const config = socialProviders[provider], client = state().clients[provider];
    if (!config || !client) throw new OperationError(409, 'Configura primero el acceso de desarrollador de esta red.');
    const nonce = randomBytes(32).toString('base64url'), verifier = randomBytes(32).toString('base64url');
    await update(data => {
      data.pending = Object.fromEntries(Object.entries(data.pending).filter(([, item]) => item.expires > Date.now()));
      data.pending[nonce] = { provider, app, origin, verifier, client: fingerprint(client), expires: Date.now() + 600000 };
      return data;
    });
    const params = new URLSearchParams({ client_id: client.id, redirect_uri: callback(provider), response_type: 'code',
      scope: config.scopes.join(provider === 'youtube' ? ' ' : ','), state: nonce });
    let url = 'https://www.instagram.com/oauth/authorize';
    if (provider === 'facebook') url = 'https://www.facebook.com/' + graphVersion + '/dialog/oauth';
    if (provider === 'instagram') params.set('force_authentication', '1');
    if (provider === 'tiktok') {
      url = 'https://www.tiktok.com/v2/auth/authorize/';
      params.delete('client_id'); params.set('client_key', client.id); params.set('disable_auto_auth', '1');
    }
    if (provider === 'youtube') {
      url = 'https://accounts.google.com/o/oauth2/v2/auth';
      params.set('access_type', 'offline'); params.set('prompt', 'consent select_account');
      params.set('code_challenge', createHash('sha256').update(verifier).digest('base64url'));
      params.set('code_challenge_method', 'S256');
    }
    return { url: url + '?' + params };
  }
  async function finish(provider, params, origin) {
    const nonce = params.get('state'), code = params.get('code');
    let pending;
    await update(data => {
      pending = data.pending[nonce];
      if (!pending || pending.provider !== provider || pending.origin !== origin || pending.expires <= Date.now() || pending.used) {
        throw new OperationError(400, 'La autorización ha caducado o ya se ha utilizado. Vuelve a conectar desde LA TERRAZA.');
      }
      if (pending.client !== fingerprint(data.clients[provider])) throw new OperationError(409, 'El acceso de desarrollador cambió. Vuelve a conectar.');
      data.pending[nonce].used = true;
      return data;
    });
    if (params.get('error')) throw new OperationError(400, 'La autorización se canceló. Puedes volver a conectar el perfil.');
    if (typeof code !== 'string' || !code || code.length > 4096) throw new OperationError(400, 'La red no devolvió un código válido.');
    const client = state().clients[provider];
    const credentials = { client_id: client.id, client_secret: client.secret, grant_type: 'authorization_code',
      code, redirect_uri: callback(provider) };
    let token, profiles, scopes;
    if (provider === 'instagram') {
      const short = await json('https://api.instagram.com/oauth/access_token', { method: 'POST', form: credentials });
      token = short.data?.[0] || short;
      scopes = String(token.permissions || '').split(',');
      const long = await json('https://graph.instagram.com/access_token?' + new URLSearchParams({
        grant_type: 'ig_exchange_token', client_secret: client.secret, access_token: token.access_token }));
      token = { ...token, ...long };
      const user = await json(instagram + '/me?fields=user_id,username', { token: token.access_token });
      profiles = [{ remoteId: String(user.user_id || token.user_id), name: user.username,
        canPublish: scopes.includes('instagram_business_content_publish') }];
    } else if (provider === 'facebook') {
      const short = await json(facebook + '/oauth/access_token?' + new URLSearchParams(credentials));
      token = await json(facebook + '/oauth/access_token?' + new URLSearchParams({ grant_type: 'fb_exchange_token',
        client_id: client.id, client_secret: client.secret, fb_exchange_token: short.access_token }));
      profiles = [];
      let next = facebook + '/me/accounts?fields=id,name,access_token,tasks&limit=100';
      for (let page = 0; next && page < 10; page++) {
        const result = await json(next, { token: token.access_token });
        profiles.push(...(result.data || []).map(item => ({ remoteId: String(item.id), name: item.name, access_token: item.access_token,
          canPublish: item.tasks?.some(task => ['CREATE_CONTENT', 'MANAGE', 'PROFILE_PLUS_CREATE_CONTENT'].includes(task)) })));
        const after = result.paging?.next && result.paging?.cursors?.after;
        next = after ? facebook + '/me/accounts?fields=id,name,access_token,tasks&limit=100&after=' + encodeURIComponent(after) : null;
      }
    } else if (provider === 'tiktok') {
      credentials.client_key = client.id; delete credentials.client_id;
      token = await json('https://open.tiktokapis.com/v2/oauth/token/', { method: 'POST', form: credentials });
      const user = await json('https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name', { token: token.access_token });
      profiles = [{ remoteId: token.open_id, name: user.data?.user?.display_name,
        canPublish: String(token.scope || '').split(',').includes('video.upload') }];
    } else {
      token = await json('https://oauth2.googleapis.com/token', { method: 'POST', form: { ...credentials, code_verifier: pending.verifier } });
      const result = await json('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', { token: token.access_token });
      profiles = (result.items || []).map(item => ({ remoteId: item.id, name: item.snippet?.title,
        canPublish: String(token.scope || '').split(' ').includes('https://www.googleapis.com/auth/youtube.upload') }));
    }
    if (!token?.access_token || !profiles.length || profiles.some(item => !safeId(item.remoteId) || !item.name)) {
      throw new OperationError(409, 'La autorización no devolvió perfiles disponibles. Comprueba el tipo de cuenta y los permisos.');
    }
    await update(data => {
      for (const profile of profiles) {
        const previous = data.accounts.find(item => item.provider === provider && item.remoteId === profile.remoteId);
        const assignOnReturn = provider !== 'facebook' || profiles.length === 1;
        const account = { ...token, ...profile, provider, clientId: client.id,
          apps: [...new Set([...(previous?.apps || []), ...(assignOnReturn ? [pending.app] : [])])],
          id: previous?.id || 'direct:' + provider + ':' + randomUUID(), expiresAt: expiry(token.expires_in), reconnect: false };
        data.accounts = [...data.accounts.filter(item => item.id !== account.id), account];
      }
      delete data.pending[nonce];
      return data;
    });
    return { connected: profiles.length };
  }
  async function access(id) {
    const account = state().accounts.find(item => item.id === id);
    if (!account) throw new OperationError(409, 'Este perfil ya está desconectado.');
    if (account.expiresAt > Date.now() + 300000) return account;
    if (refreshing.has(id)) return refreshing.get(id);
    const work = (async () => {
      try {
        const client = state().clients[account.provider];
        if (client?.id !== account.clientId) throw new Error('client');
        let token;
        if (account.provider === 'instagram') {
          token = await json('https://graph.instagram.com/refresh_access_token?' + new URLSearchParams({
            grant_type: 'ig_refresh_token', access_token: account.access_token }));
        } else if (['tiktok', 'youtube'].includes(account.provider) && account.refresh_token) {
          token = await json(account.provider === 'tiktok' ? 'https://open.tiktokapis.com/v2/oauth/token/' : 'https://oauth2.googleapis.com/token',
            { method: 'POST', form: { [account.provider === 'tiktok' ? 'client_key' : 'client_id']: client.id,
              client_secret: client.secret, grant_type: 'refresh_token', refresh_token: account.refresh_token } });
        }
        if (!token?.access_token) throw new Error('expired');
        const refreshed = { ...account, ...token, refresh_token: token.refresh_token || account.refresh_token, expiresAt: expiry(token.expires_in) };
        await update(data => { data.accounts = data.accounts.map(item => item.id === id ? { ...refreshed, apps: item.apps } : item); return data; });
        return refreshed;
      } catch {
        await update(data => { data.accounts = data.accounts.map(item => item.id === id ? { ...item, reconnect: true } : item); return data; });
        throw new OperationError(401, 'Vuelve a autorizar ' + socialProviders[account.provider].name + ' desde Conexiones.');
      }
    })().finally(() => refreshing.delete(id));
    refreshing.set(id, work);
    return work;
  }
  function validate(channel, body) {
    if (body.mode !== 'shareNow') throw new OperationError(400, 'Elige enviar ahora para los perfiles conectados directamente.');
    if (['youtube', 'tiktok'].includes(channel.service) && body.mediaType !== 'video') throw new OperationError(400, 'Este perfil necesita un vídeo.');
    if (channel.service === 'youtube' && !['public', 'private', 'unlisted'].includes(body.privacy)) throw new OperationError(400, 'Elige la visibilidad del vídeo de YouTube.');
  }
  async function publish(id, body, loadVideo = () => downloadSocialVideo(body.mediaUrl)) {
    const account = await access(id), token = account.access_token, caption = body.text || '';
    if (account.provider === 'instagram') {
      const media = await json(instagram + '/' + account.remoteId + '/media', { method: 'POST', token,
        body: body.mediaType === 'video' ? { media_type: 'REELS', video_url: body.mediaUrl, caption, share_to_feed: true } :
          { image_url: body.mediaUrl, caption } });
      if (!media.id) throw new OperationError(502, 'Instagram no devolvió el recibo del contenido.');
      return { id: media.id, container: true, providerStatus: 'processing', status: 'recibida' };
    }
    if (account.provider === 'facebook') {
      const type = body.mediaType;
      const result = await json(facebook + '/' + account.remoteId + (type === 'image' ? '/photos' : type === 'video' ? '/videos' : '/feed'),
        { method: 'POST', token, body: type === 'image' ? { url: body.mediaUrl, caption, published: true } :
          type === 'video' ? { file_url: body.mediaUrl, description: caption, title: body.title || '' } : { message: caption } });
      if (!result.id) throw new OperationError(502, 'Facebook no devolvió el recibo del envío.');
      return { id: result.id, providerStatus: type === 'video' ? 'processing' : 'sent', status: 'recibida' };
    }
    const video = await loadVideo();
    if (account.provider === 'youtube') {
      const session = await request('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
        { method: 'POST', token, headers: { 'X-Upload-Content-Length': String(video.length), 'X-Upload-Content-Type': 'video/mp4' },
          body: { snippet: { title: body.title, description: caption, categoryId: '27' },
            status: { privacyStatus: body.privacy, selfDeclaredMadeForKids: body.kids === 'yes', containsSyntheticMedia: body.ai === true } } });
      const location = session.headers.get('location');
      if (!location || !/^https:\/\/(?:[a-z0-9-]+\.)*googleapis\.com\//i.test(location)) throw new OperationError(502, 'YouTube no devolvió una URL de subida válida.');
      const result = await json(location, { method: 'PUT', token, raw: video, headers: { 'Content-Type': 'video/mp4', 'Content-Length': String(video.length) } });
      if (!result.id) throw new OperationError(502, 'YouTube no devolvió el recibo del vídeo.');
      return { id: result.id, providerStatus: 'processing', status: 'recibida' };
    }
    const chunkCount = Math.ceil(video.length / (64 * 1024 * 1024));
    const chunkSize = Math.floor(video.length / chunkCount);
    const init = await json('https://open.tiktokapis.com/v2/post/publish/inbox/video/init/', { method: 'POST', token,
      body: { source_info: { source: 'FILE_UPLOAD', video_size: video.length, chunk_size: chunkSize, total_chunk_count: chunkCount } } });
    const upload = init.data?.upload_url;
    if (!upload || !/^https:\/\/(?:[a-z0-9-]+\.)*tiktokapis\.com\//i.test(upload) || !init.data.publish_id) {
      throw new OperationError(502, 'TikTok no devolvió un recibo de subida válido.');
    }
    for (let index = 0; index < chunkCount; index++) {
      const start = index * chunkSize, end = index === chunkCount - 1 ? video.length : start + chunkSize;
      const chunk = video.subarray(start, end);
      await request(upload, { method: 'PUT', raw: chunk, headers: { 'Content-Type': 'video/mp4', 'Content-Length': String(chunk.length),
        'Content-Range': 'bytes ' + start + '-' + (end - 1) + '/' + video.length } });
    }
    return { id: init.data.publish_id, providerStatus: 'processing', status: 'recibida',
      message: 'Cuando termine la subida, abre las notificaciones de TikTok para editar y publicar el vídeo.' };
  }
  async function refresh(item, checkpoint) {
    const account = await access(item.channelId), token = account.access_token;
    if (account.provider === 'instagram') {
      if (item.container) {
        const media = await json(instagram + '/' + item.id + '?fields=status_code', { token });
        if (media.status_code === 'PUBLISHED') return { ...item, providerStatus: 'sent' };
        if (['ERROR', 'EXPIRED'].includes(media.status_code)) return { ...item, providerStatus: 'error', status: 'rechazada' };
        if (media.status_code !== 'FINISHED') return item;
        if (item.publishAttempted) return { ...item, message: 'La publicación anterior no quedó confirmada. Comprueba Instagram antes de repetir.' };
        Object.assign(item, { publishAttempted: true });
        await checkpoint(item);
        const published = await json(instagram + '/' + account.remoteId + '/media_publish', { method: 'POST', token, body: { creation_id: item.id } });
        if (!published.id) throw new OperationError(502, 'Instagram no confirmó la publicación.');
        return { ...item, id: published.id, container: false, providerStatus: 'sent' };
      }
    } else if (account.provider === 'youtube') {
      const data = await json('https://www.googleapis.com/youtube/v3/videos?part=status&id=' + encodeURIComponent(item.id), { token });
      const status = data.items?.[0]?.status;
      if (status?.uploadStatus === 'processed') return { ...item, providerStatus: 'sent', message: 'Vídeo disponible · ' + status.privacyStatus };
      if (['failed', 'rejected', 'deleted'].includes(status?.uploadStatus)) return { ...item, providerStatus: 'error' };
    } else if (account.provider === 'tiktok') {
      const result = await json('https://open.tiktokapis.com/v2/post/publish/status/fetch/', { method: 'POST', token, body: { publish_id: item.id } });
      const status = result.data?.status;
      return { ...item, providerStatus: status === 'SEND_TO_USER_INBOX' ? 'draft' : status === 'PUBLISH_COMPLETE' ? 'sent' :
        status === 'FAILED' ? 'error' : 'processing' };
    } else {
      const result = await json(facebook + '/' + item.id + '?fields=status', { token });
      if (result.status?.video_status === 'ready') return { ...item, providerStatus: 'sent' };
    }
    return item;
  }
  async function assign(id, apps, expected) {
    await update(data => {
      const account = data.accounts.find(item => item.id === id);
      if (!account) throw new OperationError(409, 'Actualiza los perfiles antes de cambiar la asignación.');
      if (expected !== undefined && JSON.stringify(account.apps) !== JSON.stringify(expected)) throw new OperationError(409, 'La asignación cambió en otra ventana.');
      account.apps = apps; return data;
    });
    return { saved: true };
  }
  async function disconnect(id) {
    await update(data => { data.accounts = data.accounts.filter(item => item.id !== id); return data; });
    return { disconnected: true };
  }
  return { status, channels, configure, begin, finish, validate, publish, refresh, assign, disconnect,
    downloadVideo: url => downloadSocialVideo(url) };
}
