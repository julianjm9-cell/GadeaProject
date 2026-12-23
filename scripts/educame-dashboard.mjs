import { randomUUID } from 'node:crypto';
import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { concurrency, defaultModel, maxTasks, outputDir, requestDraft, validateTasks } from './educame-agents.mjs';
import { ConnectionError, createConnections, googleCallback } from './educame-dashboard/connections.mjs';
import { createCodex } from './educame-dashboard/codex.mjs';
import { ChangesError, createChanges } from './educame-dashboard/changes.mjs';
import { createDeploymentStatus } from './educame-dashboard/deployment-status.mjs';
import { createPreviews } from './educame-dashboard/preview.mjs';
import { cleanRule, memoryTopics, projectProfiles } from './educame-dashboard/project-context.mjs';
import { openPanelStore } from './educame-dashboard/store.mjs';
import { createRunner, publicBatch, RunnerError } from './educame-dashboard/runner.mjs';
import { combinedUsage, executionUsage } from './educame-dashboard/execution-usage.mjs';
import { taskLineage } from './educame-dashboard/task-lineage.mjs';
import { canRevalidate, createImplementation, ImplementationError } from './educame-dashboard/implementation.mjs';
import { createChat } from './educame-dashboard/chat.mjs';
import { createDots } from './educame-dashboard/dots.mjs';
import { createChatImages, imageIds } from './educame-dashboard/chat-images.mjs';
import { createPublication } from './educame-dashboard/publication.mjs';
import { createAutomaticPublication } from './educame-dashboard/automatic-publication.mjs';
import { createAppCatalog } from './educame-dashboard/app-catalog.mjs';
import { createContentCatalog } from './educame-dashboard/content-catalog.mjs';
import { createPrivateMaterials } from './educame-dashboard/private-materials.mjs';
import { createKnowledge } from './educame-dashboard/knowledge.mjs';
import { createSoftware, SoftwareError } from './educame-dashboard/software.mjs';
import { createPending, PendingError, pendingGuide, blocks as pendingBlocks, kinds as pendingKinds, owners as pendingOwners, priorities as pendingPriorities } from './educame-dashboard/pending.mjs';
import { createProviders } from './educame-dashboard/api-agent.mjs';
import { createClaudeLogs } from './educame-dashboard/claude-logs.mjs';
import { createVideoEditor, openaiTranscriber } from './educame-dashboard/video-editor.mjs';
import { AbuelaError, createAbuela } from './educame-dashboard/abuela.mjs';
import { createAutopilot } from './educame-dashboard/autopilot.mjs';
import { researchRole } from './educame-dashboard/research.mjs';
import { OperationError } from './educame-dashboard/operations.mjs';
import { githubOperations } from './educame-dashboard/github-operations.mjs';
import { hostingerOperations } from './educame-dashboard/hostinger-operations.mjs';
import { adminOperations } from './educame-dashboard/admin-operations.mjs';
import { managementAsset } from './educame-dashboard/admin-workspace.mjs';
import { agentDirectory, agentEditor, defaultAgents, updateAgent } from './educame-dashboard/agent-profiles.mjs';
import { readSkillCatalog } from './educame-dashboard/skill-catalog.mjs';

const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/tokens.css', ['tokens.css', 'text/css']],
  ['/panel.css', ['panel.css', 'text/css']],
  ['/panel.js', ['panel.js', 'text/javascript']],
  ['/deployment-status.js', ['deployment-status.js', 'text/javascript']],
  ['/workspace.js', ['workspace.js', 'text/javascript']],
  ['/work-progress.js', ['work-progress.js', 'text/javascript']],
  ['/publication.js', ['publication.js', 'text/javascript']],
  ['/workspace.css', ['workspace.css', 'text/css']],
  ['/changes.js', ['changes.js', 'text/javascript']],
  ['/operations.js', ['operations.js', 'text/javascript']],
  ['/admin-panel.js', ['admin-panel.js', 'text/javascript']],
  ['/management.js', ['management.js', 'text/javascript']],
  ['/management-bridge.js', ['management-bridge.js', 'text/javascript']],
  ['/management-recovery.js', ['management-recovery.js', 'text/javascript']],
  ['/management.css', ['management.css', 'text/css']],
  ['/management-embedded.css', ['management-embedded.css', 'text/css']],
  ['/operations.css', ['operations.css', 'text/css']],
  ['/terrace.css', ['terrace.css', 'text/css']],
  ['/terrace-hero.webp', ['terrace-hero.webp', 'image/webp']],
  ['/chat.js', ['chat.js', 'text/javascript']],
  ['/dots.js', ['dots.js', 'text/javascript']],
  ['/video-editor.js', ['video-editor.js', 'text/javascript']],
  ['/chat-attachments.js', ['chat-attachments.js', 'text/javascript']],
  ['/queue-view.js', ['queue-view.js', 'text/javascript']],
  ['/home.js', ['home.js', 'text/javascript']],
  ['/execution-usage.mjs', ['execution-usage.mjs', 'text/javascript']],
  ['/task-lineage.mjs', ['task-lineage.mjs', 'text/javascript']],
  ['/app-catalog.js', ['app-catalog.js', 'text/javascript']],
  ['/content-editor.js', ['content-editor.js', 'text/javascript']],
  ['/content-editor.css', ['content-editor.css', 'text/css']],
  ['/agent-editor.js', ['agent-editor.js', 'text/javascript']],
  ['/factory-team.js', ['factory-team.js', 'text/javascript']],
  ['/icons.js', ['icons.js', 'text/javascript']],
  ['/icons.svg', ['icons.svg', 'image/svg+xml']],
  ['/theory.js', ['theory.js', 'text/javascript']],
  ['/theory-library.js', ['theory-library.js', 'text/javascript']],
  ['/theory-development.js', ['theory-development.js', 'text/javascript']],
  ['/theory-depth.js', ['theory-depth.js', 'text/javascript']],
  ['/theory-map-data.js', ['theory-map-data.js', 'text/javascript']],
  ['/theory-map.js', ['theory-map.js', 'text/javascript']],
  ['/theory-architecture.js', ['theory-architecture.js', 'text/javascript']],
  ['/theory-architecture-data.js', ['theory-architecture-data.js', 'text/javascript']],
  ['/theory-cover.webp', ['theory-cover.webp', 'image/webp']],
  ['/theory-change.webp', ['theory-change.webp', 'image/webp']],
  ['/theory-ui-encargo.webp', ['theory-ui-encargo.webp', 'image/webp']],
  ['/theory-ui-pendientes.webp', ['theory-ui-pendientes.webp', 'image/webp']],
  ['/theory-ui-despliegue.webp', ['theory-ui-despliegue.webp', 'image/webp']],
  ['/memory.js', ['memory.js', 'text/javascript']],
  ['/software.js', ['software.js', 'text/javascript']],
  ['/carrera.js', ['carrera.js', 'text/javascript']],
  ['/pending.js', ['pending.js', 'text/javascript']],
  ['/abuela.js', ['abuela.js', 'text/javascript']],
  ['/icon.svg', ['icon.svg', 'image/svg+xml']],
]);
const appIcons = new Set(['profesor-simple-v2.png', 'eso-simple-v2.png', 'ingles-simple.png', 'diplomator-simple-v2.png',
  'u25-simple.png', 'facturas.svg', 'hazlotu-logo.png']);
const theoryImages = new Map([
  ['/teoria/imagen/profesor', ['profesor-dashboard.png', 'image/png']],
  ['/teoria/imagen/eso', ['eso-dashboard.png', 'image/png']],
  ['/teoria/imagen/ingles', ['cambridge-hero-v1-optimized.webp', 'image/webp']],
  ['/teoria/imagen/diplomator', ['diplomator-dashboard.png', 'image/png']],
  ['/teoria/imagen/facturas', ['facturas-dashboard.png', 'image/png']],
]);
const kinds = ['App', 'Repositorio', 'Red social', 'Otro'];
const decisions = ['aprobada', 'cambios', 'descartada'];
const fixture = JSON.parse(await readFile(new URL('./educame-agents.example.json', import.meta.url), 'utf8'));
const initialLinks = [
  { id: 'profesor', name: 'Profesor Particular', kind: 'App', url: 'https://educame.tech/profesor-particular' },
  { id: 'eso', name: 'ESO Adultos', kind: 'App', url: 'https://educame.tech/eso-adultos' },
  { id: 'ingles', name: 'Inglés', kind: 'App', url: 'https://educame.tech/cambridge-info' },
];

class PanelError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function readJson(path, fallback) {
  const content = await readFile(path, 'utf8').catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  return content === undefined ? fallback : JSON.parse(content);
}

function validateLinks(links) {
  if (!Array.isArray(links) || links.length > 60) throw new PanelError(400, 'Puedes guardar hasta 60 enlaces.');
  const ids = new Set();
  return links.map(link => {
    if (!link || typeof link.id !== 'string' || !/^[a-z0-9-]{1,64}$/.test(link.id) || ids.has(link.id) ||
        typeof link.name !== 'string' || !link.name.trim() || link.name.length > 80 ||
        !kinds.includes(link.kind) || typeof link.url !== 'string' || link.url.length > 1500) {
      throw new PanelError(400, 'Revisa el nombre y la categoría del enlace.');
    }
    const url = URL.parse(link.url);
    if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
      throw new PanelError(400, 'Introduce un enlace completo que empiece por https:// o http://.');
    }
    ids.add(link.id);
    return { id: link.id, name: link.name.trim(), kind: link.kind, url: url.href };
  });
}

function validateBoard(tasks, board) {
  if (Array.isArray(tasks) && tasks.length === 0) return [];
  try {
    return validateTasks(tasks, agentDirectory(board.agentEdits));
  } catch (error) {
    throw new PanelError(400, error.message);
  }
}

function updateMemory(rules, input, source) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new PanelError(400, 'Revisa el criterio.');
  const existing = source ? rules.find(rule => rule.source === source) : rules.find(rule => rule.id === input.id);
  if (input.id && !existing) throw new PanelError(404, 'El criterio ya no está disponible.');
  const updatedAt = new Date().toISOString();
  if (typeof input.archived === 'boolean' && existing && !source) {
    return rules.map(rule => rule === existing ? { ...rule, archived: input.archived, updatedAt } : rule);
  }
  if (!Object.hasOwn(projectProfiles, input.app)) throw new PanelError(400, 'Selecciona la aplicación del criterio.');
  let content;
  try { content = cleanRule(input); }
  catch (error) { throw new PanelError(400, error.message); }
  if (rules.some(rule => rule !== existing && rule.app === input.app && rule.criterio.toLowerCase() === content.criterio.toLowerCase())) {
    throw new PanelError(400, 'Ya hay un criterio con ese texto en esta app. Puedes editarlo en Memoria.');
  }
  const rule = {
    id: existing?.id || randomUUID(), app: input.app, ...content,
    archived: source ? false : existing?.archived || false,
    source: source || existing?.source, updatedAt,
  };
  return [...rules.filter(item => item !== existing), rule];
}

async function bodyJson(request, limit = 300_000) {
  if (!/^application\/json(?:;|$)/i.test(request.headers['content-type'] || '')) {
    throw new PanelError(415, 'Envía un documento JSON.');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > limit) {
      request.resume();
      throw new PanelError(413, 'El documento es demasiado grande.');
    }
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  } catch {
    // Show the same error for malformed JSON and unsupported root values.
  }
  throw new PanelError(400, 'El documento JSON no es válido.');
}

async function readDeliveries(directory, mode) {
  const files = await readdir(directory, { withFileTypes: true }).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return [];
  });
  const records = await Promise.all(files
    .filter(file => file.isFile() && /^[a-z0-9][a-z0-9-]{0,63}\.json$/.test(file.name))
    .map(async file => {
      const record = await readJson(join(directory, file.name), null).catch(error => {
        if (!(error instanceof SyntaxError)) throw error;
        return null;
      });
      if (record?.id !== file.name.slice(0, -5) || !['borrador', 'fallido', 'completado', 'interrumpido'].includes(record.status) ||
          typeof record.finishedAt !== 'string' || !Number.isFinite(Date.parse(record.finishedAt))) return null;
      return { ...record, mode, key: `${mode}/${record.id}`,
        canRevalidate: mode === 'implementacion' && canRevalidate(record) };
    }));
  return records.filter(Boolean);
}

async function exampleDraft(task) {
  if (task.agente === researchRole) return {
    draft: { resumen: 'Simulación de análisis', entrega: 'Se guardaron los enlaces en el encargo de prueba.', comprobaciones: [],
      pendientes: ['Pulsa Analizar enlaces para consultar las fuentes públicas.'] },
    research: { searched: false, fuentes: task.fuentes.map(url => ({ url, estado: 'inaccesible', observacion: 'Simulación sin consulta web.' })), ideas: [] },
  };
  return {
    draft: {
      resumen: task.revision ? 'Entrega recibida para revisar' : 'Encargo recibido por el agente',
      entrega: task.revision
        ? `El flujo ha entregado el borrador de ${task.revisar} a Revisión.\n\nEncargo original: ${task.revision.encargo}\n\nResumen recibido: ${task.revision.borrador.resumen}`
        : `Encargo de ${task.agentProfile.name}\n\n${task.encargo}\n\nEste resultado permite probar la cola y la bandeja de entregas.`,
      comprobaciones: ['La entrega se ha guardado en el historial local.'],
      pendientes: ['Ejecuta el lote con OpenAI para obtener un borrador del agente.'],
    },
  };
}

async function openLocalClaude(root, { handoff, login } = {}) {
  if (process.platform !== 'win32') throw new PanelError(400, 'Desde la carpeta del proyecto, ejecuta claude --worktree en tu terminal.');
  const script = fileURLToPath(new URL('./educame-dashboard/open-claude.ps1', import.meta.url));
  // Keep provider and deployment credentials from the panel process out of the interactive client.
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
    /^(path|pathext|systemroot|windir|comspec|home|userprofile|homedrive|homepath|appdata|localappdata|temp|tmp|programfiles(?:\(x86\))?|programdata|username|systemdrive)$/i.test(key)));
  try {
    const args = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'RemoteSigned', '-File', script];
    if (handoff) args.push('-InitialHandoff');
    if (login) args.push('-LoginOnly');
    await promisify(execFile)('powershell.exe', args,
      { cwd: root, env, windowsHide: true, timeout: 15000 });
  } catch (error) {
    const message = error.code === 2 ? 'Instala Claude Code para Windows y vuelve a abrirlo desde aquí.' :
      error.code === 3 ? 'Git no está disponible. Abre LA TERRAZA con su acceso directo.' : 'No se pudo abrir Claude Code. Puedes iniciar claude --worktree en la carpeta del proyecto.';
    throw new PanelError(503, message);
  }
}

export async function createDashboard({
  directory = outputDir,
  apiKey = process.env.EDUCAME_AGENTS_API_KEY?.trim(),
  model = process.env.EDUCAME_AGENTS_MODEL?.trim() || defaultModel,
  generate,
  fetchImpl = fetch,
  codex,
  repositoryRoot = fileURLToPath(new URL('../', import.meta.url)),
  preparedRoot = repositoryRoot,
  implementationOptions,
  ssh,
  restartProcess,
  openClaude = openLocalClaude,
  claudeLocal,
  claudeLogs = createClaudeLogs(),
  automaticPublication = false,
  abuela = createAbuela(),
} = {}) {
  await mkdir(directory, { recursive: true });
  const connections = await createConnections(directory, fetchImpl, { root: preparedRoot });
  const changes = createChanges(repositoryRoot);
  const deploymentStatus = createDeploymentStatus({ changes, fetchImpl });
  const previews = createPreviews(repositoryRoot);
  const activeApiKey = () => connections.openaiKey() || apiKey;
  const store = openPanelStore(directory, { memory: [], revision: 0, tasks: [], links: initialLinks, reviews: {}, pushes: {} });
  const software = createSoftware(store);
  const pending = createPending(store);
  const images = createChatImages({ directory, store });
  codex ||= createCodex({ images });
  const appCatalog = createAppCatalog(store);
  const github = githubOperations(changes, connections, store, fetchImpl);
  const hostinger = hostingerOperations(store, changes, github, ssh);
  const admin = adminOperations(fetchImpl, connections);
  const privateMaterials = createPrivateMaterials({ directory, store, admin });
  const providers = createProviders({ codex, claudeLocal, connections, apiKey, root: repositoryRoot, fetchImpl, store, images,
    runChecks: (cwd, commands) => implementation.runChecks(cwd, commands) });
  const activeExecutions = new Set();
  async function trackExecution(task, run, mode = 'implementacion') {
    const execution = { id: task.id, mode, provider: task.provider || 'codex',
      agentName: task.agentProfile?.name || (task.repair || task.integration ? defaultAgents[task.agente]?.name : undefined) };
    activeExecutions.add(execution);
    try { return await run(); }
    finally { activeExecutions.delete(execution); }
  }
  const implementation = createImplementation(repositoryRoot, directory, {
    implement: (task, cwd, allowed) => trackExecution(task, () => providers.implement(task, cwd, allowed)),
  }, {
    ...implementationOptions, onProgress: (id, message) => runner.progress(id, message),
    onIntegrationUsage: (delivery, result) => saveDelivery(delivery, combinedUsage(delivery, result)),
  });
  // El editor de vídeo usa el primer motor local listo (Claude Haiku o el modelo recomendado de Codex) para el plan.
  async function videoEngine() {
    for (const [id, preferred] of [['claude-local', 'haiku'], ['codex', null]]) {
      const engine = providers.get(id);
      if (!engine || !(await engine.status().catch(() => null))?.ready) continue;
      const models = await engine.models().catch(() => []);
      const model = models.find(item => item.id === preferred) || models.find(item => item.recommended) || models[0];
      if (model) return { engine, model: model.id };
    }
    return null;
  }
  const videoEditor = createVideoEditor({ directory,
    canPlan: async () => Boolean(await videoEngine()),
    plan: async prompt => {
      const chosen = await videoEngine();
      if (!chosen) throw new PanelError(503, 'Conecta Codex o Claude Code para que el agente interprete la petición.');
      return (await chosen.engine.ask({ model: chosen.model, text: prompt, history: [] })).answer;
    },
    canTranscribe: () => Boolean(activeApiKey()),
    transcribe: path => openaiTranscriber(activeApiKey(), fetchImpl)(path) });
  const implementationPreviews = new Map();
  const knowledge = createKnowledge({ store, root: repositoryRoot,
    readDelivery: key => implementationDelivery(key) });
  const content = createContentCatalog({ root: repositoryRoot, store, start: request => runner.start(request) });
  const runner = createRunner(store, directory, {
    automaticPublication, trackExecution,
    model, baseRevision: implementation.base, recoverImplementation: async task => implementation.recover(task, task.continuar ?
      (await implementationDelivery('implementacion/' + task.continuar).catch(() => null))?.implementation : undefined),
    contextSnapshot: revision => knowledge.snapshot(revision),
    async readiness(mode, engine) {
      if (publication.busy() || automatic?.ready() || deliveryWork) throw new RunnerError(409, 'Espera a que termine la comprobación o publicación actual.');
      if (mode !== 'prueba') {
        const status = await providers.get(engine).status();
        if (!status.ready) throw new RunnerError(503, status.message);
      }
      if (mode === 'real' && engine === 'openai' && !activeApiKey()) throw new RunnerError(503, 'Configura OpenAI desde Conexiones para usar la API.');
    },
    generator(batch) {
      if (batch.mode === 'prueba') return exampleDraft;
      if (batch.mode === 'implementacion') return async task => {
        if (task.continuar) {
          const source = await implementationDelivery('implementacion/' + task.continuar);
          if (source.app !== task.app) throw new PanelError(409, 'El ajuste debe continuar en la misma aplicación.');
          task = { ...task, parentImplementation: await implementation.continuation(source) };
        }
        if (content.job(task.id)?.manual) task = { ...task, contentEdit: {
          apply: cwd => content.apply(task.id, cwd), verify: (cwd, files) => content.verify(task.id, cwd, files),
        } };
        try { return await implementation.execute(task, batch.base); }
        catch (error) {
          if (error.status) return { error: error.message };
          throw error;
        }
      };
      if (batch.engine === 'codex') return codex.generate;
      if (batch.engine === 'claude' || batch.providerModel) return task => task.agente === researchRole && batch.engine === 'openai' ?
        requestDraft(task, { apiKey: activeApiKey(), model: batch.providerModel || batch.model, fetchImpl, images }) : providers.get(batch.engine).generate(task);
      const key = activeApiKey();
      return generate || (task => requestDraft(task, { apiKey: key, model: batch.model, fetchImpl, images }));
    },
  });
  let restarting = false;
  let terraceNeedsRestart = false;
  let deliveryWork;
  const implementationPath = id => join(runner.output('implementacion'), id + '.json');
  const chat = createChat({ store, runner, codex, providers, implementation, images, instance: randomUUID(),
    appCatalog: appCatalog.read,
    contextSnapshot: () => knowledge.snapshot(),
    readDelivery: id => readJson(implementationPath(id), null),
    assertIdle() {
      const job = hostinger.status().job;
      if (deliveryWork || publication.busy(false) || runner.latest()?.state === 'running' || ['running', 'uncertain'].includes(job?.state)) {
        throw new OperationError(409, 'Termina o retoma el trabajo pendiente antes de cambiar el panel.');
      }
    },
  });
  const publication = createPublication({ root: repositoryRoot, directory, store, implementation,
    readDelivery: implementationDelivery, revalidate,
    repair: async delivery => saveDelivery(delivery, await implementation.repair(withContentEdit(delivery))), assertIdle: () => chat.assertIdle(),
    onApplied: () => { terraceNeedsRestart = true; }, localRemote: implementationOptions?.localRemote });
  const automatic = automaticPublication ? createAutomaticPublication({ store, publication,
    readDelivery: key => readJson(implementationPath(key.slice('implementacion/'.length)), null) }) : null;
  // Ajuste de una entrega: lo pide el propietario (nota) o el piloto automático (contexto con los pendientes).
  // Si Codex no tiene crédito, el ajuste automático sigue con Claude Code.
  async function startAdjustment({ key, note, id, attachments, taskId, contexto, automatic: auto = false, avoid }) {
    const source = await implementationDelivery(key);
    const references = imageIds(attachments ?? source.attachments ?? []);
    await images.load(references);
    const instruction = auto ? contexto : note.trim();
    const task = { id: taskId || 'ajuste-' + id, app: source.app, agente: source.agente, encargo: auto ? source.encargo : note.trim(), continuar: source.id,
      ...(references.length ? { attachments: references } : {}),
      contexto: ((auto ? instruction + '\n\n' : '') + 'Ajusta esta entrega conservando el trabajo ya hecho.\nEncargo original\n' + source.encargo +
        '\nContexto original\n' + (source.contexto || '') + '\nResultado anterior\n' + (source.draft?.entrega || source.error || '')).slice(0, 7900) };
    let engine = source.provider || 'codex', providerModel = source.providerModel;
    if (auto && !references.length && engine === 'codex') {
      const swap = await providers.fallback?.('codex').catch(() => null);
      if (swap) { engine = swap.provider; providerModel = swap.model; }
    }
    // Claude sin cuota o un motor atascado: la siguiente iteración la hace el otro motor si está conectado.
    if (auto && avoid === 'claude-local' && engine === 'claude-local' && (await providers.get?.('codex')?.status().catch(() => ({})))?.ready) {
      engine = 'codex'; providerModel = undefined;
    } else if (auto && !references.length && avoid === 'codex' && engine === 'codex') {
      const claude = providers.get?.('claude-local');
      const catalog = (await claude?.status().catch(() => ({})))?.ready ? await claude.models().catch(() => []) : [];
      const model = catalog.find(item => item.recommended)?.id || catalog[0]?.id;
      if (model) { engine = 'claude-local'; providerModel = model; }
    }
    // «Hazlo con Claude» (en tu respuesta o en los pendientes del agente) cambia el motor a Claude Code.
    const asksClaude = /\bclaude\b/i.test(auto ? (source.draft?.pendientes || []).join(' ') : note);
    if (asksClaude && !references.length && engine !== 'claude-local') {
      const claude = providers.get?.('claude-local');
      const ready = claude && (await claude.status().catch(() => ({}))).ready;
      const catalog = ready ? await claude.models().catch(() => []) : [];
      const model = catalog.find(item => item.recommended)?.id || catalog[0]?.id;
      if (model) { engine = 'claude-local'; providerModel = model; }
    }
    if (references.length && engine === 'claude-local') throw new PanelError(400, 'Claude Code no admite imágenes en este panel. Usa Codex para conservar las referencias.');
    const batch = await runner.start({ mode: 'implementacion', engine, providerModel,
      codexModel: engine === 'codex' ? source.codexModel : undefined, qualityRequired: source.qualityRequired === true, tasks: [task], enqueue: true });
    store.transaction(() => {
      const board = store.board();
      store.writeBoard({ ...board, revision: board.revision + 1, reviews: { ...board.reviews,
        [key]: { decision: 'cambios', note: auto ? 'Ajuste automático' : note.trim(), commit: source.implementation?.commit, date: new Date().toISOString() } } });
    });
    if (!auto) autopilot?.answered(source.id);
    return batch;
  }
  const autopilot = automaticPublication ? createAutopilot({ store, automatic, runner, adjust: startAdjustment,
    readDelivery: deliveryKey => readJson(implementationPath(deliveryKey.slice('implementacion/'.length)), null) }) : null;
  const dots = createDots({ directory, store, chat, providers, appCatalog, deploymentStatus, fetchImpl });
  let appAvailability;
  let availabilityExpiry = 0;

  function publicAppStatus() {
    if (Date.now() >= availabilityExpiry) {
      availabilityExpiry = Date.now() + 60_000;
      appAvailability = Promise.resolve().then(() => fetchImpl('https://educame.tech/api/public/app-availability', { signal: AbortSignal.timeout(5000), redirect: 'error' }))
        .then(response => response.ok ? response.json() : {})
        .then(data => ({ paused: Object.entries(data.apps || {}).filter(([, app]) => app?.paused === true).map(([key]) => key) }))
        .catch(() => ({ paused: [] }));
    }
    return appAvailability;
  }

  function changeBoard(revision, change) {
    return store.transaction(() => {
      const board = store.board();
      if (revision !== board.revision) throw new PanelError(409, 'El panel cambió en otra pestaña. Vuelve a cargar y repite la acción.');
      const updated = { ...board, ...change(board), revision: board.revision + 1 };
      store.writeBoard(updated);
      return updated;
    });
  }

  async function deliveries() {
    const records = await Promise.all(['real', 'prueba', 'implementacion'].map(mode => readDeliveries(runner.output(mode), mode)));
    const resolved = new Map(store.batches().flatMap(batch => Object.entries(batch.jobs || {}).map(([id, job]) => [id, job.externalCompletion]))
      .filter(([, value]) => /^[a-f0-9]{40}$/.test(value?.revision || '') && typeof value.summary === 'string'));
    return records.flat().map(row => row.mode === 'implementacion' && resolved.has(row.id) ? { ...row, externalCompletion: resolved.get(row.id) } : row)
      .map(row => row.attachments?.length ? { ...row, attachmentPreviews: images.previews(row.attachments) } : row)
      .sort((left, right) => right.finishedAt.localeCompare(left.finishedAt));
  }

  async function implementationDelivery(key) {
    const id = /^implementacion\/([a-z0-9][a-z0-9-]{0,63})$/.exec(key || '')?.[1];
    const delivery = id && await readJson(implementationPath(id), null);
    if (!delivery || delivery.id !== id) throw new PanelError(404, 'No se encuentra la entrega.');
    return delivery;
  }

  function approveCheck(key, delivery) {
    if (delivery.status !== 'completado' || !delivery.implementation?.verified) {
      throw new PanelError(409, 'La implementación debe completar sus comprobaciones antes de publicar.');
    }
    const review = store.board().reviews[key];
    if (review?.decision !== 'aprobada' || review.commit !== delivery.implementation.commit) {
      throw new PanelError(409, 'Aprueba la revisión antes de publicarla.');
    }
  }

  function savePush(key, pushed) {
    return store.transaction(() => {
      const board = store.board();
      const current = board.pushes?.[key];
      if (current?.commit === pushed.commit && current.app === pushed.app &&
          (!pushed.integratedRevision || current.integratedRevision === pushed.integratedRevision) &&
          (!pushed.pull || (current.pull?.number === pushed.pull.number && current.pull.merged === pushed.pull.merged))) return board;
      if (current?.commit === pushed.commit) pushed = { ...current, ...pushed };
      const updated = { ...board, revision: board.revision + 1, pushes: { ...board.pushes, [key]: pushed } };
      store.writeBoard(updated);
      return updated;
    });
  }

  async function revalidate(delivery) {
    return saveDelivery(delivery, await implementation.revalidate(withContentEdit(delivery)));
  }
  function withContentEdit(task) {
    return content.job(task.id)?.manual ? { ...task, contentEdit: {
      apply: cwd => content.apply(task.id, cwd), verify: (cwd, files) => content.verify(task.id, cwd, files),
    } } : task;
  }
  async function saveDelivery(delivery, result) {
    const updated = { ...delivery, ...result, error: result.error,
      status: (result.implementation ?? delivery.implementation).verified ? 'completado' : 'borrador' };
    const path = implementationPath(delivery.id);
    const temporary = path + '.' + randomUUID() + '.tmp';
    await writeFile(temporary, JSON.stringify(updated, null, 2) + '\n', { flush: true });
    await rename(temporary, path);
    const batch = store.recent().find(item => item.mode === 'implementacion' && item.jobs[delivery.id]?.fingerprint === delivery.fingerprint);
    if (batch?.state === 'finished') {
      batch.jobs[delivery.id] = { ...batch.jobs[delivery.id], status: updated.status, error: updated.error };
      store.update(batch);
    }
    return { ...updated, key: 'implementacion/' + delivery.id, mode: 'implementacion', canRevalidate: canRevalidate(updated) };
  }

  async function publicationRevision(key, delivery, pull) {
    let revision = delivery.implementation?.commit;
    if (store.board().pushes?.[key]?.commit !== revision || !delivery.implementation?.verified) {
      throw new PanelError(409, 'La entrega debe estar publicada en GitHub.');
    }
    if (pull !== undefined) {
      const merged = await github.detail(pull);
      if (merged.deliveryKey !== key || !merged.merged || merged.head !== revision || merged.base !== 'main') {
        throw new PanelError(409, 'GitHub aún no confirma la fusión de esta revisión en main.');
      }
      revision = merged.mergeCommit;
    }
    return changes.integrated(revision);
  }

  const requests = new Set();
  const server = createServer(async (request, response) => {
    let finishRequest;
    const requestDone = new Promise(resolve => { finishRequest = resolve; });
    requests.add(requestDone);
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    function json(status, data) {
      response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      response.end(JSON.stringify(data));
    }
    try {
      const host = `127.0.0.1:${request.socket.localPort}`;
      if (request.headers.host !== host || (request.headers.origin && request.headers.origin !== `http://${host}`)) {
        throw new PanelError(403, 'Abre el panel desde la dirección local que indica la terminal.');
      }
      const origin = `http://${host}`;
      const url = new URL(request.url, origin);
      const path = url.pathname;
      if (restarting && request.method !== 'GET') throw new OperationError(409, 'LA TERRAZA se está reiniciando.');
      if (path === '/api/dots/conexion' && request.method === 'GET') return json(200, dots.connection());
      if (['/api/dots/conexion', '/api/dots/tools'].includes(path) && request.method === 'POST') {
        if (request.headers.origin !== origin || request.headers['content-type']?.split(';')[0] !== 'application/json') {
          throw new OperationError(403, 'Usa el enlace local de Dots desde este ordenador.');
        }
        if (path.endsWith('/tools')) dots.authorize(request.headers.authorization);
        const payload = await bodyJson(request);
        return json(200, path.endsWith('/tools') ? await dots.call(payload) : await dots.configure(payload?.enabled, origin));
      }
      if (path === '/api/claude-code/abrir' && request.method === 'POST') {
        if (request.headers.origin !== origin || request.headers['content-type']?.split(';')[0] !== 'application/json')
          throw new PanelError(403, 'Abre Claude Code desde Conexiones en este equipo.');
        const payload = await bodyJson(request);
        if (!payload || Array.isArray(payload) || typeof payload !== 'object' ||
            Object.keys(payload).some(key => !['handoff', 'login'].includes(key)) ||
            (Object.hasOwn(payload, 'login') && (payload.login !== true || Object.hasOwn(payload, 'handoff'))) ||
            (Object.hasOwn(payload, 'handoff') && payload.handoff !== 'alta-claude')) {
          throw new PanelError(400, 'Elige el relevo disponible en LA TERRAZA.');
        }
        await openClaude(repositoryRoot, { handoff: payload.handoff, login: payload.login === true });
        return json(200, { opened: true });
      }
      if (path === '/api/claude-code/estado' && request.method === 'GET') {
        return json(200, { ...await providers.get('claude-local').status(url.searchParams.has('actualizar')),
          usage: store.operation('claude-local-usage') || null,
          limits: store.operation('claude-local-limits') || await readJson(join(directory, 'claude-rate-limits.json'), null),
          sessions: await claudeLogs() });
      }
      if (path === '/api/claude-code/relevo' && request.method === 'GET') {
        return json(200, await changes.claudeHandoff());
      }
      if (request.method === 'GET' && ['/guias/trabajo-codex-claude.md', '/guias/auditoria-ecosistema.md', '/guias/relevos/alta-claude.md'].includes(path)) {
        const document = await readFile(new URL('../docs/' + path.slice('/guias/'.length), import.meta.url));
        response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
        response.end(document);
        return;
      }
      if (path === '/api/publicacion' && request.method === 'GET') return json(200, publication.status());
      if (path === '/api/apps/catalogo' && request.method === 'GET') return json(200, appCatalog.read());
      if (path.startsWith('/api/content/')) {
        if (request.headers['sec-fetch-site'] === 'cross-site' || (request.method !== 'GET' && request.headers.origin !== origin)) throw new OperationError(403, 'Edita el contenido desde LA TERRAZA.');
        if (request.method === 'GET' && path === '/api/content/catalog') return json(200, await content.search(url.searchParams));
        if (request.method === 'GET' && path === '/api/content/item') return json(200, await content.detail(url.searchParams.get('id')));
        if (request.method === 'PUT' && path === '/api/content/draft') return json(200, await content.draft(await bodyJson(request, 350000)));
        if (request.method === 'POST' && path === '/api/content/submit') return json(202, await content.submit(await bodyJson(request, 350000)));
      }
      if (path === '/api/chat/imagenes' && request.method === 'POST') {
        if (request.headers.origin !== origin) throw new OperationError(403, 'Adjunta las imágenes desde LA TERRAZA.');
        return json(201, await images.save(await bodyJson(request, 6_700_000)));
      }
      if (path === '/api/chat/imagenes' && request.method === 'GET') return json(200, images.describe(url.searchParams.get('ids')?.split(',').filter(Boolean) || []));
      if (request.method === 'GET' && path.startsWith('/api/chat/imagenes/')) {
        if (request.headers['sec-fetch-site'] === 'cross-site') throw new OperationError(403, 'Abre las imágenes desde LA TERRAZA.');
        const [image] = await images.load([path.slice('/api/chat/imagenes/'.length)]);
        response.writeHead(200, { 'Content-Type': image.type, 'Content-Length': image.size, 'Cross-Origin-Resource-Policy': 'same-origin' });
        response.end(image.bytes); return;
      }
      if (path === '/api/encargos/reintentar-subida' && request.method === 'POST') {
        if (request.headers.origin !== origin) throw new OperationError(403, 'Usa la cola del panel local.');
        if (!automatic) throw new OperationError(409, 'La cola automática no está activada en este servidor.');
        return json(202, automatic.retry((await bodyJson(request)).id));
      }
      if (path === '/api/encargos/ajustes' && request.method === 'POST') {
        if (request.headers.origin !== origin) throw new PanelError(403, 'Envía los ajustes desde el panel.');
        const { key, note, id, attachments } = await bodyJson(request);
        if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id || '') ||
            typeof note !== 'string' || !note.trim() || note.length > 2000) throw new PanelError(400, 'Escribe qué quieres ajustar.');
        return json(202, await startAdjustment({ key, note, id, attachments }));
      }
      if (['/api/publicacion/preparar', '/api/publicacion/aceptar', '/api/publicacion/subir', '/api/publicacion/deshacer'].includes(path) && request.method === 'POST') {
        if (request.headers.origin !== origin) throw new OperationError(403, 'Publica los cambios desde el panel local.');
        const payload = await bodyJson(request);
        return json(202, await (path.endsWith('/deshacer') ? publication.undo(payload) : path.endsWith('/subir') ? publication.upload(payload) :
          path.endsWith('/preparar') ? publication.prepare(payload) : publication.accept(payload)));
      }
      if (request.method === 'GET' && path === '/api/chat') {
        const data = await chat.read();
        return json(200, { ...data, needsRestart: data.needsRestart || terraceNeedsRestart });
      }
      if (request.method === 'GET' && path === '/api/chat/modelos') {
        const fresh = url.searchParams.has('actualizar');
        if (url.searchParams.get('provider') === 'automatic') {
          return json(200, await providers.automaticStatus(fresh));
        }
        const adapter = providers.get(url.searchParams.get('provider') || 'codex');
        const [models, account] = await Promise.all([adapter.models?.(fresh), adapter.status(fresh)]);
        return json(200, { models: models || [], ...account });
      }
      if (request.method === 'GET' && path === '/api/chat/propuesta') return json(200, await chat.review(url.searchParams.get('id')));
      if (request.method === 'POST' && ['/api/chat', '/api/chat/aplicar', '/api/chat/reiniciar'].includes(path)) {
        if (request.headers.origin !== origin) throw new OperationError(403, 'Usa el chat desde LA TERRAZA.');
        const body = await bodyJson(request);
        if (path === '/api/chat') return json(202, await chat.send(body));
        if (path === '/api/chat/aplicar') return json(200, await chat.apply(body));
        if (!restartProcess || (!terraceNeedsRestart && !(await chat.read()).needsRestart)) throw new OperationError(409, 'El panel no tiene cambios pendientes de recargar.');
        if (connections.isPublishing()) throw new OperationError(409, 'El envío a redes sigue en marcha. El panel se podrá recargar cuando termine.');
        chat.assertIdle();
        restarting = true;
        response.once('finish', () => server.close(restartProcess));
        return json(202, { restarting: true });
      }
      if (request.method === 'GET' && path === '/api/encargos/diferencias') {
        const delivery = await implementationDelivery(url.searchParams.get('key'));
        return json(200, { ...await implementation.review(delivery.implementation), commit: delivery.implementation.commit });
      }
      if (request.method === 'POST' && path === '/api/encargos/reconciliar') {
        if (request.headers.origin !== origin) throw new OperationError(403, 'Realiza esta acción desde LA TERRAZA.');
        const { key, taskId } = await bodyJson(request);
        const delivery = await implementationDelivery(key);
        const lineage = taskLineage(store.batches());
        const target = lineage.tasks.get(taskId);
        if (!delivery.implementation?.verified || !target || target.batch.mode !== 'implementacion' ||
            target.batch.state !== 'finished' || !lineage.ancestors(taskId).includes(delivery.id) ||
            store.board().pushes?.[key]?.undoneRevision || [...activeExecutions].some(item => item.id === taskId)) {
          throw new PanelError(409, 'El cierre necesita una entrega verificada del mismo encargo y ningún intento en curso.');
        }
        const { revision } = await changes.integrated(delivery.implementation.commit);
        const completion = { revision, commit: delivery.implementation.commit, sourceTaskId: delivery.id,
          summary: 'Entrega verificada e integrada en GitHub. Se conserva el historial del intento anterior.' };
        store.transaction(() => {
          const batch = store.batch(target.batch.id);
          if (batch.state !== 'finished') throw new PanelError(409, 'El encargo ha vuelto a trabajar.');
          batch.jobs[taskId] = { ...batch.jobs[taskId], externalCompletion: completion };
          store.update(batch);
        });
        autopilot?.answered(taskId);
        return json(200, completion);
      }
      if (request.method === 'POST' && path === '/api/encargos/verificar-publicacion') {
        if (request.headers.origin !== origin) throw new OperationError(403, 'Realiza esta acción desde LA TERRAZA.');
        const { key, pull } = await bodyJson(request);
        const delivery = await implementationDelivery(key);
        const publication = await publicationRevision(key, delivery, pull);
        const pushed = store.board().pushes[key];
        savePush(key, { ...pushed, integratedRevision: publication.revision });
        return json(200, publication);
      }
      if (request.method === 'POST' && ['/api/encargos/comprobar', '/api/encargos/publicar', '/api/encargos/aplicar'].includes(path)) {
        if (request.headers.origin !== origin) throw new OperationError(403, 'Realiza esta acción desde LA TERRAZA.');
        const { key, commit, fromGithub, pull } = await bodyJson(request);
        const delivery = await implementationDelivery(key);
        if (path === '/api/encargos/comprobar' && delivery.implementation?.verified) {
          return json(200, { ...delivery, key, mode: 'implementacion', canRevalidate: false });
        }
        chat.assertIdle();
        if (path !== '/api/encargos/comprobar') {
          approveCheck(key, delivery);
          if (commit !== delivery.implementation.commit) throw new PanelError(409, 'Vuelve a revisar la entrega antes de continuar.');
        }
        deliveryWork = (async () => {
          if (path === '/api/encargos/comprobar') return revalidate(delivery);
          if (path === '/api/encargos/aplicar') {
            if (delivery.app !== 'control') throw new PanelError(409, 'Esta acción solo actualiza LA TERRAZA.');
            const publication = fromGithub === true ? await publicationRevision(key, delivery, pull) : null;
            if (await implementation.applyTerrace(delivery.implementation, publication?.revision)) terraceNeedsRestart = true;
            return { needsRestart: terraceNeedsRestart };
          }
          const { commit, branch } = delivery.implementation;
          const integrated = await changes.integrated(commit).catch(error => {
            if (!(error instanceof ChangesError) || error.status !== 409) throw error;
            return null;
          });
          if (integrated) return { board: savePush(key, { commit, branch, app: delivery.app, integratedRevision: integrated.revision }) };
          const pushed = { ...await implementation.push(delivery.id, delivery.implementation), app: delivery.app };
          let board = savePush(key, pushed);
          if (!github.connected()) return { board };
          try {
            const pull = await github.create(pushed.branch);
            board = savePush(key, { ...pushed, pull: { number: pull.number, url: pull.url, merged: pull.merged } });
            return { board };
          } catch (error) {
            if (!(error instanceof OperationError)) throw error;
            return { board, warning: error.message };
          }
        })();
        try { return json(200, await deliveryWork); }
        finally { deliveryWork = null; }
      }
      if (path.startsWith('/api/operacion/')) {
        const route = path.slice('/api/operacion/'.length);
        if (request.method === 'GET') {
          const reads = {
            'github': github.status, 'github/lista': github.list,
            'github/detalle': () => github.detail(url.searchParams.get('numero')),
            'hostinger': hostinger.status, 'hostinger/estado': hostinger.readRemote,
            'admin': () => admin.handle('state', request.headers.cookie, {}, response),
            'admin/apps': async () => appCatalog.remember(await admin.handle('apps', request.headers.cookie, {}, response)),
            'admin/app-accounts': () => admin.handle('app-accounts', request.headers.cookie, { app: url.searchParams.get('app') }, response),
            'admin/app-campaign': () => admin.handle('app-campaign-read', request.headers.cookie, {}, response),
            'admin/app-image': () => admin.handle('app-image-read', request.headers.cookie, { name: url.searchParams.get('name') }, response),
            'admin/app-materials': () => privateMaterials.status(request.headers.cookie, response),
          };
          if (Object.hasOwn(reads, route)) return json(200, await reads[route]());
        }
        if (request.method === 'POST') {
          if (request.headers.origin !== origin || request.headers['content-type']?.split(';')[0] !== 'application/json') {
            throw new OperationError(403, 'Realiza la operación desde LA TERRAZA.');
          }
          const payload = await bodyJson(request);
          if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new OperationError(400, 'Formulario no válido.');
          const writes = {
            'admin/app-materials': () => privateMaterials.apply(request.headers.cookie, response, payload.hash),
            'github/conectar': () => github.connect(payload.token), 'github/desconectar': github.disconnect,
            'github/crear': () => github.create(payload.branch),
            'github/fusionar': async () => {
              const result = await github.merge(payload);
              const delivery = Object.entries(store.board().pushes || {}).find(([, item]) =>
                item.commit === payload.revision && item.pull?.number === payload.number);
              if (delivery && result.merged) savePush(delivery[0], { ...delivery[1], pull: { ...delivery[1].pull, merged: true } });
              return result;
            },
            'hostinger/conectar': () => hostinger.connect(payload.target),
            'hostinger/preparar': () => hostinger.prepare(payload.revision), 'hostinger/desplegar': () => hostinger.start(payload),
          };
          if (Object.hasOwn(writes, route)) return json(200, await writes[route]());
          const action = route.match(/^admin\/(bridge|login|logout|pause|create-account|account|license|create-app|app-state|app-account-create|app-account-update|app-campaign|app-image)$/)?.[1];
          if (action) {
            const result = await admin.handle(action, request.headers.cookie, payload, response);
            if (action === 'pause') availabilityExpiry = 0;
            if (['create-app', 'app-state'].includes(action)) { appCatalog.remember(result); availabilityExpiry = 0; }
            return json(200, result);
          }
        }
        throw new OperationError(404, 'Operación no disponible.');
      }
      const implementedPreview = path.match(/^\/vista-encargo\/([a-z0-9][a-z0-9-]{0,63})$/);
      if (request.method === 'GET' && implementedPreview) {
        const id = implementedPreview[1];
        const delivery = await readJson(join(runner.output('implementacion'), id + '.json'), null);
        if (!delivery?.implementation?.verified) throw new PanelError(404, 'Vista de la entrega no disponible.');
        if (!(await implementation.verifiedWorktree(id, delivery.implementation))) {
          throw new PanelError(409, 'La copia de la vista previa ya no coincide con el commit verificado.');
        }
        if (!implementationPreviews.has(id)) implementationPreviews.set(id, createPreviews(implementation.worktree(id)));
        response.writeHead(303, { Location: await implementationPreviews.get(id).open(delivery.app, delivery.app === 'hazlotu' ? 'landing' : 'app') });
        response.end();
        return;
      }
      const preview = path.match(/^\/vista-local\/([a-z]+)\/(app|landing)$/);
      if (request.method === 'GET' && preview) {
        response.writeHead(303, { Location: await previews.open(preview[1], preview[2]) });
        response.end();
        return;
      }
      if (request.method === 'GET' && path === '/api/despliegue/estado') return json(200, await deploymentStatus(url.searchParams.get('actualizar') === '1'));
      if (request.method === 'GET' && path === '/api/cambios') return json(200, await changes.history(url.searchParams));
      if (request.method === 'POST' && path.startsWith('/api/cambios/') && request.headers.origin !== origin) {
        throw new OperationError(403, 'Publica los cambios desde LA TERRAZA.');
      }
      if (request.method === 'POST' && path === '/api/cambios/sincronizar') return json(200, await changes.sync());
      if (request.method === 'POST' && path === '/api/cambios/hostinger') {
        const { revision } = await bodyJson(request);
        return json(200, await changes.deploy(revision));
      }
      if (request.method === 'GET' && path === googleCallback) {
        const connected = await connections.googleFinish(url.searchParams);
        response.writeHead(303, { Location: `/?google=${connected ? 'conectado' : 'pendiente'}#conexiones` });
        response.end();
        return;
      }
      if (request.method === 'GET' && path === '/api/videos/descargar') return await connections.downloadVideo(url.searchParams.get('id'), response);
      if (path.startsWith('/api/editor-video')) {
        if (request.method !== 'GET' && request.headers.origin !== origin) throw new PanelError(403, 'Edita el vídeo desde LA TERRAZA.');
        if (request.method === 'GET' && path === '/api/editor-video') return json(200, await videoEditor.list());
        if (request.method === 'GET' && path === '/api/editor-video/descargar') return await videoEditor.download(url.searchParams.get('id'), response);
        if (request.method === 'POST' && path === '/api/editor-video/subir') return json(200, await videoEditor.upload(request, url.searchParams.get('nombre')));
        if (request.method === 'POST' && path === '/api/editor-video/editar') return json(200, await videoEditor.edit(await bodyJson(request)));
        if (request.method === 'POST' && path === '/api/editor-video/borrar') return json(200, await videoEditor.remove((await bodyJson(request)).id));
      }
      if (request.method === 'GET' && path === '/api/conexiones/postiz/volver') {
        let destination = '/?social=connected#conexiones';
        try { await connections.postizFinish(url.searchParams.get('state'), origin); }
        catch (error) { destination = '/?social_error=' + encodeURIComponent(error.status ? error.message : 'Postiz no confirmó la conexión.') + '#conexiones'; }
        response.writeHead(303, { Location: destination, 'Referrer-Policy': 'no-referrer' }); response.end(); return;
      }
      const socialReturn = /^\/api\/conexiones\/directas\/(instagram|facebook|tiktok|youtube)\/volver$/.exec(path);
      if (request.method === 'GET' && socialReturn) {
        let destination = '/?social=connected#conexiones';
        try { await connections.directFinish(socialReturn[1], url.searchParams, origin); }
        catch (error) { destination = '/?social_error=' + encodeURIComponent(error.status ? error.message : 'La autorización no se completó. Vuelve a conectar el perfil.') + '#conexiones'; }
        response.writeHead(303, { Location: destination, 'Referrer-Policy': 'no-referrer' });
        response.end();
        return;
      }
      if (/^\/api\/(conexiones|publicaciones|estadisticas|videos)(\/|$)/.test(path)) {
        const payload = request.method === 'POST' ? await bodyJson(request) : {};
        if (request.method === 'POST' && /^\/api\/conexiones\/(directas|postiz)\//.test(path) && path.endsWith('/autorizar') &&
            !appCatalog.read().apps.some(app => app.id === payload.app && !app.personal)) {
          throw new OperationError(400, 'Selecciona la app a la que pertenece este perfil.');
        }
        if (request.method === 'POST' && /^\/api\/conexiones\/(directas|postiz)(\/|$)/.test(path) && request.headers.origin !== origin) {
          throw new OperationError(403, 'Conecta tus redes desde LA TERRAZA.');
        }
        return json(200, await connections.handle(path, request.method, payload, origin));
      }
      if(request.method==='GET'&&path.startsWith('/gestion/')){
        const asset=await managementAsset(path);
        response.writeHead(200,{'Content-Type':asset.type,...asset.headers});response.end(asset.bytes);return;
      }
      const asset = assets.get(path);
      const theoryPreview = theoryImages.get(path);
      if (request.method === 'GET' && theoryPreview) {
        const [file, type] = theoryPreview;
        const content = await readFile(new URL(`../marketing/app_landings_demo/assets/landing/${file}`, import.meta.url));
        response.writeHead(200, { 'Content-Type': type });
        response.end(content);
        return;
      }
      const icon = path.startsWith('/marcas/') && path.slice('/marcas/'.length);
      if (request.method === 'GET' && appIcons.has(icon)) {
        const content = await readFile(new URL(`../marketing/app_landings_demo/assets/brand/${icon}`, import.meta.url));
        response.writeHead(200, { 'Content-Type': icon.endsWith('.svg') ? 'image/svg+xml' : 'image/png' });
        response.end(content);
        return;
      }
      if (request.method === 'GET' && asset) {
        const [file, type] = asset;
        const content = await readFile(new URL(`./educame-dashboard/${file}`, import.meta.url));
        response.writeHead(200, { 'Content-Type': type.startsWith('image/') ? type : `${type}; charset=utf-8` });
        response.end(content);
        return;
      }
      if (request.method === 'GET' && path === '/api/panel') {
        const batch = runner.latest();
        const batches = store.batches().reverse().map(publicBatch);
        for (const item of batches) for (const task of item.tasks) if (task.attachments?.length) task.attachmentPreviews = images.previews(task.attachments);
        const history = await deliveries();
        const executionRecords = Object.fromEntries(history.map(delivery => [delivery.key, {
          consumption: executionUsage(delivery), provider: delivery.provider, agentName: delivery.agentName,
          verified: delivery.implementation?.verified,
          commit: delivery.implementation?.commit,
        }]));
        const board = store.board();
        return json(200, { board, agentEditor: agentEditor(board.agentEdits), history: history.slice(0, 100), batch, batches, pendingBatches: runner.queued(),
          executionRecords, activeExecutions: [...activeExecutions], chatProvider: chat.activeProvider(),
          terraceNeedsRestart, automaticPublication, automaticUploads: automatic?.status() || {}, autopilot: autopilot?.status() || null, publication: publication.status(),
          currentRevision: await implementation.base().catch(() => null),
          model, apiReady: Boolean(activeApiKey()), providerAvailability: { codex: true, openai: Boolean(activeApiKey()), claude: Boolean(connections.claudeKey()) },
          concurrency, maxTasks, fixture, projectProfiles, memoryTopics });
      }
      if (request.method === 'GET' && path === '/api/skills') return json(200, await readSkillCatalog(repositoryRoot));
      if (request.method === 'PUT' && path === '/api/agentes') {
        if (request.headers.origin !== origin) throw new PanelError(403, 'Edita los agentes desde LA TERRAZA.');
        const payload = await bodyJson(request);
        const board = changeBoard(payload.revision, current => {
          try { return { agentEdits: updateAgent(current.agentEdits, payload) }; }
          catch (error) { throw new PanelError(400, error.message); }
        });
        return json(200, { board, agentEditor: agentEditor(board.agentEdits) });
      }
      if (request.method === 'GET' && path === '/api/codex') return json(200, await codex.status(url.searchParams.has('actualizar')));
      if (request.method === 'GET' && path === '/api/proveedores') return json(200, { providers: await providers.list(), usage: providers.usage() });
      if (request.method === 'GET' && path === '/api/codex/uso') {
        const [account, history] = await Promise.all([codex.usage?.(url.searchParams.has('actualizar')), deliveries()]);
        const records = history.filter(item => item.model === 'Codex local' && Number.isFinite(item.usage?.total_tokens));
        return json(200, { ...account, local: { records: records.length,
          tokens: records.reduce((sum, item) => sum + item.usage.total_tokens, 0) } });
      }
      if (request.method === 'GET' && path === '/api/apps/estado') return json(200, await publicAppStatus());
      if (request.method === 'PUT' && path === '/api/panel') {
        const { revision, tasks, links } = await bodyJson(request);
        const updated = await changeBoard(revision, board => ({ tasks: validateBoard(tasks, board), links: validateLinks(links) }));
        return json(200, updated);
      }
      if (request.method === 'POST' && ['/api/ejecutar', '/api/encargos'].includes(path)) {
        const { mode, revision, tasks, engine = 'openai', researchOnly, agentRevision, consumeQueue, providerModel, qualityRequired } = await bodyJson(request);
        if (!['openai', 'codex', 'claude', 'claude-local'].includes(engine)) throw new PanelError(400, 'Elige Codex, Claude Code, OpenAI API o Claude API.');
        if (providerModel !== undefined && (typeof providerModel !== 'string' || providerModel.length > 100 || !providerModel)) throw new PanelError(400, 'Elige un modelo válido.');
        if (qualityRequired !== undefined && typeof qualityRequired !== 'boolean') throw new PanelError(400, 'La opción de revisión no es válida.');
        if (!['real', 'prueba', 'implementacion'].includes(mode)) throw new PanelError(400, 'Elige cómo ejecutar el lote.');
        const queued = path === '/api/ejecutar';
        const board = store.board();
        if (queued && revision !== board.revision) throw new PanelError(409, 'El lote ha cambiado. Vuelve a cargar antes de ejecutarlo.');
        let selected = queued ? board.tasks : validateBoard(tasks, board);
        if (queued && mode === 'real' && researchOnly === true) selected = selected.filter(task => task.agente === researchRole);
        if (queued && mode === 'implementacion') selected = selected.filter(task => task.agente !== researchRole);
        if (mode === 'implementacion' && selected.some(task => task.agente === researchRole)) {
          throw new PanelError(400, 'Ejecuta Copiador en modo de análisis. Sus ideas se pueden convertir en encargos de implementación.');
        }
        if (mode === 'real' && ['claude', 'claude-local'].includes(engine) && selected.some(task => task.agente === researchRole)) {
          throw new PanelError(400, 'Para investigar fuentes públicas con Copiador, elige Codex u OpenAI API.');
        }
        if (engine === 'claude-local' && mode !== 'prueba') {
          const adapter = providers.get(engine);
          const status = await adapter.status();
          if (!status.ready) throw new PanelError(503, status.message);
          const models = await adapter.models();
          if (providerModel && !models.some(item => item.id === providerModel)) throw new PanelError(400, 'Actualiza los modelos de Claude Code.');
        }
        const chosenModel = mode !== 'prueba' && engine !== 'codex' && (mode === 'implementacion' || engine === 'claude' || engine === 'claude-local') ?
          providerModel || (await providers.get(engine).models())[0]?.id : providerModel;
        if (mode !== 'prueba' && engine !== 'codex' && (mode === 'implementacion' || engine === 'claude' || engine === 'claude-local') && !chosenModel) throw new PanelError(503, 'Configura el proveedor y selecciona su modelo desde Conexiones.');
        return json(202, await runner.start({ mode, engine, providerModel: chosenModel, codexModel: engine === 'codex' ? providerModel : undefined,
          qualityRequired: qualityRequired === true || (automaticPublication && mode === 'implementacion'), tasks: selected, revision: queued ? revision : agentRevision,
          consumeQueue: queued && consumeQueue === true, enqueue: true }));
      }
      if (request.method === 'POST' && path === '/api/encargos/quitar') {
        if (request.headers.origin !== origin) throw new PanelError(403, 'Usa LA TERRAZA para quitar encargos.');
        const { id } = await bodyJson(request);
        if (typeof id !== 'string' || !/^[a-f0-9]{64}$/.test(id)) throw new PanelError(400, 'Encargo no válido.');
        return json(200, runner.cancel(id));
      }
      if (request.method === 'POST' && path === '/api/encargos/retomar') {
        const { id } = await bodyJson(request);
        return json(202, await runner.resume(id));
      }
      if (request.method === 'POST' && path === '/api/encargos/github') {
        const { key } = await bodyJson(request);
        const delivery = await implementationDelivery(key);
        approveCheck(key, delivery);
        return json(200, savePush(key, { ...await implementation.push(delivery.id, delivery.implementation), app: delivery.app }));
      }
      if (request.method === 'POST' && path === '/api/revisar') {
        const { key, decision, note, revision, rule, commit } = await bodyJson(request);
        if (typeof key !== 'string' || !decisions.includes(decision) || typeof note !== 'string' || note.length > 2000) {
          throw new PanelError(400, 'Revisa la decisión y la nota.');
        }
        // «descartada» retira de pendientes un intento sustituido, aunque se interrumpiera; su copia se conserva.
        const reviewable = ['borrador', 'completado', ...(decision === 'descartada' ? ['interrumpido', 'fallido', 'bloqueado'] : [])];
        const delivery = (await deliveries()).find(item => item.key === key && reviewable.includes(item.status));
        if (!delivery) throw new PanelError(404, 'La entrega no está disponible para revisar.');
        if (commit !== undefined && commit !== delivery.implementation?.commit) throw new PanelError(409, 'La entrega cambió. Ábrela de nuevo.');
        const updated = await changeBoard(revision, current => ({
          reviews: { ...current.reviews, [key]: { decision, note: note.trim(), date: new Date().toISOString(),
            ...(delivery.implementation?.verified ? { commit: delivery.implementation.commit } : {}) } },
          ...(rule != null ? { memory: updateMemory(current.memory, rule, key) } : {}),
        }));
        return json(200, updated);
      }
      if (path.startsWith('/api/abuela')) {
        if (request.headers['sec-fetch-site'] === 'cross-site') throw new PanelError(403, 'Abre los vídeos de la abuela desde LA TERRAZA.');
        if (request.method !== 'GET' && request.headers.origin !== origin) throw new PanelError(403, 'Edita los vídeos de la abuela desde LA TERRAZA.');
        if (request.method === 'GET' && path === '/api/abuela') return json(200, await abuela.overview());
        if (request.method === 'GET' && path === '/api/abuela/trabajo') return json(200, { trabajo: abuela.job() });
        if (request.method === 'GET' && path === '/api/abuela/frases') return json(200, await abuela.phrases(url.searchParams.get('video')));
        if (request.method === 'GET' && path === '/api/abuela/buscar') return json(200, { resultados: await abuela.search(url.searchParams.get('q')) });
        if (request.method === 'GET' && path === '/api/abuela/archivo') return await abuela.file(url.searchParams.get('ruta'), request, response);
        if (request.method === 'GET' && path === '/api/abuela/previa') return await abuela.preview(url.searchParams.get('video'), request, response);
        if (request.method === 'PUT' && path === '/api/abuela/clip') return json(200, { trabajo: await abuela.saveClip(await bodyJson(request)) });
        if (request.method === 'POST' && path === '/api/abuela/clip') return json(200, { trabajo: await abuela.newClip(await bodyJson(request)) });
        if (request.method === 'PUT' && path === '/api/abuela/video') return json(200, { trabajo: await abuela.saveVideo(await bodyJson(request)) });
        if (request.method === 'POST' && path === '/api/abuela/generar') return json(200, { trabajo: await abuela.generate(await bodyJson(request)) });
      }
      if (request.method === 'GET' && path === '/api/pendientes') return json(200, { items: pending.list(), blocks: pendingBlocks, kinds: pendingKinds, owners: pendingOwners, priorities: pendingPriorities, guide: pendingGuide });
      const pendingId = path.match(/^\/api\/pendientes\/([\w-]{1,80})$/)?.[1];
      if ((request.method === 'POST' && path === '/api/pendientes') || (request.method === 'PUT' && pendingId)) {
        if (request.headers.origin !== origin) throw new PanelError(403, 'Guarda pendientes desde LA TERRAZA.');
        return json(200, { item: pending.save(pendingId, await bodyJson(request)) });
      }
      if (request.method === 'GET' && path === '/api/software') return json(200, { items: software.list() });
      if (request.method === 'POST' && path === '/api/software') {
        if (request.headers.origin !== origin) throw new PanelError(403, 'Añade herramientas desde LA TERRAZA.');
        const item = software.add(await bodyJson(request));
        return json(200, { item, items: software.list() });
      }
      const softwareId = path.match(/^\/api\/software\/([\w-]{1,80})$/)?.[1];
      if (softwareId && (request.method === 'PUT' || request.method === 'DELETE')) {
        if (request.headers.origin !== origin) throw new PanelError(403, 'Gestiona las herramientas desde LA TERRAZA.');
        if (request.method === 'PUT') software.update(softwareId, await bodyJson(request));
        else software.remove(softwareId);
        return json(200, { items: software.list() });
      }
      if (request.method === 'POST' && path === '/api/memoria') {
        const { revision, rule } = await bodyJson(request);
        return json(200, await changeBoard(revision, current => ({ memory: updateMemory(current.memory, rule) })));
      }
      if (request.method === 'GET' && path === '/api/memoria/contexto') return json(200, await knowledge.read(url.searchParams.get('app') || 'ecosistema'));
      if (request.method === 'GET' && path === '/api/memoria/exportar') {
        const app = url.searchParams.get('app') || undefined;
        return json(200, url.searchParams.get('format') === 'md' ? await knowledge.markdown(app) : await knowledge.exportBundle(app));
      }
      if (request.method === 'POST' && ['/api/memoria/aprendizaje', '/api/memoria/importar/preparar', '/api/memoria/importar/aplicar'].includes(path)) {
        if (request.headers.origin !== origin) throw new OperationError(403, 'Gestiona la memoria desde LA TERRAZA.');
        const payload = await bodyJson(request);
        return json(200, path.endsWith('/aprendizaje') ? await knowledge.decide(payload) :
          path.endsWith('/preparar') ? knowledge.preview(payload.bundle) : knowledge.applyImport(payload));
      }
      throw new PanelError(404, 'Página no encontrada.');
    } catch (error) {
      if (!(error instanceof PanelError || error instanceof ConnectionError || error instanceof ChangesError ||
            error instanceof RunnerError || error instanceof ImplementationError ||
            error instanceof OperationError || error instanceof SoftwareError || error instanceof PendingError || error instanceof AbuelaError)) console.error('Error del panel:', error.code || error.name);
      json(error.status || 500, { error: error.status ? error.message : 'No se pudo completar la operación local.' });
    } finally {
      requests.delete(requestDone);
      finishRequest();
    }
  });
  let chatTimer;
  let autopilotTimer;
  let backupTimer;
  let socialTimer;
  server.on('listening', () => {
    socialTimer = setInterval(() => { connections.pumpDirectPublications().catch(() => {}); }, 15000);
    socialTimer.unref();
    chatTimer = setInterval(() => { Promise.resolve(automatic?.pump()).then(() => publication.pump()).then(() => runner.pump()).then(() => chat.pump()).catch(() => {}); }, 1000);
    autopilotTimer = setInterval(() => { autopilot?.pump().catch(() => {}); }, 15000);
    autopilotTimer.unref();
    const backup = () => { try { store.dailyBackup(); } catch (error) { console.error('Copia diaria de panel.sqlite:', error.message); } };
    backup();
    backupTimer = setInterval(backup, 3600_000);
    backupTimer.unref();
    chatTimer.unref();
  });
  server.on('close', () => {
    clearInterval(chatTimer);
    clearInterval(autopilotTimer);
    clearInterval(backupTimer);
    clearInterval(socialTimer);
    automatic?.close();
    chat.close();
    runner.close();
    previews.close();
    for (const view of implementationPreviews.values()) view.close();
    Promise.allSettled([...requests, runner.wait(), hostinger.wait(), chat.wait(), deliveryWork, automatic?.wait(), publication.wait()]).finally(store.close).catch(() => {});
  });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.EDUCAME_DASHBOARD_PORT || 4317);
  try {
    const server = await createDashboard({
      automaticPublication: true,
      restartProcess() {
        const child = spawn(process.execPath, [fileURLToPath(import.meta.url)],
          { detached: true, windowsHide: true, stdio: 'ignore' });
        child.on('error', error => console.error('No se pudo reiniciar LA TERRAZA:', error.code));
        child.unref();
      },
    });
    server.on('error', error => {
      console.error(error.code === 'EADDRINUSE' ? `El puerto ${port} ya está en uso.` : `No se pudo abrir el panel (${error.code}).`);
      process.exitCode = 1;
    });
    server.listen(port, '127.0.0.1', () => console.log(`LA TERRAZA · http://127.0.0.1:${server.address().port}/`));
  } catch (error) {
    console.error('No se pudo iniciar el panel:', error.code || error.name);
    process.exitCode = 1;
  }
}
