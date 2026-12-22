import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';

const managedUrl = 'https://srv1966580.hstgr.cloud';
const providers = { instagram: 'instagram-standalone', facebook: 'facebook', tiktok: 'tiktok', youtube: 'youtube' };
function failure(status, message) { return Object.assign(new Error(message), { status }); }

export function postizRemote(body) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.platform === 'win32' ? 'ssh.exe' : 'ssh', ['-T', '-o', 'BatchMode=yes',
      '-o', 'StrictHostKeyChecking=yes', '-o', 'ConnectTimeout=8', '-o', 'ForwardAgent=no',
      '-o', 'ClearAllForwardings=yes', 'educame-terraza', 'python3', '/opt/postiz/control.py'],
    { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    let output = '';
    const timer = setTimeout(() => child.kill(), 45000);
    child.stdout.on('data', data => { output = (output + data).slice(-20000); });
    child.stderr.on('data', () => {});
    child.stdin.on('error', () => {});
    child.stdin.end(JSON.stringify(body));
    child.on('error', () => {});
    child.on('close', code => {
      clearTimeout(timer);
      if (code !== 0) return reject(failure(502, 'Postiz no confirmó el acceso por SSH. Comprueba su estado en Operación.'));
      try { resolve(JSON.parse(output)); } catch { reject(failure(502, 'Postiz no confirmó su configuración.')); }
    });
  });
}

export function createPostiz({ vault, fetchImpl = fetch, remote = postizRemote }) {
  let write = Promise.resolve();
  const config = () => vault.get('postiz') || {};
  const update = change => {
    const next = write.then(async () => { const value = await change(structuredClone(config())); await vault.set('postiz', value); return value; });
    write = next.catch(() => {}); return next;
  };
  async function request(path, body, connection = config()) {
    if (!connection.key) throw failure(409, 'Conecta Postiz desde Redes sociales.');
    let response;
    try { response = await fetchImpl(connection.url + '/api/public/v1/' + path, {
      method: body === undefined ? 'GET' : 'POST', redirect: 'error', signal: AbortSignal.timeout(60000),
      headers: { Authorization: connection.key, ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }) },
      ...(body === undefined ? {} : { body: body instanceof FormData ? body : JSON.stringify(body) }),
    }); } catch { throw failure(502, 'Postiz no confirmó la respuesta. Consulta el historial antes de repetir un envío.'); }
    if (!response.ok) throw failure(response.status === 401 ? 401 : 502,
      response.status === 401 ? 'Postiz rechazó la clave de acceso.' : `Postiz devolvió un error (${response.status}). Revisa sus permisos y configuración.`);
    return response.json();
  }
  async function channels() {
    if (!config().key) return [];
    const rows = await request('integrations');
    if (!Array.isArray(rows)) throw failure(502, 'Postiz no devolvió sus perfiles.');
    return rows.filter(row => row?.id && Object.values(providers).includes(row.identifier)).map(row => ({
      id: 'postiz:' + row.id, remoteId: row.id, provider: 'postiz', identifier: row.identifier,
      service: Object.entries(providers).find(([, id]) => id === row.identifier)[0],
      name: String(row.name || row.profile || row.identifier).slice(0, 200),
      apps: config().assignments?.[row.id] || [], assignmentRequired: true,
      canPublish: row.disabled !== true, isDisconnected: row.disabled === true, insights: true,
    }));
  }
  async function status() {
    const value = config();
    let rows = [], problem = '';
    try { rows = await channels(); } catch (error) { problem = error.message; }
    return { connected: Boolean(value.key), url: value.url || managedUrl,
      reachable: Boolean(value.key) && !problem, problem, authorizing: Boolean(value.pending?.expires > Date.now()),
      providers: Object.keys(providers).map(id => ({ id, configured: value.url && value.url !== managedUrl ? true : Boolean(value.clients?.[id]),
        clientId: value.clients?.[id]?.clientId || '', callback: (value.url || managedUrl) + '/integrations/social/' + providers[id] })),
      channels: rows };
  }
  async function connect(body) {
    let connection;
    if (body.managed === true) connection = await remote({ action: 'bootstrap' });
    else {
      const url = URL.parse(body.url || '');
      if (!url || url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/' ||
          typeof body.key !== 'string' || !body.key.trim() || body.key.length > 4000) throw failure(400, 'Introduce la URL HTTPS y la clave de tu Postiz.');
      connection = { url: url.origin, key: body.key.trim() };
    }
    await request('integrations', undefined, connection);
    const identity = await request('me', undefined, connection);
    if (!identity.organization?.id) throw failure(502, 'Postiz no confirmó la organización de este acceso.');
    connection.organizationId = identity.organization.id;
    await update(value => ({ ...value, ...connection, pending: null,
      assignments: value.url === connection.url && value.organizationId === connection.organizationId ? value.assignments : {} }));
    return status();
  }
  async function configure(provider, body) {
    if (!providers[provider] || config().url !== managedUrl) throw failure(400, 'Esta configuración corresponde al Postiz de Hostinger.');
    const clientId = typeof body.clientId === 'string' && body.clientId.trim();
    const previous = config().clients?.[provider];
    const clientSecret = typeof body.clientSecret === 'string' && body.clientSecret.trim() || (previous?.clientId === clientId && previous.clientSecret);
    if (!clientId || !clientSecret || clientId.length > 200 || clientSecret.length > 4000 || /[\r\n\0]/.test(clientId + clientSecret)) throw failure(400, 'Introduce el identificador y secreto de desarrollador.');
    await remote({ action: 'configure', provider, clientId, clientSecret });
    await update(value => ({ ...value, pending: null, clients: { ...value.clients, [provider]: { clientId, clientSecret } } }));
    return { saved: true };
  }
  async function begin(provider, app, origin) {
    if (!providers[provider] || !/^[a-z][a-z0-9-]{0,63}$/.test(app || '')) throw failure(400, 'Elige una app y una red.');
    const before = (await channels()).map(row => row.remoteId);
    const state = randomBytes(32).toString('base64url');
    await update(value => {
      if (value.pending?.expires > Date.now()) throw failure(409, 'Termina la conexión abierta o cancélala antes de conectar otro perfil.');
      return { ...value, pending: { state, app, origin, provider, before, expires: Date.now() + 3600000 } };
    });
    try {
      const result = await request('integrations/connect', { integration: providers[provider],
        redirectUrl: origin + '/api/conexiones/postiz/volver?state=' + state });
      if (!result.url?.startsWith(config().url + '/integrations/connect/')) throw failure(502, 'Postiz no devolvió un enlace de autorización válido.');
      return result;
    } catch (error) { await update(value => ({ ...value, pending: null })); throw error; }
  }
  async function finish(state, origin) {
    const pending = config().pending;
    if (!pending || pending.state !== state || pending.origin !== origin || pending.expires < Date.now()) throw failure(400, 'La conexión ha caducado. Vuelve a conectar el perfil.');
    const added = (await channels()).filter(row => row.service === pending.provider && !pending.before.includes(row.remoteId));
    await update(value => {
      if (value.pending?.state !== state) throw failure(409, 'Esta conexión ya se ha atendido.');
      if (added.length === 1) value.assignments = { ...value.assignments, [added[0].remoteId]: [pending.app] };
      return { ...value, pending: null };
    });
    return { connected: true, assigned: added.length === 1 };
  }
  async function assign(id, apps, expected) {
    const row = (await channels()).find(item => item.id === id);
    if (!row) throw failure(409, 'El perfil ya no está disponible en Postiz.');
    await update(value => {
      const assignments = value.assignments || {};
      if (expected !== undefined && JSON.stringify(assignments[row.remoteId] || []) !== JSON.stringify(expected)) throw failure(409, 'La asignación cambió en otra ventana. Actualiza los perfiles.');
      return { ...value, assignments: { ...assignments, [row.remoteId]: [...new Set(apps)] } };
    }); return { saved: true };
  }
  function validate(channel, body) {
    if (body.mode === 'addToQueue') throw failure(400, 'Elige Ahora o Programar para Postiz.');
    if (body.mode === 'scheduled' && (!Number.isFinite(Date.parse(body.scheduledAt)) || Date.parse(body.scheduledAt) <= Date.now() + 60000)) throw failure(400, 'Elige una fecha futura para programar.');
    if (channel.service === 'youtube' && !['private', 'unlisted', 'public'].includes(body.privacy)) throw failure(400, 'Elige la visibilidad de YouTube.');
    if (channel.service === 'tiktok' && body.mediaType !== 'video') throw failure(400, 'El envío a la bandeja de TikTok requiere un vídeo.');
    if (body.mediaType === 'carousel' && !['instagram', 'facebook'].includes(channel.service)) throw failure(400, 'Postiz publica carruseles en Instagram y Facebook.');
    if (body.placement === 'story' && channel.service !== 'instagram') throw failure(400, 'Postiz publica stories en Instagram.');
  }
  async function publish(channel, body) {
    validate(channel, body);
    const image = [];
    const sources = body.files || (body.mediaType === 'none' ? [] : body.mediaType === 'carousel' ? body.mediaUrls : [body.mediaUrl]);
    // Postiz recibe las imágenes en el orden del carrusel; se suben una a una para conservarlo.
    for (const source of sources) {
      let media;
      try {
        if (typeof source === 'string') media = await request('upload-from-url', { url: source });
        else {
          const form = new FormData();
          form.append('file', new Blob([source.data], { type: source.type }), source.name);
          media = await request('upload', form);
        }
        if (!media?.id || !media.path) throw failure(502, 'Postiz no confirmó la subida del archivo.');
      } catch (error) {
        // La publicación se crea después de subir los archivos: si falla aquí, no existe y se puede repetir.
        throw Object.assign(failure(error.status || 502, 'No se ha publicado nada: el archivo no llegó a Postiz. ' +
          (error.status === 401 ? 'Postiz rechazó la clave de acceso.' : 'Comprueba la conexión y vuelve a intentarlo.')), { notSent: true });
      }
      image.push({ id: media.id, path: media.path });
    }
    const settings = { __type: channel.identifier };
    if (channel.service === 'instagram') settings.post_type = body.placement === 'story' ? 'story' : 'post';
    if (channel.service === 'youtube') Object.assign(settings, { title: body.title, type: body.privacy,
      selfDeclaredMadeForKids: body.kids, tags: [] });
    if (channel.service === 'tiktok') Object.assign(settings, { title: body.title || '', privacy_level: 'SELF_ONLY', duet: false,
      stitch: false, comment: false, autoAddMusic: 'no', brand_content_toggle: false, brand_organic_toggle: false,
      video_made_with_ai: body.ai === true, content_posting_method: 'UPLOAD' });
    const results = await request('posts', { type: body.mode === 'scheduled' ? 'schedule' : 'now',
      date: body.mode === 'scheduled' ? new Date(body.scheduledAt).toISOString() : new Date().toISOString(), shortLink: false, tags: [],
      posts: [{ integration: { id: channel.remoteId }, value: [{ content: body.text || '', image }], settings }] });
    const result = Array.isArray(results) && results.find(row => row.integration === channel.remoteId);
    if (!result?.postId) throw failure(502, 'Postiz no confirmó el identificador del envío. Revisa su calendario antes de repetir.');
    return { id: result.postId, status: 'recibida', providerStatus: body.mode === 'scheduled' ? 'queued' : 'processing',
      inbox: channel.service === 'tiktok' };
  }
  async function refresh(item, date) {
    const from = new Date(Date.parse(date) - 86400000).toISOString();
    const to = new Date(Math.max(Date.now(), Date.parse(item.scheduledAt || date)) + 86400000).toISOString();
    const response = await request('posts?' + new URLSearchParams({ startDate: from, endDate: to }));
    const row = response.posts?.find(row => row.id === item.id);
    if (!row) return { message: 'No se encontró el envío en este intervalo. Consulta el calendario de Postiz.' };
    const providerStatus = ({ PUBLISHED: item.inbox ? 'draft' : 'sent', ERROR: 'error', QUEUE: 'queued', DRAFT: 'draft' })[row.state] || 'processing';
    return { providerStatus, ...(item.inbox && providerStatus === 'draft' ? { message: 'Termina la publicación desde las notificaciones de TikTok.' } : {}) };
  }
  return { status, connect, configure, begin, finish, channels, assign, validate, publish, refresh,
    cancel: () => update(value => ({ ...value, pending: null })).then(() => ({ cancelled: true })),
    stats: async (id, days) => {
      if (!(await channels()).some(row => row.id === id)) throw failure(400, 'Elige un perfil conectado a Postiz.');
      return { provider: 'postiz', series: await request('analytics/' + encodeURIComponent(id.replace(/^postiz:/, '')) + '?date=' + days) };
    } };
}
