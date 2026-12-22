import { icon, networkIcon } from './icons.js';

const apps = {
  ecosistema: ['Educame · todas las apps'],
  control: ['LA TERRAZA'],
  profesor: ['Profesor Particular', '/profesor-particular', 'profesor-simple-v2.png', 'violet', 'profesor(?:-particular)?', 'PROFESOR_PARTICULAR'],
  eso: ['ESO Adultos', '/eso-adultos', 'eso-simple-v2.png', 'green', 'eso-adultos|e25', 'ESO_ADULTOS'],
  ingles: ['Inglés', '/cambridge-info', 'ingles-simple.png', 'blue', 'cambridge(?:-info)?', 'CAMBRIDGE'],
  diplomator: ['Diplomator', '/diplomator', 'diplomator-simple-v2.png', 'gold', 'diplomator', 'DIPLOMATOR'],
  universidad: ['Universidad +25', '/u25', 'u25-simple.png', 'coral', 'universidad-adultos|u25', 'UNIVERSIDAD_ADULTOS'],
  facturas: ['Lector de facturas', '/ocr-facturas', 'facturas.svg', 'blue', 'ocr-facturas|facturas', 'OCR_FACTURAS'],
  hazlotu: ['HazloTú', '/hazlo-tu', 'hazlotu-logo.png', 'green', null, 'HAZLOTU'],
};
const agentArt = {
  mantenimiento: ['tool', 'blue'], juegos: ['game', 'violet'], marketing: ['send', 'coral'],
  adaptacion: ['apps', 'gold'], revision: ['shield', 'green'],
  copiador: ['search', 'violet'],
};
const networks = {
  instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube', linkedin: 'LinkedIn',
  threads: 'Threads', twitter: 'X', bluesky: 'Bluesky', mastodon: 'Mastodon',
};
const publishStatus = {
  sent: 'Publicada', scheduled: 'En cola', queued: 'Programada en Postiz', sending: 'Enviándose',
  error: 'Error de publicación', draft: 'Borrador', processing: 'Procesando en la red', needs_approval: 'Pendiente de aprobación',
};
const $ = selector => document.querySelector(selector);
const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat('es-ES', { style: 'percent', maximumFractionDigits: 2 });
const dates = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' });
const draftKey = 'educame-publication-draft';
const batchDraftKey = 'educame-agent-request-v1';
const composerKey = 'educame-work-composer-v1';
const researchObjective = 'Analiza estos enlaces y propón ideas originales y priorizadas para la app seleccionada.';
export const sourceLines = text => text?.split(/\r?\n/).map(line => line.trim()).filter(Boolean) || [];

export function appLogo(key) {
  const file = apps[key]?.[2];
  if (!file) return null;
  const image = document.createElement('img');
  image.src = '/marcas/' + file;
  image.alt = '';
  image.width = 24;
  image.height = 24;
  return image;
}

export function setupWorkspace({ agents, element, button, api, feedback, formMessage, selectOption, badge, saveBoard, refresh, getState, renderPanel }) {
  const agentForm = $('#agent-compose');
  const postForm = $('#publish-form');
  const confirmForm = $('#publish-confirm');
  const searchForm = $('#search-stats');
  const socialForm = $('#social-stats');
  const videoForm = $('#video-form');
  const selectedAgents = new Set();
  const previousRequests = new Map();
  for (const key of [batchDraftKey]) {
    try { previousRequests.set(key, JSON.parse(sessionStorage.getItem(key))); } catch {}
  }
  let connections;
  let directSocial;
  let postizSocial;
  let codex;
  let channels = [];
  let publicationHistory = [];
  let preparedPosts = [];
  let restoredPrepared = '';
  let pendingPost;
  let publicationId = crypto.randomUUID();
  let sending = false;
  let posting = false;
  let loadVersion = 0;
  let selectedChannels = [];
  let videoId = crypto.randomUUID();
  let videoHistory = [];
  let videoBusy = false;
  let videoTimer;
  const teamIds = () => Object.keys(agents).filter(id => id !== 'copiador' && id !== 'codex');
  const selectGroup = () => teamIds().slice(0, getState()?.maxTasks || 6);

  function fillSelect(select, values, placeholder) {
    const previous = select.value;
    select.replaceChildren(...(placeholder ? [selectOption('', placeholder)] : []),
      ...values.map(([value, label]) => selectOption(value, label)));
    if (values.some(([value]) => value === previous)) select.value = previous;
  }

  for (const id of ['agent-app', 'publish-app', 'stats-app']) {
    fillSelect($('#' + id), Object.entries(apps).filter(([key, app]) => id !== 'stats-app' || key === 'ecosistema' || app[4])
      .map(([key, [name]]) => [key, name]));
  }
  try {
    let saved = JSON.parse(localStorage.getItem(composerKey));
    if (!saved) {
      const previous = JSON.parse(sessionStorage.getItem('educame-terrace-draft-v1'));
      if (previous?.objective) saved = { fields: previous, agents: ['codex'] };
    }
    if (saved?.fields) {
      for (const field of ['app', 'objective', 'context', 'sources', 'gameWork', 'gameCount', 'engine']) {
        if (typeof saved.fields[field] === 'string') agentForm.elements[field].value = saved.fields[field];
      }
      for (const id of (Array.isArray(saved.agents) ? saved.agents : []).slice(0, 6)) {
        if (typeof id === 'string') selectedAgents.add(id);
      }
    }
  } catch {}

  function persistComposer() {
    try { localStorage.setItem(composerKey, JSON.stringify({
      fields: Object.fromEntries(new FormData(agentForm)), agents: [...selectedAgents],
    })); } catch {}
  }

  function openComposer() {
    location.hash = 'chat';
    if (selectedAgents.has('copiador')) {
      const dialog = $('#research-compose');
      dialog.append($('#work-compose'));
      $('#work-compose').open = true;
      if (!dialog.open) dialog.showModal();
      requestAnimationFrame(() => agentForm.elements.sources.focus());
      return;
    }
    const specialist = [...selectedAgents].filter(id => id !== 'codex').map(id => agents[id]?.name).filter(Boolean).join(', ');
    const app = agentForm.elements.app.value;
    const objective = agentForm.elements.objective.value;
    window.dispatchEvent(new CustomEvent('terrace-compose', { detail: {
      app, text: objective || (specialist ? 'Con el agente ' + specialist + ', en ' + (apps[app]?.[0] || app) + ': ' : ''),
    } }));
  }

  agentForm.addEventListener('input', () => {
    if (!selectedAgents.size && agents.codex && agentForm.elements.objective.value.trim()) selectedAgents.add('codex');
    persistComposer();
    renderTeam();
  });
  agentForm.addEventListener('change', persistComposer);
  async function requestOrder(key, signature, tasks, mode, engine, agentRevision, providerModel) {
    const previous = previousRequests.get(key);
    const request = { signature, tasks: previous?.signature === signature ? previous.tasks : tasks };
    previousRequests.set(key, request);
    try { sessionStorage.setItem(key, JSON.stringify(request)); } catch {}
    return api('/api/encargos', 'POST', { mode, tasks: request.tasks, engine, agentRevision, providerModel,
      qualityRequired: mode === 'implementacion' });
  }

  try {
    const saved = JSON.parse(sessionStorage.getItem(draftKey));
    if (saved) {
      publicationId = saved.id;
      selectedChannels = saved.channels;
      for (const field of ['app', 'text', 'mediaType', 'mediaUrl', 'mediaUrls', 'placement', 'title', 'kids', 'mode']) {
        if (saved.fields[field] !== undefined) postForm.elements[field].value = saved.fields[field];
      }
      postForm.elements.ai.checked = saved.fields.ai === 'on';
      restoredPrepared = saved.fields.prepared || '';
    }
  } catch {
    // Draft storage is optional in browsers that restrict session storage.
  }
  function productCard(id, name, path, color, showActions) {
    const card = element('article', 'product-card');
    card.dataset.product = apps[id][5];
    const launch = element('a', 'product-name');
    launch.href = 'https://educame.tech' + path;
    launch.target = '_blank';
    launch.rel = 'noreferrer';
    const tile = element('span', 'tile-icon ' + color);
    tile.append(appLogo(id));
    const copy = element('span', 'product-copy');
    const paused = element('small', 'product-paused', 'En pausa');
    paused.hidden = true;
    copy.append(element('strong', '', name), paused);
    const arrow = icon('external');
    arrow.classList.add('product-arrow');
    launch.append(tile, copy, arrow);
    card.append(launch);
    if (!showActions) return card;
    const actions = element('div', 'product-actions');
    const task = button('Crear encargo', () => {
      agentForm.elements.app.value = id;
      location.hash = 'chat';
      window.dispatchEvent(new CustomEvent('terrace-compose', { detail: { app: id } }));
    });
    task.prepend(icon('plus'));
    const local = element('a', 'button secondary', id === 'hazlotu' ? 'Landing local' : 'Vista local');
    local.setAttribute('aria-label', `${local.textContent} de ${name}`);
    local.href = `/vista-local/${id}/${id === 'hazlotu' ? 'landing' : 'app'}`;
    local.target = '_blank';
    local.rel = 'noopener noreferrer';
    local.prepend(icon('monitor'));
    actions.append(task, local);
    card.append(actions);
    return card;
  }
  for (const [id, [name, path, , color]] of Object.entries(apps)) {
    if (!path) continue;
    $('#directory-apps').append(productCard(id, name, path, color, true));
  }

  function renderTeam() {
    const state = getState();
    const engine = agentForm.elements.engine;
    const ids = teamIds();
    const research = selectedAgents.has('copiador');
    const selectTeam = $('#select-team');
    const group = selectGroup();
    const all = group.length > 0 && group.length === selectedAgents.size && group.every(id => selectedAgents.has(id));
    selectTeam.setAttribute('aria-pressed', String(all));
    selectTeam.disabled = !group.length;
    selectTeam.textContent = all ? 'Quitar selección' : ids.length > group.length ? 'Seleccionar ' + group.length : 'Seleccionar equipo';
    for (const node of $('#team-picker').children) {
      node.setAttribute('aria-pressed', String(selectedAgents.has(node.dataset.agent)));
    }
    $('#team-review-hint').hidden = !selectedAgents.has('revision') || selectedAgents.size < 2;
    $('#team-summary').textContent = research ? (agents.copiador?.name || 'Copiador') + ' · análisis de fuentes públicas' : selectedAgents.size ?
      `${[...selectedAgents].map(id => agents[id]?.name || id).join(', ')} · ${selectedAgents.size} de ${state?.maxTasks || 6} agentes` :
      'Escribe el encargo para usar Codex o elige un agente.';
    const availability = state?.providerAvailability || { openai: state?.apiReady };
    const ready = engine.value === 'codex' ? codex?.ready : engine.value === 'claude-local' ?
      Boolean(agentForm.elements.providerModel.value) : availability[engine.value];
    const researchUnavailable = research && ['claude', 'claude-local'].includes(engine.value);
    agentForm.querySelector('[value="implementacion"]').textContent = engine.value === 'codex' ? 'Implementar con Codex' : ['claude', 'claude-local'].includes(engine.value) ? 'Implementar con Claude' : 'Implementar con OpenAI';
    $('#agent-model-field').hidden = engine.value === 'codex';
    $('#agent-provider-hint').textContent = researchUnavailable ? 'Para investigar fuentes públicas con Copiador, elige Codex u OpenAI API.' :
      engine.value === 'codex' ? 'Codex usa la sesión de este equipo. Se revisan los cambios antes de darlos por completados.' :
      agentModelError || (!ready ? 'Configura este motor en Conexiones → Agentes e IA.' : engine.value === 'claude-local' ?
        'Claude Code usa tu sesión de este equipo. La cola comprueba e integra la entrega.' : 'API de pago. Hasta 24 pasos o 120.000 tokens por pasada. Las implementaciones incluyen una segunda pasada de revisión.');
    $('#agent-sources').hidden = !research;
    agentForm.elements.sources.disabled = !research;
    agentForm.elements.sources.required = research;
    agentForm.elements.objective.required = !research;
    agentForm.elements.objective.placeholder = research ? 'Opcional. Por ejemplo, fíjate en la navegación, los juegos o los ganchos para redes.' :
      'Ejemplo: diseña un juego de fracciones que se pueda jugar en el móvil.';
    agentForm.querySelector('[value="implementacion"]').hidden = research;
    $('#agent-draft').hidden = research;
    $('#agent-research').hidden = !research;
    $('#game-pack').hidden = !selectedAgents.has('juegos');
    $('#game-pack').disabled = !selectedAgents.has('juegos');
    $('#team-setup').hidden = !state || Boolean(ready);
    for (const node of agentForm.querySelectorAll('[type="submit"]')) {
      node.disabled = node.hidden || !state || !selectedAgents.size || sending ||
        (node.value === 'real' && (!ready || (engine.value !== 'codex' && !agentForm.elements.providerModel.value) || researchUnavailable)) ||
        (node.value === 'implementacion' && (!ready || (engine.value !== 'codex' && !agentForm.elements.providerModel.value))) ||
        (node.value === 'queue' && state.board.tasks.length + selectedAgents.size > state.maxTasks);
    }
  }
  let modelLoad = 0, agentModelError = '';
  async function loadAgentModels() {
    const version = ++modelLoad;
    const engine = agentForm.elements.engine.value;
    const select = agentForm.elements.providerModel;
    agentModelError = ''; select.replaceChildren(); renderTeam();
    if (engine === 'codex') return;
    try {
      const result = await api('/api/chat/modelos?provider=' + engine);
      if (version !== modelLoad) return;
      select.replaceChildren(...(result.ready ? result.models || [] : []).map(item => new Option(item.label, item.id)));
      let stored;
      try { stored = JSON.parse(localStorage.getItem(composerKey))?.fields?.providerModel; } catch {}
      if ([...select.options].some(item => item.value === stored)) select.value = stored;
      if (!select.options.length) agentModelError = result.message || 'Sin modelos disponibles. Revisa Conexiones.';
    } catch (error) { if (version === modelLoad) agentModelError = error.message; }
    finally { if (version === modelLoad) renderTeam(); }
  }
  agentForm.elements.engine.addEventListener('change', loadAgentModels);
  window.addEventListener('terrace-claude-session', () => {
    if (agentForm.elements.engine.value === 'claude-local') loadAgentModels();
  });
  agentForm.elements.providerModel.addEventListener('change', persistComposer);

  $('#select-team').addEventListener('click', () => {
    const team = selectGroup();
    const all = team.length === selectedAgents.size && team.every(id => selectedAgents.has(id));
    selectedAgents.clear();
    if (!all) for (const id of team) selectedAgents.add(id);
    persistComposer();
    renderTeam();
  });
  function agentCard(id, { name, description, builtIn }) {
    const [glyph, color] = agentArt[id] || ['sparkles', 'blue'];
    const choice = element('button', 'team-tile');
    choice.type = 'button';
    choice.dataset.agent = id;
    choice.setAttribute('aria-pressed', 'false');
    const header = element('span', 'team-tile-top');
    const check = element('span', 'team-check', '✓');
    check.setAttribute('aria-hidden', 'true');
    const symbol = element('span', 'tile-icon ' + color);
    symbol.append(icon(glyph));
    header.append(symbol, check);
    choice.append(header, element('strong', '', name), element('small', '', description));
    if (!builtIn) choice.append(element('span', 'badge', 'Personalizado'));
    choice.addEventListener('click', () => {
      if (selectedAgents.has(id)) selectedAgents.delete(id);
      else {
        if (id === 'copiador') selectedAgents.clear();
        else selectedAgents.delete('copiador');
        if (selectedAgents.size >= getState().maxTasks) {
          formMessage(agentForm, 'Puedes seleccionar hasta ' + getState().maxTasks + ' agentes por lote.');
          return;
        }
        selectedAgents.add(id);
      }
      formMessage(agentForm);
      persistComposer();
      renderTeam();
    });
    return choice;
  }

  agentForm.addEventListener('submit', async event => {
    event.preventDefault();
    const state = getState();
    if (!state || sending || !selectedAgents.size) return;
    const { app, objective, context, gameWork, gameCount, sources } = Object.fromEntries(new FormData(agentForm));
    const research = selectedAgents.has('copiador');
    const links = sourceLines(sources);
    if (research && (links.length === 0 || links.length > 6)) {
      formMessage(agentForm, 'Añade entre uno y seis enlaces públicos.');
      return;
    }
    if (!research && !objective.trim()) {
      formMessage(agentForm, 'Describe el encargo antes de enviarlo.');
      return;
    }
    const agentsInOrder = Object.keys(agents).filter(id => selectedAgents.has(id));
    const ids = Object.fromEntries(agentsInOrder.map(id => [id, `enc-${crypto.randomUUID()}`]));
    const implement = ['implementacion', 'queue'].includes(event.submitter?.value || 'queue');
    const implementers = agentsInOrder.filter(id => id !== 'revision');
    const reviewTarget = implement ? ids[implementers.at(-1)] : ids.juegos || ids[agentsInOrder.find(id => id !== 'revision')];
    const tasks = agentsInOrder.map(agente => ({
      id: ids[agente], agente, app, encargo: objective.trim() || researchObjective,
      ...(research ? { fuentes: links } : {}),
      contexto: [agentsInOrder.length > 1 ? agents[agente].team : '', agente === 'juegos' ?
        `Pack de juegos. Trabajo: ${gameWork}. Cantidad solicitada: ${Number(gameCount) || 1}. Informa por separado del resultado y las comprobaciones de cada juego.` : '',
      context.trim()].filter(Boolean).join('\n\n'),
      revisar: agente === 'revision' ? reviewTarget || '' : '',
      ...(implement && agente !== 'revision' && implementers.indexOf(agente) > 0 ? { despues: ids[implementers[implementers.indexOf(agente) - 1]] } : {}),
    }));
    sending = true;
    formMessage(agentForm);
    renderTeam();
    try {
      const mode = event.submitter?.value || 'queue';
      if (mode === 'queue') {
        await saveBoard({ tasks: [...state.board.tasks, ...tasks] });
        agentForm.elements.objective.value = '';
        persistComposer();
        $('#work-compose').open = false;
        location.hash = 'agentes/cola';
        $('#work-queue').scrollIntoView({ block: 'start' });
        feedback('Encargos añadidos a la cola.');
      } else {
        const engine = mode === 'prueba' ? 'openai' : agentForm.elements.engine.value;
        const providerModel = engine === 'codex' ? undefined : agentForm.elements.providerModel.value || undefined;
        const customized = agentsInOrder.map(id => agents[id]).filter(profile => !profile.builtIn || profile.modified);
        const signature = JSON.stringify({ mode, engine, providerModel, app, objective, context, gameWork, gameCount, agentsInOrder,
          ...(research ? { links } : {}), ...(customized.length ? { customized } : {}) });
        await requestOrder(batchDraftKey, signature, tasks, mode, engine, state.board.revision, providerModel);
        previousRequests.delete(batchDraftKey);
        try { sessionStorage.removeItem(batchDraftKey); } catch {}
        await refresh();
        renderTeam();
        if ($('#research-compose').open) $('#research-compose').close();
        location.hash = 'chat';
      }
    } catch (error) {
      formMessage(agentForm, error.message);
    } finally {
      sending = false;
      renderTeam();
    }
  });

  function connectionBadge(id, text, ready) {
    const node = $('#' + id + '-status');
    node.textContent = text;
    node.classList.toggle('ready', ready);
  }

  function connectionTab(selected) {
    for (const node of document.querySelectorAll('[data-connection]')) {
      node.setAttribute('aria-pressed', String(node.dataset.connection === selected));
    }
    for (const node of document.querySelectorAll('[data-connection-panel]')) node.hidden = node.dataset.connectionPanel !== selected;
  }

  for (const node of document.querySelectorAll('[data-connection], [data-open-connection]')) {
    node.addEventListener('click', () => connectionTab(node.dataset.connection || node.dataset.openConnection));
  }
  async function openClaude(button, payload) {
    button.disabled = true;
    try {
      await api('/api/claude-code/abrir', 'POST', payload);
      feedback(payload.login ? 'Autoriza Claude en tu navegador y vuelve para comprobar la sesión.' :
        payload.handoff ? 'El encargo está abierto en Claude Code. Su respuesta aparecerá aquí cuando llegue a GitHub.' :
        'Continúa en la ventana de Claude Code.');
    } catch (error) {
      feedback(error.message, true);
    } finally {
      button.disabled = false;
    }
  }
  $('#open-claude-code').addEventListener('click', event => openClaude(event.currentTarget, {}));
  const claudeStatus = $('#claude-code-status');
  const loginClaude = $('#login-claude-code');
  const refreshClaude = $('#check-claude-code');
  let lastClaudeReady, checkingClaude = 0;
  loginClaude.addEventListener('click', event => openClaude(event.currentTarget, { login: true }));
  refreshClaude.addEventListener('click', () => checkClaude(true));
  async function checkClaude(fresh = false) {
    if (!fresh && refreshClaude.disabled) return;
    const request = ++checkingClaude;
    if (fresh) refreshClaude.disabled = true;
    try {
      const status = await api('/api/claude-code/estado' + (fresh ? '?actualizar=1' : ''));
      if (request !== checkingClaude) return;
      loginClaude.hidden = Boolean(status.ready);
      if (fresh || (lastClaudeReady !== undefined && lastClaudeReady !== status.ready)) {
        window.dispatchEvent(new CustomEvent('terrace-claude-session'));
      }
      lastClaudeReady = status.ready;
      showClaude(status);
    } catch {
      if (request !== checkingClaude) return;
      loginClaude.hidden = false;
      showClaude({ ready: false, message: 'Sin comprobar. Vuelve a comprobar la sesión.' });
      $('#claude-quota-label').textContent = 'Claude sin verificar';
    } finally {
      if (request === checkingClaude) refreshClaude.disabled = false;
    }
  }
  function showClaude(status) {
    claudeStatus.textContent = status.ready ? 'Sesión activa' : status.message || 'Inicia sesión en Claude Code';
    claudeStatus.classList.toggle('ready', Boolean(status.ready));
    const headerClaude = document.querySelector('#claude-code-header-status');
    if (headerClaude) {
      const windows = (status.limits?.windows || []).filter(item => !item.resetsAt || item.resetsAt * 1000 > Date.now());
      const remaining = windows.length ? Math.min(...windows.map(item => 100 - item.usedPercent)) : null;
      const sessions = status.sessions;
      const compact = value => new Intl.NumberFormat('es-ES', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
      $('#claude-quota-label').textContent = !status.ready ? 'Conectar Claude' : remaining !== null ?
        'Claude · ' + Math.round(remaining) + ' % disponible' :
        sessions?.today.tokens ? 'Claude · ' + compact(sessions.today.tokens) + ' tokens hoy' : 'Claude · conectado';
      const usageSummary = [status.message, windows.length ? 'Último dato · ' + status.limits.checkedAt :
        'El uso disponible se actualizará al trabajar en una sesión abierta desde LA TERRAZA.',
        sessions ? 'Todas las sesiones del equipo · hoy ' + compact(sessions.today.tokens) + ' tokens (' + sessions.today.messages +
          ' respuestas) · 7 días ' + compact(sessions.week.tokens) + ' tokens' +
          (sessions.models.length ? ' · ' + sessions.models.slice(0, 3).map(item => item.model.replace(/^claude-/, '') + ' ' + compact(item.tokens)).join(', ') : '') : '',
        status.usage ? status.usage.tokens.toLocaleString('es-ES') + ' tokens registrados en LA TERRAZA · ' + status.usage.calls + ' llamadas' : 'Sin consumo registrado en LA TERRAZA.'].filter(Boolean).join('\n');
      const stamped = value => { const time = new Date(value); return Number.isNaN(time.getTime()) ? null : new Intl.DateTimeFormat('es-ES', { dateStyle: 'short', timeStyle: 'short' }).format(time); };
      const tip = [{ name: 'five_hour', label: 'Límite de 5 h' }, { name: 'seven_day', label: 'Límite semanal' }].map(({ name, label }) => {
        const item = windows.find(window => window.name === name);
        if (!item) return label + ' · Sin datos disponibles';
        const renews = item.resetsAt ? stamped(item.resetsAt * 1000) : null;
        return label + ' · ' + new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(100 - item.usedPercent) + ' % disponible · ' +
          (renews ? 'Se renueva el ' + renews : 'Renovación sin fecha disponible');
      });
      const checked = windows.length && stamped(status.limits?.checkedAt);
      if (checked) tip.unshift('Último dato · ' + checked);
      $('#claude-quota-tooltip').textContent = tip.join('\n');
      headerClaude.classList.toggle('ready', Boolean(status.ready));
      $('#claude-local-usage').textContent = usageSummary;
    }
  }
  checkClaude();
  setInterval(() => { if (!document.hidden) checkClaude(); }, 60000);
  const handoff = $('#claude-handoff');
  const handoffCheck = $('#check-claude-handoff');
  const handoffStart = $('#start-claude-handoff');
  const handoffStatus = $('#claude-handoff-status');
  const handoffResult = $('#claude-handoff-result');
  async function checkHandoff() {
    if (handoffCheck.disabled) return;
    handoffCheck.disabled = true;
    try {
      const release = await api('/api/claude-code/relevo');
      const received = release.state === 'received';
      handoffStart.hidden = received;
      handoffResult.hidden = !received;
      if (received) {
        $('#claude-handoff-text').textContent = release.text;
        $('#claude-handoff-source').href = release.url;
        handoffStatus.textContent = 'Respuesta disponible · ' + release.revision.slice(0, 7) +
          (release.branch === 'main' ? ' · Integrada en GitHub' : ' · En la rama de Claude');
      } else {
        handoffStatus.textContent = release.state === 'invalid' ? 'Hay un archivo de respuesta, pero el relevo aún no se puede verificar.' :
          release.branchReady ? 'La rama de Claude ya existe. La respuesta todavía está pendiente.' :
            'Claude aún no ha dejado una respuesta en GitHub.';
      }
    } catch (error) {
      handoffStatus.textContent = error.message;
    } finally {
      handoffCheck.disabled = false;
    }
  }
  handoffStart.addEventListener('click', event => openClaude(event.currentTarget, { handoff: 'alta-claude' }));
  handoffCheck.addEventListener('click', checkHandoff);
  handoff.addEventListener('toggle', () => { if (handoff.open) checkHandoff(); });
  setInterval(() => {
    if (handoff.open && handoff.getClientRects().length && !document.hidden) checkHandoff();
  }, 30000);
  $('#copy-google-redirect').addEventListener('click', async () => {
    const field = $('#google-redirect');
    if (!field.value) return;
    try {
      await navigator.clipboard.writeText(field.value);
      feedback('URL de retorno copiada.');
    } catch {
      field.focus();
      field.select();
      feedback('URL de retorno seleccionada. Cópiala con Ctrl + C.');
    }
  });

  async function checkCodex(fresh = false) {
    codex = await api('/api/codex' + (fresh ? '?actualizar=1' : ''));
    connectionBadge('codex', codex.ready ? 'Listo' : 'Por conectar', codex.ready);
    $('#codex-detail').textContent = codex.message;
    renderTeam();
    renderPanel();
  }

  $('#check-codex').addEventListener('click', async event => {
    const node = event.currentTarget;
    node.disabled = true;
    try {
      await checkCodex(true);
    } catch (error) {
      feedback(error.message, true);
    } finally {
      node.disabled = false;
    }
  });

  const openProfiles = new Set();

  function profileApps(channel) {
    const current = channel.apps || [];
    const details = element('details', 'profile-apps');
    details.setAttribute('aria-label', 'Apps de ' + channel.name);
    details.open = openProfiles.has(channel.id);
    details.addEventListener('toggle', () => { if (details.isConnected) openProfiles[details.open ? 'add' : 'delete'](channel.id); });
    const choices = element('fieldset');
    choices.append(element('legend', '', 'Marca todas las apps que publican en este perfil'));
    for (const [id, [name]] of Object.entries(apps)) {
      if (['ecosistema', 'control'].includes(id)) continue;
      const label = element('label', 'check-label'), input = element('input');
      input.type = 'checkbox'; input.value = id; input.checked = current.includes(id);
      input.addEventListener('change', async () => {
        choices.disabled = true;
        try {
          await api('/api/conexiones/asignaciones', 'POST', { channel: channel.id, expectedApps: current,
            apps: input.checked ? [...current, id] : current.filter(app => app !== id) });
          await loadConnections();
          [...document.querySelectorAll('.profile-apps')].find(node => node.getAttribute('aria-label') === 'Apps de ' + channel.name)
            ?.querySelector(`input[value="${id}"]`)?.focus();
        } catch (error) { input.checked = current.includes(id); feedback(error.message, true); }
        finally { choices.disabled = false; }
      });
      label.append(input, name); choices.append(label);
    }
    details.append(element('summary', '', 'Apps: ' + (current.map(id => apps[id]?.[0] || id).join(', ') || 'sin asignar')), choices);
    return details;
  }

  function renderConnections() {
    if (!connections) return;
    connectionBadge('buffer', connections.buffer ? 'Clave guardada' : 'Por conectar', connections.buffer);
    connectionBadge('google', connections.google ? 'Autorizado' : 'Por conectar', connections.google);
    connectionBadge('openai', getState()?.apiReady ? 'Configurado' : 'Por configurar', getState()?.apiReady);
    connectionBadge('claude', connections.claude ? 'Clave guardada' : 'Por configurar', connections.claude);
    connectionBadge('runway', connections.runway ? 'Conectado' : 'Por conectar', connections.runway);
    $('#google-redirect').value = connections.redirect;
    for (const node of document.querySelectorAll('[data-disconnect]')) node.hidden = !connections[node.dataset.disconnect];
    $('#buffer-form').hidden = connections.buffer;
    $('#google-form').hidden = connections.google;
    $('#openai-form').hidden = Boolean(getState()?.apiReady);
    $('#claude-form').hidden = Boolean(connections.claude);
    api('/api/proveedores').then(data => {
      $('#api-provider-usage').textContent = Object.entries(data.usage || {}).map(([id, usage]) =>
        (id === 'claude' ? 'Claude API' : 'OpenAI API') + ': ' + usage.calls + ' llamadas · ' +
        (usage.input_tokens + usage.output_tokens).toLocaleString('es-ES') + ' tokens').join(' · ') || 'Sin llamadas registradas.';
    }).catch(() => {});
    $('#runway-form').hidden = connections.runway;
    $('#runway-actions').hidden = !connections.runway;
    $('[data-reload-connections]').hidden = !connections.buffer && !directSocial?.channels?.length && !postizSocial?.connected;
    $('#postiz-status').textContent = postizSocial?.connected ? postizSocial.reachable ? 'Conectado' : 'Revisar conexión' : 'Por conectar';
    $('#postiz-status').className = 'badge ' + (postizSocial?.connected ? 'ready' : 'pending');
    $('#postiz-managed').hidden = Boolean(postizSocial?.connected);
    $('#postiz-cancel').hidden = !postizSocial?.authorizing;
    $('#postiz-message').textContent = postizSocial?.problem || (postizSocial?.connected ? 'Elige la app y autoriza sus perfiles debajo. La programación continúa aunque cierres LA TERRAZA.' : 'La conexión usa el acceso SSH de este equipo.');
    $('#buffer-card').hidden = Boolean(postizSocial?.connected);
    $('#publish-from-connections').hidden = !channels.some(channel => channel.canPublish);
    const connected = $('#connected-channels');
    const appFilter = $('#connections-app').value;
    const profiles = channels.filter(channel => appFilter === 'ecosistema' || channel.apps?.includes(appFilter)).map(channel => {
      const item = element('div', 'channel-option connected-channel');
      item.append(channelIdentity(channel, channel.provider === 'postiz' ? 'Postiz · ' + (channel.canPublish ? 'Conectado' : 'Revisar autorización') : channel.provider === 'direct' ?
        channel.canPublish ? 'Conexión directa' : 'Reconectar o revisar permisos' :
        channel.canPublish ? 'Disponible en Buffer' : channel.isDisconnected ? 'Reconectar en Buffer' : 'Revisar permisos en Buffer'));
      item.append(profileApps(channel));
      if (channel.provider === 'direct') item.append(button('Desconectar ' + channel.name, async () => {
        try {
          await api('/api/conexiones/directas/desconectar', 'POST', { channel: channel.id });
          await loadConnections();
        } catch (error) { feedback(error.message, true); }
      }));
      return item;
    });
    connected.replaceChildren(...(profiles.length ? profiles : [element('p', 'empty channel-empty',
      'Autoriza un perfil para esta app o actualiza las conexiones existentes.')]));
    renderDirectSocial();
    renderChannelPicker();
    renderStatsFilters();
    renderVideos();
    scheduleVideo();
  }

  async function loadConnections() {
    const version = ++loadVersion;
    const data = await api('/api/conexiones');
    if (version !== loadVersion) return;
    connections = data;
    const catalogue = await api('/api/apps/catalogo').catch(() => null);
    if (version !== loadVersion) return;
    for (const app of catalogue?.apps || []) if (!app.personal && !Object.hasOwn(apps, app.id)) {
      apps[app.id] = [app.name];
      $('#connections-app').append(selectOption(app.id, app.name));
      postForm.elements.app.append(selectOption(app.id, app.name));
    }
    const [channelList, properties, directList, postizList] = await Promise.allSettled([
      data.buffer ? api('/api/conexiones/canales') : [],
      data.google ? api('/api/conexiones/propiedades') : [],
      api('/api/conexiones/directas'),
      api('/api/conexiones/postiz'),
    ]);
    if (version !== loadVersion) return;
    directSocial = directList.status === 'fulfilled' ? directList.value : null;
    postizSocial = postizList.status === 'fulfilled' ? postizList.value : null;
    channels = [...(postizSocial?.channels || []), ...(channelList.status === 'fulfilled' ? channelList.value : []), ...(directSocial?.channels || [])];
    fillSelect(searchForm.elements.property, (properties.status === 'fulfilled' ? properties.value : []).map(value => [value, value]), 'Elige una propiedad');
    if (searchForm.elements.property.options.length === 2 && !searchForm.elements.property.value) searchForm.elements.property.selectedIndex = 1;
    renderConnections();
    if (channelList.status === 'rejected') $('#connected-channels').append(element('p', 'form-message channel-empty', channelList.reason.message));
    if (directList.status === 'rejected') $('#direct-social-providers').replaceChildren(element('p', 'form-message', directList.reason.message));
    if (postizList.status === 'rejected') $('#postiz-message').textContent = postizList.reason.message;
    if (properties.status === 'rejected') $('#search-setup').textContent = properties.reason.message;
  }
  $('#connections-app').append(...Object.entries(apps).filter(([id]) => !['ecosistema', 'control'].includes(id))
    .map(([id, [name]]) => selectOption(id, name)));
  $('#connections-app').addEventListener('change', renderConnections);

  const socialApp = $('#direct-social-app');
  $('#postiz-managed').addEventListener('click', async event => {
    const node = event.currentTarget; node.disabled = true;
    try { await api('/api/conexiones/postiz', 'POST', { managed: true }); await loadConnections(); feedback('Postiz conectado. Ya puedes autorizar los perfiles.'); }
    catch (error) { feedback(error.message, true); } finally { node.disabled = false; }
  });
  $('#postiz-cancel').addEventListener('click', async () => {
    try { await api('/api/conexiones/postiz/cancelar', 'POST', {}); feedback('Puedes iniciar otra autorización.'); }
    catch (error) { feedback(error.message, true); }
  });
  $('#postiz-form').addEventListener('submit', async event => {
    event.preventDefault(); const form = event.currentTarget; const node = form.querySelector('button'); node.disabled = true;
    try { await api('/api/conexiones/postiz', 'POST', Object.fromEntries(new FormData(form))); form.reset(); await loadConnections(); }
    catch (error) { feedback(error.message, true); } finally { node.disabled = false; }
  });
  function renderDirectSocial() {
    const usePostiz = postizSocial?.connected;
    const prefix = usePostiz ? '/api/conexiones/postiz/' : '/api/conexiones/directas/';
    $('#direct-social-title').textContent = usePostiz ? 'Conectar perfiles por app' : 'Conexiones directas';
    fillSelect(socialApp, Object.entries(apps).filter(([id]) => !['ecosistema', 'control'].includes(id))
      .map(([id, [name]]) => [id, name]), 'Elige una app');
    if (!socialApp.value) {
      try { socialApp.value = localStorage.getItem('terrace-social-app') || ''; } catch {}
    }
    const host = $('#direct-social-providers');
    host.replaceChildren(...((usePostiz ? postizSocial : directSocial)?.providers || []).map(provider => {
      const meta = directSocial?.providers?.find(item => item.id === provider.id);
      provider = { ...meta, ...provider, name: meta?.name || networks[provider.id] || provider.id };
      const card = element('div', 'channel-option');
      const heading = element('h3', 'icon-label', provider.name); heading.prepend(networkIcon(provider.id)); card.append(heading);
      card.append(element('p', 'inline-hint', provider.configured ? 'Acceso de desarrollador configurado' : 'Configura el acceso una vez para tus apps.'));
      const authorize = button('Conectar ' + provider.name, async () => {
        authorize.disabled = true;
        try {
          const result = await api(prefix + provider.id + '/autorizar', 'POST', { app: socialApp.value });
          location.assign(result.url);
        } catch (error) { feedback(error.message, true); authorize.disabled = false; }
      });
      authorize.className = 'button primary';
      authorize.disabled = !provider.configured || !socialApp.value;
      card.append(authorize);
      const setup = element('details', 'setup-guide'); setup.append(element('summary', '', 'Configuración inicial'));
      const portal = element('a', 'text-link', 'Abrir panel de desarrollador ↗');
      portal.href = provider.portal; portal.target = '_blank'; portal.rel = 'noopener noreferrer'; setup.append(portal);
      const instructions = {
        instagram: 'En Meta añade Instagram API con Instagram Login. Usa una cuenta profesional. Postiz solicita instagram_business_basic, instagram_business_content_publish, instagram_business_manage_comments e instagram_business_manage_insights. Copia el ID y el secreto de Instagram.',
        facebook: 'En Meta configura Facebook Login para tus páginas. Postiz solicita pages_show_list, business_management, pages_manage_posts, pages_manage_engagement, pages_read_engagement y read_insights. Autoriza tu cuenta administradora y pasa la app a modo Activo: en Desarrollo, lo publicado solo lo ves tú.',
        tiktok: 'En TikTok Developers añade Login Kit y Content Posting API. Postiz solicita user.info.basic, user.info.profile, user.info.stats, video.list, video.upload y video.publish. Usa el modo Sandbox con tu cuenta en Target users y registra el retorno. Los vídeos llegarán a tu bandeja sin el texto: pégalo al terminar la publicación en TikTok.',
        youtube: 'En Google Cloud activa YouTube Data API v3 y YouTube Analytics API. Crea un cliente OAuth de tipo aplicación web. Registra el retorno. Usa el modo Personal o publica la app: en modo de prueba, el permiso caduca a los 7 días.',
      };
      setup.append(element('p', 'inline-hint', instructions[provider.id]));
      if (!usePostiz) setup.append(element('p', 'inline-hint', 'Permisos solicitados · ' + provider.scopes.join(', ')));
      const callbackLabel = element('label', '', 'URL de retorno');
      const callbackField = element('input'); callbackField.readOnly = true; callbackField.value = provider.callback;
      callbackLabel.append(callbackField); setup.append(callbackLabel);
      const copy = button('Copiar URL de retorno', async () => {
        try { await navigator.clipboard.writeText(provider.callback); feedback('URL de retorno copiada.'); }
        catch { callbackField.select(); feedback('URL seleccionada para copiar.'); }
      });
      setup.append(copy);
      const form = element('form'); form.autocomplete = 'off';
      for (const [name, title, type] of [['clientId', 'Identificador de la aplicación', 'text'], ['clientSecret', 'Secreto de la aplicación', 'password']]) {
        const label = element('label', '', title); const input = element('input');
        input.name = name; input.type = type; input.maxLength = name === 'clientId' ? 200 : 4000;
        input.required = name === 'clientId' || !provider.configured;
        if (name === 'clientId') input.value = provider.clientId;
        label.append(input); form.append(label);
      }
      const save = element('button', 'button secondary', 'Guardar acceso'); save.type = 'submit'; form.append(save);
      form.addEventListener('submit', async event => {
        event.preventDefault(); save.disabled = true;
        try {
          await api(prefix + provider.id + '/configurar', 'POST', Object.fromEntries(new FormData(form)));
          form.reset(); await loadConnections(); feedback('Acceso guardado. Elige la app y conecta el perfil.');
        } catch (error) { feedback(error.message, true); }
        finally { save.disabled = false; }
      });
      setup.append(form); card.append(setup); return card;
    }));
  }
  socialApp.addEventListener('change', () => {
    try { localStorage.setItem('terrace-social-app', socialApp.value); } catch {}
    renderDirectSocial();
  });
  const socialReturn = new URLSearchParams(location.search);
  if (socialReturn.has('social_error')) feedback(socialReturn.get('social_error'), true);
  else if (socialReturn.get('social') === 'connected') feedback('Acceso autorizado. Revisa los perfiles y su app en esta sección.');

  for (const id of ['buffer', 'google', 'openai', 'claude', 'runway']) {
    const form = $('#' + id + '-form');
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const submitter = form.querySelector('[type="submit"]');
      submitter.disabled = true;
      formMessage(form);
      try {
        const result = await api('/api/conexiones/' + id, 'POST', Object.fromEntries(new FormData(form)));
        form.reset();
        if (id === 'google') {
          location.assign(result.url);
          return;
        }
        await refresh();
        await loadConnections();
        feedback(id === 'buffer' ? 'Buffer conectado. Ya puedes seleccionar tus perfiles.' :
          id === 'runway' ? 'Runway conectado. Ya puedes crear clips.' : id === 'claude' ? 'Claude API configurada.' : 'OpenAI API configurada.');
        if (['openai', 'claude'].includes(id)) await loadAgentModels();
      } catch (error) {
        formMessage(form, error.message);
      } finally {
        submitter.disabled = false;
      }
    });
  }
  document.querySelectorAll('[data-disconnect]').forEach(node => node.addEventListener('click', async () => {
    node.disabled = true;
    try {
      await api('/api/conexiones/desconectar', 'POST', { provider: node.dataset.disconnect });
      await refresh();
      await loadConnections();
      feedback('Conexión quitada de este equipo.');
    } catch (error) {
      feedback(error.message, true);
    } finally {
      node.disabled = false;
    }
  }));
  $('[data-reload-connections]').addEventListener('click', () => loadConnections().catch(error => feedback(error.message, true)));

  const videoStatus = {
    UNKNOWN: 'Envío sin confirmar', PENDING: 'En cola', THROTTLED: 'En espera', RUNNING: 'Generando',
    SUCCEEDED: 'Listo', FAILED: 'Fallido', CANCELED: 'Cancelado',
  };
  const videoPending = video => ['PENDING', 'THROTTLED', 'RUNNING'].includes(video.status);

  function renderVideos() {
    videoForm.querySelector('[type="submit"]').disabled = !connections?.runway || videoBusy;
    const setup = $('#video-setup');
    setup.replaceChildren();
    if (connections && !connections.runway) {
      const link = element('a', 'text-link', 'Conectar Runway →');
      link.href = '#conexiones';
      link.addEventListener('click', () => connectionTab('video'));
      setup.append(link);
    }
    const rows = videoHistory.map(video => {
      const row = element('article', 'publication-entry');
      row.append(element('h3', '', video.prompt.slice(0, 100)),
        element('p', 'inline-hint', dates.format(new Date(video.date))),
        element('span', 'badge ' + (video.status === 'SUCCEEDED' ? 'ready' : 'pending'), videoStatus[video.status]));
      if (video.status === 'UNKNOWN') row.append(element('p', 'inline-hint', 'Comprueba si el clip aparece en Runway antes de volver a generarlo.'));
      if (video.status === 'SUCCEEDED' && connections?.runway) {
        const download = element('a', 'button secondary', 'Descargar MP4');
        download.href = '/api/videos/descargar?id=' + encodeURIComponent(video.id);
        download.download = '';
        row.append(download);
      }
      return row;
    });
    $('#video-list').replaceChildren(...(rows.length ? rows : [element('p', 'empty', 'Los clips que generes aparecerán aquí.')]));
  }

  function scheduleVideo() {
    clearTimeout(videoTimer);
    const pending = videoHistory.find(videoPending);
    if (!pending || location.hash !== '#video' || !connections?.runway) return;
    videoTimer = setTimeout(async () => {
      try {
        const result = await api('/api/videos/actualizar', 'POST', { id: pending.id });
        videoHistory = videoHistory.map(item => item.id === result.id ? result : item);
        renderVideos();
        scheduleVideo();
      } catch (error) {
        if (videoBusy) scheduleVideo();
        else {
          formMessage(videoForm, error.message);
          const retry = button('Volver a consultar estado', () => {
            formMessage(videoForm);
            renderVideos();
            scheduleVideo();
          });
          $('#video-setup').append(retry);
        }
      }
    }, 5_000);
  }

  async function loadVideos() {
    videoHistory = await api('/api/videos');
    renderVideos();
    scheduleVideo();
  }

  videoForm.addEventListener('input', () => {
    videoId = crypto.randomUUID();
    formMessage(videoForm);
  });
  videoForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (videoBusy || !connections?.runway) return;
    videoBusy = true;
    clearTimeout(videoTimer);
    renderVideos();
    formMessage(videoForm);
    try {
      const result = await api('/api/videos', 'POST', { id: videoId, ...Object.fromEntries(new FormData(videoForm)) });
      if (result.status === 'UNKNOWN') throw new Error('Comprueba esta solicitud en Runway antes de repetirla.');
      videoForm.reset();
      videoId = crypto.randomUUID();
      await loadVideos();
    } catch (error) {
      formMessage(videoForm, error.message);
      await loadVideos().catch(() => {});
    } finally {
      videoBusy = false;
      renderVideos();
    }
  });
  window.addEventListener('hashchange', () => {
    if (location.hash === '#video') loadVideos().catch(error => formMessage(videoForm, error.message));
    else clearTimeout(videoTimer);
  });

  function channelIdentity(channel, detail) {
    const identity = element('span', 'channel-identity');
    const copy = element('span', 'channel-name');
    const platform = networks[channel.service] || channel.service;
    copy.append(element('strong', '', channel.name), element('small', '', detail ? `${platform} · ${detail}` : platform));
    identity.append(networkIcon(channel.service), copy);
    return identity;
  }

  function renderChannelPicker() {
    const picker = $('#publication-channels');
    const checked = new Set(selectedChannels);
    const targetApp = postForm.elements.app.value;
    const options = channels.filter(channel => channel.canPublish &&
      (!channel.assignmentRequired || targetApp === 'ecosistema' || channel.apps?.includes(targetApp))).map(channel => {
      const label = element('label', 'channel-option check-label');
      const input = element('input');
      input.type = 'checkbox';
      input.name = 'channel';
      input.value = channel.id;
      input.checked = checked.has(channel.id);
      label.append(input, channelIdentity(channel));
      return label;
    });
    picker.replaceChildren(...(options.length ? options : [element('p', 'empty', connections?.buffer
      ? 'No hay perfiles habilitados. Vincúlalos o revisa sus permisos en Buffer y pulsa Actualizar perfiles.'
      : 'Autoriza los perfiles de esta app desde Conexiones.')]));
    renderPreview();
  }

  const preparedPost = () => preparedPosts.find(post => post.id === postForm.elements.prepared.value);

  function renderPrepared() {
    const field = postForm.elements.prepared, current = field.value || restoredPrepared;
    const when = new Intl.DateTimeFormat('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const groups = new Map();
    for (const post of preparedPosts) {
      const option = element('option', '', [when.format(new Date(post.date)), networks[post.service] || post.service,
        `${post.piece} ${post.ratio}${post.order ? ` (${post.order})` : ''}`, post.sent ? 'ya enviado' : post.problem ? 'no disponible' : ''].filter(Boolean).join(' · '));
      option.value = post.id;
      option.disabled = Boolean(post.problem);
      if (!groups.has(post.app)) {
        const group = element('optgroup'); group.label = (apps[post.app] || [post.app])[0]; groups.set(post.app, group);
      }
      groups.get(post.app).append(option);
    }
    field.replaceChildren(field.options[0], ...groups.values());
    field.value = preparedPosts.some(post => post.id === current && !post.problem) ? current : '';
    restoredPrepared = '';
    $('#prepared-field').hidden = !preparedPosts.length;
    renderPreview();
  }

  function applyPrepared() {
    const post = preparedPost();
    if (!post) return;
    const date = new Date(post.date), fields = postForm.elements;
    for (const field of ['app', 'text', 'mediaType', 'placement', 'title', 'privacy', 'kids']) fields[field].value = post[field];
    fields.ai.checked = post.ai;
    fields.mediaUrl.value = fields.mediaUrls.value = '';
    fields.mode.querySelector('[value="scheduled"]').disabled = false;
    fields.mode.value = 'scheduled';
    fields.scheduledAt.value = new Date(date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    selectedChannels = channels.filter(channel => channel.provider === 'postiz' && channel.canPublish &&
      channel.service === post.service && channel.apps?.includes(post.app)).map(channel => channel.id);
    renderChannelPicker();
  }

  function mediaLines(value) {
    return String(value || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  }

  function renderPreview() {
    const data = new FormData(postForm);
    const mediaType = data.get('mediaType');
    const selected = new Set(data.getAll('channel'));
    const chosen = channels.filter(item => selected.has(item.id));
    const services = chosen.map(item => item.service);
    const prepared = preparedPost();
    const direct = chosen.some(item => item.provider === 'direct');
    // Un envío preparado conserva su fecha aunque todavía no haya perfil: si no, al marcarlo saldría «Ahora».
    const allPostiz = (chosen.length > 0 || prepared) && chosen.every(item => item.provider === 'postiz');
    const bufferQueue = postForm.elements.mode.querySelector('[value="addToQueue"]');
    bufferQueue.disabled = direct || chosen.some(item => item.provider === 'postiz');
    postForm.elements.mode.querySelector('[value="scheduled"]').disabled = !allPostiz;
    if ((bufferQueue.disabled && postForm.elements.mode.value === 'addToQueue') || (!allPostiz && postForm.elements.mode.value === 'scheduled')) postForm.elements.mode.value = 'shareNow';
    $('#publication-schedule').hidden = postForm.elements.mode.value !== 'scheduled';
    postForm.elements.scheduledAt.required = postForm.elements.mode.value === 'scheduled';
    const youtube = services.includes('youtube');
    const tiktokPhoto = mediaType === 'image' && services.includes('tiktok');
    const ai = (mediaType === 'video' && ['youtube', 'tiktok', 'instagram'].some(id => services.includes(id))) ||
      (['image', 'carousel'].includes(mediaType) && services.includes('instagram'));
    const single = ['image', 'video'].includes(mediaType) && !prepared;
    const listField = mediaType === 'carousel' && !prepared;
    $('#media-field').hidden = !single;
    postForm.elements.mediaUrl.disabled = !single;
    postForm.elements.mediaUrl.required = single;
    $('#media-list-field').hidden = !listField;
    postForm.elements.mediaUrls.disabled = !listField;
    postForm.elements.mediaUrls.required = listField;
    const placementField = prepared ? prepared.service !== 'instagram' || mediaType === 'carousel' : !single || !services.includes('instagram');
    $('#instagram-placement-field').hidden = placementField;
    if (placementField) postForm.elements.placement.value = 'feed';
    const note = $('#prepared-note');
    note.hidden = !prepared;
    if (prepared) note.textContent = [`Archivos de este equipo: ${prepared.files.join(', ')}.`,
      prepared.sent && 'Este envío ya consta en el historial.',
      ['instagram', 'tiktok'].includes(prepared.service) && prepared.link && `El enlace no se puede pulsar en ${networks[prepared.service]}: ponlo en la bio (${prepared.link}).`,
      !chosen.length && `Conecta y asigna el perfil de ${networks[prepared.service] || prepared.service} de esta app en Conexiones, con Postiz.`].filter(Boolean).join(' ');
    const inbox = chosen.some(item => ['direct', 'postiz'].includes(item.provider) && item.service === 'tiktok');
    const directYoutube = chosen.some(item => ['direct', 'postiz'].includes(item.provider) && item.service === 'youtube');
    $('#network-options').hidden = !youtube && !tiktokPhoto && !ai && !inbox;
    $('#direct-youtube-privacy').hidden = !directYoutube;
    postForm.elements.privacy.required = directYoutube;
    $('#direct-tiktok-note').hidden = !inbox;
    $('#publication-title-field').hidden = !youtube && !tiktokPhoto;
    postForm.elements.title.required = youtube || tiktokPhoto;
    $('#publication-kids-field').hidden = !youtube;
    postForm.elements.kids.required = youtube;
    $('#publication-ai-field').hidden = !ai;
    $('#preview-app').textContent = (apps[data.get('app')] || apps.ecosistema)[0];
    const destinations = $('#preview-destinations');
    destinations.hidden = !services.length;
    destinations.replaceChildren(...[...new Set(services)].map(service => {
      const chip = element('span', '', networks[service] || service);
      chip.prepend(networkIcon(service));
      return chip;
    }));
    $('#preview-copy').textContent = data.get('text').trim() || 'Tu texto aparecerá aquí.';
    $('#preview-media').hidden = mediaType === 'none';
    const listed = prepared ? prepared.files : mediaLines(postForm.elements.mediaUrls.value);
    const story = postForm.elements.placement.value === 'story' ? 'Story · ' : '';
    $('#preview-media').textContent = mediaType === 'carousel'
      ? `Carrusel · ${listed.length === 1 ? '1 imagen' : listed.length + ' imágenes'}${listed.length ? '' : ' pendientes de adjuntar'}`
      : `${story}${mediaType === 'video' ? 'Vídeo' : 'Imagen'} · ${prepared ? prepared.files.join(', ') : postForm.elements.mediaUrl.value.trim() || 'Pendiente de adjuntar'}`;
    postForm.querySelector('[type="submit"]').disabled = !services.length || posting;
  }
  postForm.addEventListener('input', event => {
    // Cambiar la app, el formato o el lugar deja de ser el envío aprobado: se vuelve al formulario manual.
    if (event.target.name === 'prepared') applyPrepared();
    else if (['app', 'mediaType', 'placement'].includes(event.target.name)) postForm.elements.prepared.value = '';
    if (event.target.name === 'app') { selectedChannels = []; renderChannelPicker(); }
    publicationId = crypto.randomUUID();
    const values = new FormData(postForm);
    if (event.target.name === 'channel') selectedChannels = values.getAll('channel');
    try {
      sessionStorage.setItem(draftKey, JSON.stringify({ id: publicationId, channels: selectedChannels, fields: {
        ...Object.fromEntries(values), mediaUrl: postForm.elements.mediaUrl.value, mediaUrls: postForm.elements.mediaUrls.value,
      } }));
    } catch {
      // The editor still works without session storage.
    }
    formMessage(postForm);
    renderPreview();
  });
  postForm.addEventListener('submit', event => {
    event.preventDefault();
    const values = new FormData(postForm);
    const chosen = channels.filter(channel => values.getAll('channel').includes(channel.id));
    const data = Object.fromEntries(values);
    if (data.mode === 'scheduled' && data.scheduledAt) data.scheduledAt = new Date(data.scheduledAt).toISOString();
    const { mediaType, text, mode } = data;
    const prepared = preparedPost();
    const images = mediaType !== 'carousel' ? [] : prepared ? prepared.files : mediaLines(data.mediaUrls);
    const story = data.placement === 'story';
    const problem = !chosen.length ? 'Elige al menos un perfil.'
      : prepared && chosen.some(item => item.provider !== 'postiz' || item.service !== prepared.service)
        ? `Este envío preparado es para ${networks[prepared.service] || prepared.service} mediante Postiz.`
      : mediaType === 'carousel' && chosen.some(item => item.provider !== 'postiz' || !['instagram', 'facebook'].includes(item.service))
        ? 'Los carruseles se envían a Instagram y Facebook mediante Postiz.'
      : mediaType === 'carousel' && (images.length < 2 || images.length > 10) ? 'Un carrusel lleva de 2 a 10 imágenes, una URL por línea.'
      : story && chosen.some(item => item.provider !== 'postiz' || item.service !== 'instagram') ? 'Las stories se envían solo a Instagram mediante Postiz.'
      : !text.trim() && mediaType === 'none' ? 'Escribe el texto o añade un archivo.'
      : chosen.some(item => item.service === 'youtube') && mediaType !== 'video' ? 'YouTube necesita un vídeo.'
      : chosen.some(item => ['instagram', 'tiktok'].includes(item.service)) && mediaType === 'none' ? 'Instagram y TikTok necesitan una imagen o un vídeo.'
      : mode === 'addToQueue' && chosen.some(item => item.isQueuePaused) ? 'Alguno de los perfiles seleccionados tiene la cola pausada en Buffer.' : '';
    if (problem) return formMessage(postForm, problem);
    pendingPost = { id: publicationId, ...data, appId: data.app, app: (apps[data.app] || apps.ecosistema)[0], channels: chosen.map(item => item.id), ai: values.has('ai'),
      ...(mediaType === 'carousel' && !prepared ? { mediaUrls: images } : {}), ...(prepared?.sent ? { repeat: true } : {}) };
    $('#publish-confirm-copy').textContent = `${mode === 'shareNow' ? 'Solicitar envío ahora' : mode === 'scheduled' ? 'Programar para ' + new Date(data.scheduledAt).toLocaleString('es-ES') : 'Añadir a la cola de Buffer'} en ${chosen.map(item => `${item.name} (${networks[item.service] || item.service})`).join(', ')}.` +
      (chosen.some(item => ['direct', 'postiz'].includes(item.provider) && item.service === 'tiktok') ? ' TikTok recibirá un borrador para terminar allí.' : '') +
      (mediaType === 'carousel' ? ` Carrusel de ${images.length} imágenes en este orden.` : '') + (story ? ' Se publicará como story de Instagram.' : '') +
      (prepared ? ` Se subirá desde este equipo: ${prepared.files.join(', ')}.` : '') + (prepared?.sent ? ' Atención: este envío ya consta en el historial y se repetirá.' : '');
    formMessage(confirmForm);
    $('#publish-dialog').showModal();
  });

  function renderPublications() {
    $('#publication-history').replaceChildren(...(publicationHistory.length ? publicationHistory.map(post => {
      const item = element('article', 'publication-entry');
      item.append(element('h3', '', post.text.slice(0, 120) || 'Publicación multimedia'),
        element('p', 'item-meta', `${dates.format(new Date(post.date))} · ${post.app || 'Educame'}`));
      for (const result of post.results) {
        const row = element('p', 'publication-result');
        const label = publishStatus[result.providerStatus] || (result.status === 'recibida' ? 'Envío recibido' : result.status === 'rechazada' ? 'Rechazada' : 'Estado sin confirmar');
        row.append(channelIdentity(result),
          element('span', `badge ${result.providerStatus === 'error' || result.status === 'rechazada' ? 'error' : result.status === 'recibida' ? 'ready' : 'pending'}`, label));
        if (result.message) row.append(element('small', 'inline-hint', result.message));
        if (result.status === 'sin confirmar') row.append(element('small', 'inline-hint', 'Comprueba el envío en su proveedor antes de repetirlo.'));
        item.append(row);
      }
      if (post.results.some(result => result.id && !['sent', 'error'].includes(result.providerStatus))) {
        const update = button('Actualizar estado', async () => {
          update.disabled = true;
          try {
            const latest = await api('/api/publicaciones/actualizar', 'POST', { id: post.id });
            publicationHistory = publicationHistory.map(item => item.id === latest.id ? latest : item);
            renderPublications();
          } catch (error) {
            feedback(error.message, true);
          } finally {
            update.disabled = false;
          }
        });
        item.append(update);
      }
      return item;
    }) : [element('p', 'empty', 'Aquí aparecerán los resultados por perfil cuando hagas tu primer envío.')]));
  }

  async function loadPublications() {
    publicationHistory = await api('/api/publicaciones');
    preparedPosts = await api('/api/publicaciones/preparadas').catch(() => []);
    renderPrepared();
    renderPublications();
    renderLocal();
  }
  confirmForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (!pendingPost || posting) return;
    posting = true;
    const dialog = $('#publish-dialog');
    const controls = [...confirmForm.querySelectorAll('button')];
    controls.forEach(node => { node.disabled = true; });
    formMessage(confirmForm);
    renderPreview();
    try {
      const result = await api('/api/publicaciones', 'POST', pendingPost);
      await loadPublications();
      dialog.close();
      const accepted = result.results.filter(row => row.status === 'recibida').length;
      if (accepted === result.results.length) {
        postForm.reset();
        selectedChannels = [];
        publicationId = crypto.randomUUID();
        try { sessionStorage.removeItem(draftKey); } catch {}
      }
      feedback(`Envío recibido en ${accepted} de ${result.results.length} destinos. Consulta el estado de cada perfil en el historial.`, accepted < result.results.length);
    } catch (error) {
      formMessage(confirmForm, error.message);
    } finally {
      posting = false;
      controls.forEach(node => { node.disabled = false; });
      renderPreview();
    }
  });
  $('#publish-dialog').addEventListener('cancel', event => { if (posting) event.preventDefault(); });

  function renderStatsFilters() {
    fillSelect(socialForm.elements.channel, channels.filter(channel => channel.insights)
      .map(channel => [channel.id, `${channel.name} · ${networks[channel.service] || channel.service}`]), 'Elige un perfil');
    for (const [form, field] of [[searchForm, 'property'], [socialForm, 'channel']]) {
      const hint = form === searchForm ? $('#search-setup') : $('#social-setup');
      const provider = form === searchForm ? 'google' : 'buffer';
      form.querySelector('[type="submit"]').disabled = form.elements[field].options.length < 2 || form.dataset.loading === 'true';
      hint.replaceChildren();
      if (!connections?.[provider] && !(form === socialForm && postizSocial?.connected)) {
        const link = element('a', 'text-link', 'Configurar en Conexiones →');
        link.href = '#conexiones';
        link.addEventListener('click', () => connectionTab(provider === 'google' ? 'stats' : 'redes'));
        hint.append(link);
      } else if (form.elements[field].options.length < 2) {
        hint.textContent = form === searchForm ? 'La cuenta no tiene propiedades verificadas.' : 'No hay perfiles con acceso a estadísticas.';
      }
    }
  }

  function metric(name, value) {
    const node = element('div', 'stat-tile');
    node.append(element('span', '', name), element('strong', '', value));
    return node;
  }

  function metricGrid(metrics) {
    const grid = element('div', 'stat-metrics');
    grid.append(...metrics);
    return grid;
  }

  function searchTable(title, rows, firstLabel) {
    const block = element('section', 'search-table');
    block.append(element('h3', '', title));
    if (!rows.length) {
      block.append(element('p', 'inline-hint', 'No hay datos para esta selección.'));
      return block;
    }
    const table = element('table');
    const head = table.createTHead().insertRow();
    for (const label of [firstLabel, 'Clics', 'Impresiones']) {
      const cell = element('th', '', label);
      cell.scope = 'col';
      head.append(cell);
    }
    const body = table.createTBody();
    for (const row of rows) {
      const tr = body.insertRow();
      tr.insertCell().textContent = row.keys[0];
      tr.insertCell().textContent = number.format(row.clicks);
      tr.insertCell().textContent = number.format(row.impressions);
    }
    block.append(table);
    return block;
  }

  function chart(trend) {
    const block = element('section', 'trend-chart');
    block.append(element('h3', '', 'Clics por día'));
    const chartBody = element('div', 'chart-bars');
    chartBody.setAttribute('aria-hidden', 'true');
    const max = Math.max(1, ...trend.map(row => row.clicks));
    for (const row of trend) {
      const meter = element('progress');
      meter.max = max;
      meter.value = row.clicks;
      meter.title = `${row.keys[0]} · ${number.format(row.clicks)} clics`;
      chartBody.append(meter);
    }
    const detail = element('details');
    detail.append(element('summary', '', 'Ver los datos por día'), searchTable('Serie diaria', trend, 'Fecha'));
    block.append(chartBody, detail);
    return block;
  }

  function renderSearch(result) {
    const { total, trend, searches, pages, startDate, endDate } = result;
    const panel = $('#search-results');
    panel.replaceChildren(element('p', 'inline-hint', `${startDate} a ${endDate} · Datos definitivos de búsqueda web`));
    if (!total) {
      panel.append(element('p', 'empty', 'Google no devolvió datos para este periodo y esta selección.'));
      return;
    }
    const tables = element('div', 'search-tables');
    tables.append(searchTable('Consultas principales', searches, 'Consulta'), searchTable('Páginas principales', pages, 'Página'));
    panel.append(metricGrid([
      metric('Clics', number.format(total.clicks)), metric('Impresiones', number.format(total.impressions)),
      metric('CTR', percent.format(total.ctr)), metric('Posición media', number.format(total.position)),
    ]), chart(trend), tables);
  }

  function renderSocial(result) {
    const panel = $('#social-results');
    if (result.provider === 'postiz') {
      panel.replaceChildren();
      for (const series of result.series || []) {
        const block = element('section', 'search-table'); block.append(element('h3', '', series.label));
        const table = element('table'); const header = table.createTHead().insertRow();
        for (const name of ['Fecha', 'Valor']) header.append(element('th', '', name));
        for (const row of series.data || []) { const tr = table.insertRow(); tr.insertCell().textContent = row.date; tr.insertCell().textContent = row.total; }
        block.append(table); panel.append(block);
      }
      if (!panel.childNodes.length) panel.append(element('p', 'empty', 'Esta red todavía no ha devuelto métricas para el periodo.'));
      return;
    }
    panel.replaceChildren(element('p', 'inline-hint', `${result.startDate} a ${result.endDate} · ${result.metricsUpdatedAt
      ? 'Actualizado el ' + dates.format(new Date(result.metricsUpdatedAt))
      : 'Sin publicaciones con métricas en este periodo'}`));
    panel.append(metricGrid(result.metrics.map(item => metric(item.name, `${number.format(item.value)}${item.unit === 'percentage' ? ' %' : ''}`))));
  }

  async function runStats(form, endpoint, panel, render, payload) {
    if (form.dataset.loading === 'true') return;
    const submitter = form.querySelector('[type="submit"]');
    form.dataset.loading = 'true';
    const controls = [...form.querySelectorAll('select')];
    controls.forEach(node => { node.disabled = true; });
    submitter.disabled = true;
    panel.replaceChildren(element('p', 'inline-hint', 'Consultando datos…'));
    try {
      render(await api(endpoint, 'POST', payload));
    } catch (error) {
      panel.replaceChildren(element('p', 'form-message', error.message));
    } finally {
      form.dataset.loading = 'false';
      controls.forEach(node => { node.disabled = false; });
      submitter.disabled = false;
    }
  }
  searchForm.addEventListener('submit', event => {
    event.preventDefault();
    const { app, ...data } = Object.fromEntries(new FormData(searchForm));
    const route = apps[app][4];
    runStats(searchForm, '/api/estadisticas/busqueda', $('#search-results'), renderSearch,
      { ...data, pagePattern: route ? '^https?://(?:www\\.)?educame\\.tech/(?:' + route + ')(?:[/?#]|$)' : '' });
  });
  socialForm.addEventListener('submit', event => {
    event.preventDefault();
    runStats(socialForm, '/api/estadisticas/redes', $('#social-results'), renderSocial, Object.fromEntries(new FormData(socialForm)));
  });
  document.querySelectorAll('[data-stat]').forEach(tab => tab.addEventListener('click', () => {
    document.querySelectorAll('[data-stat]').forEach(node => node.setAttribute('aria-pressed', String(node === tab)));
    document.querySelectorAll('[data-stat-panel]').forEach(node => { node.hidden = node.dataset.statPanel !== tab.dataset.stat; });
  }));

  function renderLocal() {
    const state = getState();
    if (!state) return;
    const real = state.history.filter(item => item.mode === 'real');
    $('#local-metrics').replaceChildren(
      metric('Entregas de agentes', number.format(real.filter(item => item.status === 'borrador').length)),
      metric('Simulaciones', number.format(state.history.filter(item => item.mode === 'prueba').length)),
      metric('Envíos a redes', number.format(publicationHistory.length)),
    );
  }

  const callback = new URLSearchParams(location.search).get('google');
  if (callback) {
    connectionTab('stats');
    history.replaceState(null, '', location.pathname + location.hash);
    feedback(callback === 'conectado' ? 'Search Console autorizado. Ya puedes consultar tus propiedades.' :
      'Google no completó la conexión. Revisa la URL de retorno, la API y los permisos e inténtalo de nuevo.', callback !== 'conectado');
  }
  renderTeam();
  if (agentForm.elements.engine.value !== 'codex') loadAgentModels();
  renderPreview();
  Promise.all([loadConnections(), loadPublications(), checkCodex(), loadVideos()]).catch(error => feedback(error.message, true));

  return {
    openComposer,
    codexStatus: () => codex,
    refreshAgents() {
      for (const id of selectedAgents) if (!agents[id]) selectedAgents.delete(id);
      if (!selectedAgents.size && agents.codex && agentForm.elements.objective.value.trim()) selectedAgents.add('codex');
      $('#team-picker').replaceChildren(...Object.entries(agents).map(([id, profile]) => agentCard(id, profile)));
    },
    selectAgent(id) {
      selectedAgents.clear();
      selectedAgents.add(id);
      persistComposer();
      formMessage(agentForm);
      renderTeam();
      openComposer();
    },
    prepareFollowUp(delivery, note = '') {
      if ((agentForm.elements.objective.value.trim() || agentForm.elements.context.value.trim()) &&
          !window.confirm('¿Sustituir el borrador de encargo que estás preparando?')) return false;
      selectedAgents.clear();
      selectedAgents.add(Object.hasOwn(agents, delivery.agente) ? delivery.agente : 'codex');
      agentForm.elements.app.value = Object.hasOwn(apps, delivery.app) ? delivery.app : 'ecosistema';
      agentForm.elements.app.dispatchEvent(new Event('change'));
      agentForm.elements.objective.value = note.trim();
      agentForm.elements.sources.value = (delivery.fuentes || []).join('\n');
      agentForm.elements.context.value = [
        'Entrega de referencia\n' + delivery.key,
        'Encargo anterior\n' + delivery.encargo,
        delivery.implementation?.verified && 'Revisión anterior de referencia\n' + delivery.implementation.commit,
        'Resultado anterior\n' + (delivery.draft?.entrega || delivery.error || 'Sin entrega registrada.').slice(0, 3500),
        delivery.contexto && 'Contexto anterior\n' + delivery.contexto.slice(0, 1500),
      ].filter(Boolean).join('\n\n').slice(0, 7500);
      agentForm.elements.context.closest('details').open = true;
      formMessage(agentForm);
      persistComposer();
      location.hash = 'agentes/nuevo';
      renderTeam();
      requestAnimationFrame(() => agentForm.elements.objective.focus());
      return true;
    },
    prepareIdea(app, idea) {
      selectedAgents.clear();
      selectedAgents.add(idea.agente);
      agentForm.elements.app.value = Object.hasOwn(apps, app) ? app : 'ecosistema';
      agentForm.elements.app.dispatchEvent(new Event('change'));
      agentForm.elements.objective.value = `Adapta esta idea a Educame. ${idea.titulo}\n${idea.propuesta}`.slice(0, 2000);
      const links = idea.fuentes.slice(0, 3).join('\n');
      agentForm.elements.context.value = [idea.beneficio, `Comprobación: ${idea.prueba}`, links && `Enlaces de referencia\n${links}`].filter(Boolean).join('\n\n').slice(0, 7500);
      agentForm.elements.context.closest('details').open = true;
      if (idea.agente === 'juegos') {
        agentForm.elements.gameWork.value = 'Crear y mejorar';
        agentForm.elements.gameCount.value = '1';
      }
      formMessage(agentForm);
      persistComposer();
      location.hash = 'agentes/nuevo';
      renderTeam();
      requestAnimationFrame(() => agentForm.elements.objective.focus());
    },
    render() {
      renderTeam();
      renderLocal();
      if (connections) {
        const configured = Boolean(getState()?.apiReady);
        connectionBadge('openai', configured ? 'Configurado' : 'Por configurar', configured);
        $('#openai-form').hidden = configured;
      }
    },
    preparePost(text) {
      if (posting) return;
      if (postForm.elements.text.value.trim() && !window.confirm('¿Sustituir el texto que estás preparando?')) return;
      postForm.elements.text.value = text.slice(0, 5000);
      postForm.elements.text.dispatchEvent(new Event('input', { bubbles: true }));
      location.hash = 'publicar';
    },
  };
}
