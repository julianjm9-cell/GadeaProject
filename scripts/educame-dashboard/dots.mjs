import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { writeFile, readFile, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { OperationError } from './operations.mjs';
import { agentDirectory } from './agent-profiles.mjs';
import { taskLineage, taskReceipt } from './task-lineage.mjs';

const connectionKey = 'dots-connection-v1';
const receiptKey = 'dots-receipts-v1';
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const hash = value => createHash('sha256').update(value).digest('hex');
const clock = () => new Date().toISOString();
const allowed = new Set(['estado', 'cola', 'encargo', 'encargar']);
const isWork = row => row.taskIds?.length || row.mode === 'change' || (row.mode === 'auto' && row.plan?.action !== 'answer');
const rowView = (row, board, app) => ({
  id: row.id, app: app || row.scope?.split('/')[0] || 'ecosistema', state: row.answeredBy && row.state === 'question' ? 'answered' : row.state,
  ...(row.answeredBy ? { answeredBy: row.answeredBy } : {}),
  ...(row.resolutionTaskIds ? { resolutionTaskIds: row.resolutionTaskIds } : {}),
  request: row.text,
  createdAt: row.at, provider: row.provider, model: row.model,
  taskIds: row.taskIds || (row.taskId ? [row.taskId] : []),
  tasks: row.publicationReceipts?.length ? row.publicationReceipts.map(receipt => ({ id: receipt.taskId,
    app: app || row.scope?.split('/')[0] || 'ecosistema', state: receipt.undoneRevision ? 'deshecho' : 'completado' })) :
    (row.progress || []).map(task => ({ id: task.id, app: task.app, state: task.status })),
  results: (row.proposals || []).map(proposal => ({ taskId: proposal.taskId, summary: proposal.summary })),
  // Only an integrated receipt proves publication; a model's prose does not.
  published: row.publicationReceipts || (row.taskIds || (row.taskId ? [row.taskId] : [])).map(id => {
    const push = board.pushes?.['implementacion/' + id];
    return push?.integratedRevision ? { taskId: id, revision: push.integratedRevision, ...(push.undoneRevision ? { undoneRevision: push.undoneRevision } : {}) } : null;
  }).filter(Boolean),
  ...(row.state === 'question' && !row.answeredBy ? { question: row.reply } : {}),
  ...(row.state === 'error' ? { error: row.reply } : {}),
  ...(row.state === 'answer' ? { reply: row.reply } : {}),
});

// Dedicated local capability. The dashboard's Host/Origin checks still apply.
// No deployment, social publishing, user records, raw logs or general proxy.
export function createDots({ directory, store, chat, providers, appCatalog, deploymentStatus, fetchImpl = fetch }) {
  const pending = new Map();
  let configuring = false;
  const configPath = join(directory, 'dots-client.json');
  const settings = () => store.operation(connectionKey) || {};
  const receipts = () => store.operation(receiptKey) || {};
  const rows = () => store.operation('terrace-chat-v1') || [];

  function connection() {
    const saved = settings();
    return { enabled: !!saved.digest, transport: 'connected-computer', tools: [...allowed],
      enabledAt: saved.enabledAt || null, lastContactAt: saved.lastContactAt || null,
      authorization: 'Autoriza este ordenador desde el perfil de Dots en ChatGPT. El panel no puede comprobar ese permiso.' };
  }
  async function configure(enabled, origin) {
    if (typeof enabled !== 'boolean') throw new OperationError(400, 'Indica si quieres activar o revocar el enlace.');
    if (configuring) throw new OperationError(409, 'El enlace se está actualizando.');
    configuring = true;
    try {
      if (!enabled) {
        store.writeOperation(connectionKey, { disabledAt: clock() });
        await rm(configPath, { force: true });
      } else {
        // Reopening the connection does not rotate a valid credential mid-request.
        const previous = await readFile(configPath, 'utf8').then(JSON.parse).catch(error => {
          if (error.code !== 'ENOENT') throw error;
        });
        if (!settings().digest || !previous?.token || hash(previous.token) !== settings().digest) {
          const token = randomBytes(32).toString('base64url');
          const temporary = configPath + '.tmp';
          await writeFile(temporary, JSON.stringify({ origin, token }), { mode: 0o600 });
          await rename(temporary, configPath);
          store.writeOperation(connectionKey, { digest: hash(token), enabledAt: clock() });
        } else if (previous.origin !== origin) {
          await writeFile(configPath + '.tmp', JSON.stringify({ ...previous, origin }), { mode: 0o600 });
          await rename(configPath + '.tmp', configPath);
        }
      }
      return connection();
    } finally { configuring = false; }
  }
  function authorize(header) {
    const saved = settings();
    if (!saved.digest || typeof header !== 'string' || !/^Bearer [A-Za-z0-9_-]{43}$/.test(header) ||
        !timingSafeEqual(Buffer.from(hash(header.slice(7))), Buffer.from(saved.digest))) {
      throw new OperationError(401, 'Activa la conexión con Dots en LA TERRAZA y usa su cliente local.');
    }
    store.writeOperation(connectionKey, { ...saved, lastContactAt: clock() });
  }
  async function queue() {
    await chat.read(); // Reconcile persisted results using the same queue as the UI.
    const owned = receipts(), board = store.board();
    const batches = store.batches(), lineage = taskLineage(batches);
    return { checkedAt: clock(), source: 'LA TERRAZA · cola persistente',
      items: rows().filter(row => owned[row.id] || isWork(row)).map(row => rowView(row, board, owned[row.id]?.app)),
      // Older/direct agent jobs can exist without a chat message. Report their
      // existing task IDs, never synthesize another request from them.
      batches: batches.filter(batch => batch.state !== 'finished' || batch.mode === 'implementacion' && (batch.tasks || []).some(task =>
        !lineage.children.has(task.id) && !taskReceipt(task.id, lineage, board) && ['borrador', 'fallido', 'interrumpido', 'bloqueado'].includes(batch.jobs?.[task.id]?.status)))
        .map(batch => ({ id: batch.id, state: batch.state,
        tasks: (batch.tasks || []).map(task => ({ id: task.id, app: task.app, agent: task.agente,
          state: batch.jobs?.[task.id]?.status || 'pendiente' })) })),
      drafts: (board.tasks || []).map(task => ({ id: task.id, app: task.app, request: task.encargo, agent: task.agente })),
    };
  }
  async function snapshot() {
    const [release, engines, availability] = await Promise.allSettled([
      deploymentStatus(true), providers.list(),
      fetchImpl('https://educame.tech/api/public/app-availability', {
        signal: AbortSignal.timeout(8000), cache: 'no-store', redirect: 'error',
      }).then(async response => {
        if (!response.ok) throw Error('unavailable');
        const data = await response.json();
        if (!data.apps || typeof data.apps !== 'object' || Array.isArray(data.apps)) throw Error('invalid');
        return data.apps;
      }),
    ]);
    return { checkedAt: clock(), connection: connection(),
      release: release.status === 'fulfilled' ? release.value : { state: 'unknown', message: 'No se pudo verificar el despliegue.' },
      apps: appCatalog.read().apps.map(app => {
        const live = availability.status === 'fulfilled' && availability.value[app.product];
        const known = typeof live?.paused === 'boolean' && typeof live?.private === 'boolean';
        return { id: app.id, name: app.name, path: app.path, personal: !!app.personal,
          state: known ? live.paused ? 'paused' : live.private ? 'private' : 'public' : 'unknown',
          source: known ? 'https://educame.tech/api/public/app-availability' : 'not-publicly-verified' };
      }),
      providers: engines.status === 'fulfilled' ? engines.value.map(engine => ({ id: engine.id, label: engine.label, ready: !!engine.ready })) : [],
      agents: Object.entries(agentDirectory(store.board().agentEdits || {})).map(([id, agent]) => ({ id, name: agent.name, description: agent.description })),
      queue: await queue(),
      limits: 'La disponibilidad no comprueba una partida completa. No se exportan usuarios, credenciales ni conversaciones generales. El ordenador y LA TERRAZA deben permanecer encendidos.',
    };
  }
  async function submit(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input) ||
        Object.keys(input).some(key => !['id', 'app', 'text', 'provider', 'replyTo'].includes(key)) ||
        !uuid.test(input.id || '') || typeof input.text !== 'string' || !input.text.trim() || input.text.length > 4000 ||
        !['automatic', 'codex', 'claude-local'].includes(input.provider || 'automatic') ||
        !['control', 'ecosistema', ...appCatalog.read().apps.map(app => app.id)].includes(input.app) ||
        (input.replyTo !== undefined && !uuid.test(input.replyTo))) {
      throw new OperationError(400, 'Usa id UUID, app, text (hasta 4.000 caracteres), provider opcional y replyTo opcional.');
    }
    const payload = { id: input.id, app: input.app, text: input.text.trim(), provider: input.provider || 'automatic', ...(input.replyTo ? { replyTo: input.replyTo } : {}) };
    const fingerprint = hash(JSON.stringify(payload));
    store.transaction(() => {
      const saved = receipts();
      if (saved[input.id] && saved[input.id].fingerprint !== fingerprint) throw new OperationError(409, 'Este ID ya corresponde a otro encargo.');
      if (!saved[input.id] && rows().some(row => row.id === input.id)) throw new OperationError(409, 'Este ID ya pertenece al chat local.');
      store.writeOperation(receiptKey, { ...saved, [input.id]: saved[input.id] || { fingerprint, app: input.app, createdAt: clock() } });
    });
    if (pending.has(input.id)) return pending.get(input.id);
    const work = (async () => {
      if (!rows().some(row => row.id === input.id)) {
        let model = 'automatic';
        if (payload.provider !== 'automatic') {
          const catalog = await providers.get(payload.provider).models();
          model = catalog.find(item => item.recommended)?.id || catalog[0]?.id;
        }
        await chat.send({ id: input.id, text: payload.app === 'control' ? 'En LA TERRAZA: ' + payload.text : payload.text,
          mode: 'auto', provider: payload.provider, model,
          scope: ['control', 'ecosistema'].includes(input.app) ? '' : input.app + '/app',
          ...(input.replyTo ? { replyTo: input.replyTo } : {}) });
      }
      await chat.read();
      const row = rows().find(row => row.id === input.id);
      return { accepted: !!row, receipt: input.id, item: row && rowView(row, store.board(), input.app) };
    })();
    pending.set(input.id, work);
    try { return await work; } finally { pending.delete(input.id); }
  }
  return { connection, configure, authorize,
    async call(payload) {
      if (!payload || typeof payload !== 'object' || Array.isArray(payload) || Object.keys(payload).some(key => !['tool', 'input'].includes(key))) {
        throw new OperationError(400, 'Indica tool e input para usar el enlace local.');
      }
      const { tool, input } = payload;
      if (!allowed.has(tool)) throw new OperationError(400, 'Herramienta no disponible en la conexión de Dots.');
      if (tool === 'estado') return snapshot();
      if (tool === 'cola') return queue();
      if (tool === 'encargar') return submit(input);
      if (!uuid.test(input?.id || '')) throw new OperationError(400, 'Indica el ID del encargo.');
      const row = rows().find(row => row.id === input.id);
      if (!row || (!receipts()[row.id] && !isWork(row))) throw new OperationError(404, 'Encargo no encontrado. Conserva el ID original.');
      await chat.read();
      return rowView(rows().find(row => row.id === input.id), store.board(), receipts()[row.id]?.app);
    },
  };
}
