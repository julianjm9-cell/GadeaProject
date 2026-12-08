import { appLogo } from './workspace.js';
import { icon } from './icons.js';
const areas = [['app', 'App'], ['landing', 'Landing'], ['redes', 'Redes sociales']];
const labels = { publica: 'Pública', privada: 'Privada', pausada: 'Pausada' };
export function setupAppCatalog({ api, element: el, button, feedback, getState }) {
  const root = document.getElementById('app-management'), dialog = document.getElementById('app-editor'), body = document.getElementById('app-editor-body');
  let catalog, live = false, saving = false, loading, connectionIssue, pendingConnection;
  let paused = [];
  const connectDialog = document.getElementById('apps-admin-connect'), connectForm = document.getElementById('apps-admin-connect-form');
  const connectError = connectForm.querySelector('.form-message'), connectSubmit = connectForm.querySelector('[type=submit]');
  function connectionMessage(error) {
    return error?.status === 404 ? 'El servidor necesita la actualización de Hostinger para gestionar estas apps.' :
      error?.status === 403 ? 'Esta cuenta necesita permisos de administración de Educame.' :
      error?.status && error.status !== 401 ? error.message : 'Conecta administración para gestionar el acceso de tus apps. Los usuarios se gestionan en el dashboard online.';
  }
  function acceptCatalog(data) {
    if (!Array.isArray(data?.apps) || !Number.isInteger(data.revision)) throw Object.assign(new Error('El servidor no devolvió un catálogo válido.'), { status: 502 });
    if (!catalog || data.revision >= catalog.revision) catalog = data;
    live = true; connectionIssue = null;
  }
  function connect(label, action) {
    pendingConnection = { label, action };
    document.getElementById('apps-admin-connect-copy').textContent = label + '. Entra con tu cuenta administradora de Educame; tu conexión de Codex es independiente.';
    connectError.hidden = true;
    if (!connectDialog.open) connectDialog.showModal();
    connectForm.elements.identifier.focus();
  }
  async function connectedAction(label, action) {
    if (!live) { connect(label, action); return; }
    try { await action(); }
    catch (error) {
      if ([401, 403].includes(error.status)) { live = false; connectionIssue = error; render(); connect(label, action); }
      else feedback(error.message, true);
    }
  }
  const cancelConnection = () => { if (!connectSubmit.disabled) connectDialog.close(); };
  connectDialog.querySelector('.icon-button').addEventListener('click', cancelConnection);
  connectForm.querySelector('[data-cancel-admin]').addEventListener('click', cancelConnection);
  connectDialog.addEventListener('cancel', event => { if (connectSubmit.disabled) event.preventDefault(); });
  connectDialog.addEventListener('close', () => { pendingConnection = null; connectForm.elements.password.value = ''; });
  connectForm.addEventListener('submit', async event => {
    event.preventDefault(); if (connectSubmit.disabled) return;
    const request = pendingConnection, credentials = Object.fromEntries(new FormData(connectForm));
    connectForm.elements.password.value = ''; connectSubmit.disabled = true; connectError.hidden = true;
    try {
      await api('/api/operacion/admin/login', 'POST', credentials);
      acceptCatalog(await api('/api/operacion/admin/apps')); render();
      pendingConnection = null; connectDialog.close();
      if (request) await request.action();
    } catch (error) {
      connectionIssue = error; connectError.textContent = error.status === 401 ? 'No se ha podido entrar. Revisa el usuario y la contraseña de administración.' : connectionMessage(error); connectError.hidden = false;
    } finally { connectSubmit.disabled = false; }
  });
  function heading(title) { document.getElementById('app-editor-title').textContent = title; body.replaceChildren(); if (!dialog.open) dialog.showModal(); }
  const field = (form, title, name, value = '', multiline = false) => { const label = el('label', '', title), input = el(multiline ? 'textarea' : 'input'); input.name = name; input.value = value; if (multiline) input.rows = 3; label.append(input); form.append(label); return input; };
  async function load() {
    if (loading) return loading;
    loading = (async () => {
      if (!catalog) catalog = await api('/api/apps/catalogo');
      try { acceptCatalog(await api('/api/operacion/admin/apps')); }
      catch (error) { live = false; connectionIssue = error; }
      if (!live) try { paused = (await api('/api/apps/estado')).paused || []; } catch {}
      render();
    })().catch(error => feedback(error.message, true)).finally(() => { loading = null; });
    return loading;
  }
  async function save(path, data) {
    if (saving) return;
    saving = true; root.querySelectorAll('button').forEach(node => { node.disabled = true; });
    try {
      const result = await api('/api/operacion/admin/' + path, 'POST', data);
      acceptCatalog(result);
      if (data.access_password && !result.apps.find(app => app.id === data.id)?.password_protected) throw Error('Actualiza Hostinger para activar la contraseña de acceso.');
      render(); return catalog;
    }
    catch (error) { feedback(error.message, true); await load(); throw error; }
    finally { saving = false; render(); }
  }
  // Apps: lista de apps a la izquierda y la ficha de la elegida a la derecha (#apps/{id}).
  // La acción principal es pedir un cambio; acceso, contenido y usuarios quedan en la misma ficha.
  const selectedKey = 'terrace-apps-selected';
  const routeApp = () => /^#apps\/([a-z][a-z0-9-]{1,48})$/.exec(location.hash)?.[1];
  function selectedApp() {
    let saved; try { saved = localStorage.getItem(selectedKey); } catch {}
    return catalog.apps.find(app => app.id === routeApp()) || catalog.apps.find(app => app.id === saved) || catalog.apps[0];
  }
  const accessCopy = {
    publica: 'Cualquiera puede entrar desde su dirección.',
    privada: 'Solo entran las cuentas autorizadas.',
    pausada: 'Nadie puede entrar. El contenido, las cuentas y el progreso se conservan.',
  };
  const accessLine = app => !live ? (paused.includes(app.product) ? 'En pausa' : '') :
    labels[app.state] + (app.state === 'privada' ? app.password_protected ? ' · Con contraseña' : ' · Cuentas autorizadas' : '');
  function mark(app, size = 'small') {
    const tile = el('span', 'apps-mark apps-mark-' + size); tile.dataset.mark = app.id;
    const logo = appLogo(app.id);
    tile.append(logo || el('span', '', app.id === 'gadeos' ? 'G' : app.name.slice(0, 1)));
    return tile;
  }
  // Trabajo de la app según la cola: una fila por encargo (sus iteraciones automáticas cuentan como el mismo).
  function work(app) {
    const state = getState?.(); if (!state) return [];
    const auto = state.autopilot || {}, rows = new Map();
    // Entregas terminadas (historial) y trabajos en marcha (cola). La iteración más reciente da el estado; la primera, el título.
    const entries = [...(state.history || []).map(item => ({ id: item.id, app: item.app, status: item.status, encargo: item.encargo, at: item.finishedAt })),
      ...(state.batches || []).flatMap(batch => (batch.tasks || []).map(task => ({ id: task.id, app: task.app, status: batch.jobs?.[task.id]?.status,
        encargo: task.encargo, at: batch.jobs?.[task.id]?.startedAt || batch.createdAt || auto.tasks?.[task.id]?.at })))];
    const titles = Object.fromEntries(entries.map(item => [item.id, item.encargo]));
    for (const item of entries) {
      if (item.app !== app.id || !item.status || item.status === 'cancelado') continue;
      const root = auto.tasks?.[item.id]?.root || item.id, at = Date.parse(item.at || 0) || 0, previous = rows.get(root);
      const rank = ['en curso', 'en cola'].includes(item.status) ? 1 : 0;
      if (previous && (previous.rank > rank || (previous.rank === rank && previous.at >= at))) continue;
      const upload = state.automaticUploads?.[item.id]?.state;
      const status = auto.questions?.[item.id] ? ['Necesita tu respuesta', 'attention'] :
        upload === 'published' ? ['En GitHub', 'done'] :
        item.status === 'en curso' ? ['En curso', 'working'] : item.status === 'en cola' ? ['En cola', 'queued'] :
        item.status === 'completado' ? ['Completado', 'done'] : item.status === 'borrador' ? (Date.now() - at < 6 * 3600_000 ? ['Mejorándose solo', 'working'] : ['Sin terminar', 'attention']) : null;
      if (!status) continue;
      rows.set(root, { at, rank, title: String(titles[root] || item.encargo || 'Encargo').replace(/\s+/g, ' ').slice(0, 140), status });
    }
    return [...rows.values()].sort((a, b) => b.at - a.at).slice(0, 5);
  }
  function openScope(app, area) {
    window.dispatchEvent(new CustomEvent('terrace-chat-scope', { detail: { app: app.id, area, name: app.name } })); location.hash = 'chat';
  }
  function render() {
    if (!catalog) return;
    renderHome();
    const app = selectedApp();
    const focused = document.activeElement?.closest?.('#app-management') ? document.activeElement.dataset.appPick || document.activeElement.dataset.focusKey : null;
    // Lo escrito en «Pedir un cambio» no se pierde al refrescar el catálogo.
    const typed = root.querySelector('[data-request-text]');
    if (typed && root.querySelector('[data-catalog-app]')?.dataset.catalogApp === app?.id) drafts[app.id] = { text: typed.value, area: drafts[app.id]?.area };
    // Mientras escribes una petición, la ficha no se redibuja: se actualiza el resto y se conserva el campo con el foco.
    const current = root.querySelector('.apps-detail');
    const keep = current?.dataset.catalogApp === app?.id && current.querySelector('.apps-request')?.contains(document.activeElement) ? current : null;
    root.replaceChildren();
    const toolbar = el('div', 'apps-toolbar');
    const connection = el('p', 'apps-connection' + (live ? ' is-live' : ''), live ? 'Administración conectada · accesos sincronizados con el dashboard online' : connectionMessage(connectionIssue));
    connection.setAttribute('role', 'status');
    const tools = el('div', 'apps-toolbar-actions');
    tools.append(button('Actualizar', load));
    if (!live) { const linkButton = button('Conectar administración', () => connect('Gestionar tus aplicaciones', async () => {})); linkButton.className = 'button secondary'; tools.append(linkButton); }
    const create = button('Crear aplicación', () => connectedAction('Crear una aplicación', newApp)); create.className = 'button primary'; create.disabled = saving;
    tools.append(create);
    toolbar.append(connection, tools);
    root.append(toolbar);
    if (!app) { root.append(el('p', 'muted', 'Todavía no hay apps. Crea la primera para empezar.')); return; }

    const layout = el('div', 'apps-layout');
    const rail = el('nav', 'apps-rail'); rail.setAttribute('aria-label', 'Tus apps');
    const list = el('ul', 'apps-rail-list');
    for (const item of catalog.apps) {
      const pick = el('button', 'apps-pick'); pick.type = 'button'; pick.dataset.appPick = item.id;
      if (item.id === app.id) pick.setAttribute('aria-current', 'true');
      const copy = el('span', 'apps-pick-copy'); copy.append(el('strong', '', item.name));
      const busy = work(item).filter(row => ['working', 'queued', 'attention'].includes(row.status[1]));
      const attention = busy.some(row => row.status[1] === 'attention');
      const note = [accessLine(item), busy.length ? attention ? 'Necesita atención' : busy.length + ' en marcha' : ''].filter(Boolean).join(' · ');
      if (note) copy.append(el('small', 'apps-pick-state', note));
      const dot = el('span', 'apps-pick-dot'); dot.dataset.access = live ? item.state : paused.includes(item.product) ? 'pausada' : 'desconocido'; dot.setAttribute('aria-hidden', 'true');
      pick.append(mark(item), copy, dot);
      pick.addEventListener('click', () => choose(item.id));
      const row = el('li'); row.append(pick); list.append(row);
    }
    rail.append(list);
    const saved = el('a', 'text-link apps-saved-links', 'Accesos guardados →'); saved.href = '#enlaces';
    rail.append(saved);
    layout.append(rail, keep || detail(app));
    root.append(layout);
    // En móvil la lista es una fila desplazable: deja visible la app elegida.
    const picked = list.querySelector('[aria-current]'); if (picked && list.scrollWidth > list.clientWidth) list.scrollLeft = picked.parentElement.offsetLeft - 8;
    if (keep) keep.querySelector('[data-request-text]')?.focus({ preventScroll: true });
    else if (focused) root.querySelector(`[data-app-pick="${focused}"],[data-focus-key="${focused}"]`)?.focus();
  }
  const drafts = {};
  function choose(id) {
    try { localStorage.setItem(selectedKey, id); } catch {}
    if (location.hash !== '#apps/' + id) history.replaceState(null, '', '#apps/' + id);
    render();
    root.querySelector(`[data-app-pick="${id}"]`)?.focus();
    if (matchMedia('(max-width: 860px)').matches) root.querySelector('.apps-detail')?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function detail(app) {
    const panel = el('article', 'apps-detail'); panel.dataset.catalogApp = app.id;
    panel.setAttribute('aria-labelledby', 'apps-detail-title');

    const hero = el('header', 'apps-hero');
    const titles = el('div', 'apps-hero-copy');
    const title = el('h2', '', app.name); title.id = 'apps-detail-title';
    titles.append(title, el('p', 'apps-hero-state', accessLine(app) || 'Acceso sin consultar · conecta administración para verlo'));
    const links = el('div', 'apps-hero-links');
    const site = (label, path) => { const link = el('a', 'button secondary', label + ' ↗'); link.href = 'https://educame.tech' + path; link.target = '_blank'; link.rel = 'noopener noreferrer'; return link; };
    if (app.path) links.append(site('Abrir app', app.path));
    if (app.landing && !app.personal) links.append(site('Ver landing', app.landing));
    hero.append(mark(app, 'large'), titles, links);
    panel.append(hero);

    // 1) Pedir un cambio: se envía a la cola de Encargos en su conversación (App, Landing o Redes).
    const scopes = app.personal ? [['app', 'App']] : areas;
    const draft = drafts[app.id] || {};
    let area = scopes.some(([id]) => id === draft.area) ? draft.area : 'app';
    const ask = el('form', 'card apps-request'); ask.setAttribute('aria-labelledby', 'apps-request-title');
    const askTitle = el('h3', '', 'Pedir un cambio'); askTitle.id = 'apps-request-title';
    const where = el('div', 'apps-area'); where.setAttribute('role', 'radiogroup'); where.setAttribute('aria-label', 'Parte de ' + app.name);
    const areaButtons = scopes.map(([id, label]) => {
      const option = el('button', 'apps-area-option', label); option.type = 'button'; option.setAttribute('role', 'radio'); option.dataset.area = id;
      option.addEventListener('click', () => { area = id; drafts[app.id] = { ...drafts[app.id], area }; sync(); });
      option.addEventListener('keydown', event => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]; if (!step) return;
        event.preventDefault(); const next = areaButtons[(areaButtons.indexOf(option) + step + areaButtons.length) % areaButtons.length]; next.click(); next.focus();
      });
      return option;
    });
    where.append(...areaButtons);
    where.hidden = areaButtons.length < 2; // las apps personales solo tienen App
    const label = el('label', 'apps-request-field');
    const placeholder = { app: 'Por ejemplo: añade un juego de repaso al tema 3', landing: 'Por ejemplo: explica mejor el precio en la portada', redes: 'Por ejemplo: prepara tres publicaciones para esta semana' };
    const caption = el('span', '', '¿Qué quieres cambiar en ' + app.name + '?');
    const text = el('textarea'); text.name = 'text'; text.rows = 3; text.maxLength = 4000; text.dataset.requestText = ''; text.value = draft.text || '';
    text.addEventListener('input', () => { drafts[app.id] = { ...drafts[app.id], text: text.value }; send.disabled = !text.value.trim(); });
    text.addEventListener('keydown', event => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); ask.requestSubmit(); } });
    label.append(caption, text);
    const send = el('button', 'button primary', 'Enviar a Encargos'); send.type = 'submit'; send.disabled = !text.value.trim();
    const history = el('button', 'text-link apps-history'); history.type = 'button';
    history.addEventListener('click', () => openScope(app, area));
    const actions = el('div', 'apps-request-actions'); actions.append(history, send);
    ask.append(askTitle, where, label, actions);
    function sync() {
      for (const option of areaButtons) { const on = option.dataset.area === area; option.setAttribute('aria-checked', String(on)); option.tabIndex = on ? 0 : -1; }
      text.placeholder = placeholder[area];
      history.textContent = 'Ver la conversación de ' + scopes.find(([id]) => id === area)[1] + ' →';
    }
    sync();
    ask.addEventListener('submit', event => {
      event.preventDefault(); const value = text.value.trim(); if (!value) return;
      drafts[app.id] = { area };
      window.dispatchEvent(new CustomEvent('terrace-chat-send', { detail: { app: app.id, area, name: app.name, text: value } }));
      location.hash = 'chat';
    });
    panel.append(ask);

    // 2) Trabajo reciente de esta app.
    const recent = el('section', 'card apps-work'); recent.setAttribute('aria-labelledby', 'apps-work-title');
    const recentHead = el('div', 'apps-card-heading'); const recentTitle = el('h3', '', 'Trabajo reciente'); recentTitle.id = 'apps-work-title';
    const all = el('a', 'text-link', 'Ver en Encargos →'); all.href = '#chat';
    recentHead.append(recentTitle, all); recent.append(recentHead);
    const rows = work(app);
    if (!rows.length) recent.append(el('p', 'muted apps-empty', 'Sin encargos recientes para esta app.'));
    else {
      const items = el('ul', 'apps-work-list');
      for (const row of rows) { const item = el('li'); const badge = el('span', 'apps-work-status', row.status[0]); badge.dataset.tone = row.status[1]; item.append(el('span', 'apps-work-title', row.title), badge); items.append(item); }
      recent.append(items);
    }

    // 3) Acceso a la app, siempre con el estado del servidor.
    const access = el('section', 'card apps-access'); access.setAttribute('aria-labelledby', 'apps-access-title');
    const accessTitle = el('h3', '', 'Acceso'); accessTitle.id = 'apps-access-title'; access.append(accessTitle);
    const states = el('div', 'app-state-switch');
    states.setAttribute('role', 'group'); states.setAttribute('aria-label', 'Acceso de ' + app.name);
    for (const [state, title] of Object.entries(labels)) {
      const control = button(title, () => connectedAction('Cambiar acceso de ' + app.name, () => changeAccess(app.id, state)));
      control.setAttribute('aria-pressed', String(live && app.state === state)); control.disabled = saving; control.dataset.focusKey = 'access-' + state;
      states.append(control);
    }
    access.append(states, el('p', 'muted apps-access-copy', live ? accessCopy[app.state] || '' : 'Conecta administración para ver y cambiar el acceso real del servidor.'));
    if (live && app.state === 'privada' && app.password_protected) access.append(button('Cambiar contraseña', () => connectedAction('Cambiar contraseña', () => changeAccess(app.id, 'privada'))));

    // 4) Contenido, usuarios y edición propia.
    const tools = el('section', 'card apps-tools'); tools.setAttribute('aria-labelledby', 'apps-tools-title');
    const toolsTitle = el('h3', '', 'Contenido y usuarios'); toolsTitle.id = 'apps-tools-title'; tools.append(toolsTitle);
    const toolList = el('div', 'apps-tool-list');
    const review = button('Revisar contenido', () => { window.dispatchEvent(new CustomEvent('terrace-content-app', { detail: { app: app.id } })); location.hash = 'contenido'; });
    review.className = 'button secondary';
    toolList.append(review);
    if (app.id === 'gadeos') { const edit = button('Editar contenido', () => connectedAction('Editar GADEOS', () => manageApp(app))); edit.className = 'button secondary'; toolList.append(edit); }
    const admin = el('a', 'button secondary', 'Gestionar usuarios'); admin.href = '#gestion/' + app.id + '/usuarios';
    toolList.append(admin);
    tools.append(toolList);

    const side = el('div', 'apps-detail-grid'); side.append(recent, access, tools);
    panel.append(side);
    return panel;
  }
  async function changeAccess(id, state) {
    const app = catalog.apps.find(item => item.id === id);
    let revision = catalog.revision;
    if (state !== 'privada') {
      await save('app-state', { id, state, revision: catalog.revision });
      feedback('Acceso actualizado en LA TERRAZA y en el dashboard.');
      return;
    }
    heading('Acceso privado · ' + app.name);
    const form = el('form', 'managed-app-form');
    form.append(el('p', 'muted', app.password_protected ? 'La contraseña actual está guardada. Déjalo vacío para conservarla.' : 'Elige la contraseña que pedirás antes de acceder a esta aplicación.'));
    const password = field(form, 'Contraseña de acceso', 'access_password');
    password.type = 'password'; password.autocomplete = 'new-password'; password.minLength = 6; password.maxLength = 72; password.required = !app.password_protected;
    const submit = el('button', 'button primary', 'Guardar acceso privado'); submit.type = 'submit';
    const message = el('p', 'form-message'); message.setAttribute('role', 'alert');
    form.append(submit, message); body.append(form); password.focus();
    form.addEventListener('submit', async event => {
      event.preventDefault(); if (saving) return;
      const value = password.value; password.value = ''; submit.disabled = true;
      try {
        await save('app-state', { id, state, revision, ...(value ? { access_password: value } : {}) });
        dialog.close(); feedback('Acceso privado guardado y sincronizado.');
      } catch (error) {
        message.textContent = error.message;
        if (error.status === 409) revision = catalog.revision;
        if ([401, 403].includes(error.status)) { dialog.close(); connect('Guardar acceso privado', () => changeAccess(id, state)); }
      } finally { submit.disabled = false; }
    });
  }
  function renderHome() {
    // Inicio: cada app abre su ficha en Apps; el enlace pequeño abre la web publicada.
    const host = document.getElementById('workspace-apps');
    host.replaceChildren(...catalog.apps.filter(app => app.path).map(app => {
      const card = el('li', 'home-app'); card.dataset.homeApp = app.id; card.dataset.product = app.product || '';
      const link = el('a', 'home-app-link'); link.href = '#apps/' + encodeURIComponent(app.id);
      const tile = el('span', 'tile-icon green'); tile.append(appLogo(app.id) || el('span', app.id === 'gadeos' ? 'gadeos-home-mark' : 'app-home-mark', app.id === 'gadeos' ? 'G' : app.name.slice(0, 1)));
      const copy = el('span', 'home-app-copy'); copy.append(el('strong', '', app.name));
      const status = live ? app.state : paused.includes(app.product) ? 'pausada' : null;
      copy.append(el('small', 'home-app-state', status === 'privada' ? 'Privada' : status === 'pausada' ? 'En pausa' : status === 'publica' ? 'Pública' : 'Ver ficha'));
      link.append(tile, copy);
      const web = el('a', 'home-app-web'); web.href = 'https://educame.tech' + app.path; web.target = '_blank'; web.rel = 'noopener noreferrer';
      web.setAttribute('aria-label', 'Abrir ' + app.name + ' en una pestaña nueva'); web.append(icon('external'));
      card.append(link, web); return card;
    }));
  }
  function newApp() {
    heading('Crear aplicación');
    const form = el('form', 'managed-app-form');
    const name = field(form, 'Nombre de la aplicación', 'name'), id = field(form, 'Identificador para su dirección', 'id'); name.required = id.required = true; name.maxLength = 100; id.pattern = '[a-z][a-z0-9-]{1,48}'; id.maxLength = 49;
    let custom = false; id.addEventListener('input', () => { custom = true; }); name.addEventListener('input', () => { if (!custom) id.value = name.value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 49); });
    form.append(el('p', 'muted', 'Se crea con acceso privado, cuentas propias y un espacio personal que se guarda. Después puedes pedir al agente que la adapte desde su sección App.'));
    const submit = el('button', 'button primary', 'Crear aplicación privada'); submit.type = 'submit'; form.append(submit);
    form.addEventListener('submit', async event => { event.preventDefault(); if (saving) return; submit.disabled = true; try { await save('create-app', { name: name.value, id: id.value, state: 'privada', revision: catalog.revision }); dialog.close(); choose(id.value); feedback('Aplicación creada. Pide cambios en App y gestiona sus usuarios en el dashboard online.'); } catch {} finally { submit.disabled = false; } });
    body.append(form);
  }
  async function manageApp(app) {
    heading(app.name); body.append(el('p', 'muted', 'Cargando…'));
    try {
      const tabs = el('div', 'actions');
      if (app.id === 'gadeos') tabs.append(button('Editar recorrido y cartas', campaign), button('Accesos por sección', sectionAccess), button('Imágenes', materials));
      body.replaceChildren(tabs); const content = el('div'); content.id = 'managed-app-content'; body.append(content); await campaign();
    } catch (error) { feedback(error.message, true); }
  }
  async function materials() {
    const host = document.getElementById('managed-app-content'); host.replaceChildren(el('p', 'muted', 'Consultando materiales privados…'));
    try {
      const data = await api('/api/operacion/admin/app-materials'); host.replaceChildren(el('h3', '', 'Imágenes de GADEOS'));
      const config = await api('/api/operacion/admin/app-campaign');
      mediaEditor(host, config);
      if (!data.available) { host.append(el('p', 'muted', 'No hay un paquete preparado en este equipo. Se conservan el recorrido y las cartas actuales.')); return; }
      host.append(el('p', 'muted', data.title + ' · Un cartel, ' + (data.envelope ? 'el diseño de los sobres y ' : '') + data.pages + ' páginas originales. Se incorporan al espacio privado de GADEOS.'));
      const apply = button(data.applied ? 'Volver a comprobar los materiales' : 'Aplicar imágenes', async () => {
        apply.disabled = true; apply.textContent = 'Importando materiales…';
        try { await api('/api/operacion/admin/app-materials', 'POST', { hash: data.hash }); await materials(); feedback('Imágenes preparadas en GADEOS. La batalla y el progreso se conservan.'); }
        catch (error) { feedback(error.message, true); apply.disabled = false; apply.textContent = 'Reintentar importación'; }
      }); apply.className = 'button primary'; host.append(apply);
      if (data.applied) host.append(el('p', 'form-message', 'Ya están aplicados. Entra en GADEOS para ver el planning, el recorrido y los sobres.'));
    } catch (error) { host.replaceChildren(el('p', 'form-message', error.message)); }
  }
  function mediaEditor(host, config) {
    const form = el('form', 'managed-app-form'), media = structuredClone(config.media || { poster: null, envelope: null, guide: [], source: '' });
    const submit = el('button', 'button primary', 'Guardar imágenes'); submit.type = 'submit';
    let uploads = 0, changed = false;
    form.append(el('p', 'muted', 'Elige el cartel de Inicio, el paisaje de Recorrido y el diseño de los sobres. Las imágenes de cada carta se editan en su etapa.'));
    for (const [key, title, original] of [['poster', 'Cartel de Inicio', media.poster], ['cover', 'Imagen de Recorrido', media.guide[0]?.image], ['envelope', 'Diseño del sobre', media.envelope]]) {
      const label = el('label', '', title), image = el('input'); image.type = 'file'; image.accept = 'image/png,image/jpeg,image/webp'; label.append(image); form.append(label);
      const preview = el('img', 'campaign-card-preview'); preview.alt = title; preview.hidden = true; form.append(preview);
      if (original) api('/api/operacion/admin/app-image?name=' + encodeURIComponent(original.split('/').at(-1))).then(data => { if (preview.isConnected && !image.files.length) { preview.src = data.data; preview.hidden = false; } }).catch(() => {});
      image.addEventListener('change', async () => {
        if (!image.files[0]) return; uploads++; image.disabled = submit.disabled = true;
        try {
          const data = await compressedImage(image.files[0]), uploaded = await api('/api/operacion/admin/app-image', 'POST', { data });
          if (key === 'cover') media.guide[0] = { ...(media.guide[0] || { title: 'Portada de la colección', text: '' }), image: uploaded.url };
          else media[key] = uploaded.url;
          media.source = ''; changed = true; preview.src = data; preview.hidden = false; feedback('Imagen preparada. Pulsa Guardar imágenes para aplicarla.');
        } catch (error) { feedback(error.message, true); }
        finally { uploads--; image.disabled = false; submit.disabled = uploads > 0; }
      });
    }
    form.append(submit); host.append(form);
    form.addEventListener('submit', async event => {
      event.preventDefault(); if (uploads || submit.disabled) return;
      if (!changed) { feedback('Elige una imagen para cambiarla.'); return; }
      submit.disabled = true;
      try { const saved = await api('/api/operacion/admin/app-campaign', 'POST', { ...config, media }); config.revision = saved.revision; config.media = saved.media; changed = false; feedback('Imágenes guardadas. El progreso se conserva.'); }
      catch (error) { feedback(error.message, true); }
      finally { submit.disabled = false; }
    });
  }
  function activityFields(host, entry, timeLabel = 'Hora o intervalo', textLabel = 'Actividad') {
    const time = field(host, timeLabel, 'activityTime', entry.time);
    const text = field(host, textLabel, 'activityText', entry.text, true);
    time.placeholder = '19:20–19:45';
    time.maxLength = 11;
    text.maxLength = 500;
    return { time, text, read: () => ({ ...entry, time: time.value, text: text.value }) };
  }

  function editActivities(host, entries, version) {
    const activities = el('div', 'managed-app-form');
    const readers = [];
    host.append(activities);

    function addActivity(entry = { time: '12:00', text: '', locked: false }) {
      const row = el('div', 'managed-app-form');
      const fields = activityFields(row, entry);
      const label = el('label', 'check-label', 'Bloquear actividad');
      const lock = el('input');
      lock.type = 'checkbox';
      lock.checked = Boolean(entry.locked);
      lock.disabled = !(version >= 2);
      label.append(lock);
      const applyLock = () => {
        fields.text.required = !lock.checked;
        fields.time.required = !lock.checked && !(version >= 3);
      };
      lock.addEventListener('change', applyLock);
      applyLock();
      const remove = el('button', 'button', 'Quitar actividad');
      remove.type = 'button';
      remove.addEventListener('click', () => row.remove());
      row.append(label, remove);
      activities.append(row);
      readers.push(() => row.isConnected ? { ...fields.read(), locked: lock.checked } : null);
    }

    for (const entry of entries) addActivity(entry);
    const add = el('button', 'button', 'Añadir actividad');
    add.type = 'button';
    add.addEventListener('click', () => addActivity());
    host.append(add);
    return () => readers.map(read => read()).filter(Boolean);
  }

  function editProtectedPlanning(host, id, planning) {
    const days = planning?.days || [];
    if (id === 'plan_viernes') {
      const dayIndex = days.findIndex(day => day.activities.some(entry => entry.unlock_key === id));
      if (dayIndex >= 0) {
        const activityIndex = days[dayIndex].activities.findIndex(entry => entry.unlock_key === id);
        const entry = days[dayIndex].activities[activityIndex];
        const fields = activityFields(host, entry, 'Hora del viernes', 'Texto de la actividad del viernes');
        return draft => { draft.days[dayIndex].activities[activityIndex] = fields.read(); };
      }
    } else {
      const dayIndex = days.findIndex(day => day.unlock_key === id);
      if (dayIndex >= 0) {
        const day = days[dayIndex];
        const title = field(host, 'Nombre del sábado', 'saturdayTitle', day.title);
        const subtitle = field(host, 'Plan del sábado', 'saturdaySubtitle', day.subtitle);
        title.required = true;
        title.maxLength = subtitle.maxLength = 120;
        const readActivities = editActivities(host, day.activities, planning.version);
        return draft => {
          draft.days[dayIndex] = { ...day, title: title.value, subtitle: subtitle.value, activities: readActivities() };
        };
      }
    }
    host.append(el('p', 'muted', 'Este bloque no figura en el planning actual.'));
  }

  async function sectionAccess() {
    const host = document.getElementById('managed-app-content');
    host.replaceChildren(el('p', 'muted', 'Cargando accesos…'));
    try {
      const config = await api('/api/operacion/admin/app-campaign');
      if (!config.section_access) {
        host.replaceChildren(el('p', 'form-message', 'Actualiza Hostinger para editar los accesos por sección.'));
        return;
      }
      const form = el('form', 'managed-app-form');
      const readers = {};
      const planningReaders = [];
      const entries = [
        ['recorrido', 'Recorrido'], ['batalla', 'Batalla final'], ['restaurantes', 'Restaurantes'],
        ['plan_viernes', 'Actividad del viernes', 'Viernes'], ['plan_sabado', 'Planning del sábado', 'Sábado']
      ];
      for (const [id, title, planningKey] of entries) {
        const access = config.section_access[id];
        if (!access) continue;
        if (planningKey && config.planning?.version >= 6 && !config.planning.days.some(day => day.unlock_key === id || day.activities.some(entry => entry.unlock_key === id))) continue;
        if (id === 'plan_viernes') form.append(el('h4', '', 'Contraseñas del planning'));
        const box = el('fieldset', 'campaign-day');
        box.append(el('legend', '', title));
        if (access.unlock_after) {
          box.append(el('p', 'muted', 'Se desbloquea automáticamente al completar las ' + (id === 'restaurantes' ? 'dos primeras pruebas del autobús.' : access.unlock_after + ' pruebas del recorrido.')));
          form.append(box);
          continue;
        }
        const enabledLabel = el('label', 'check-label', 'Habilitar ' + title);
        const enabled = el('input');
        enabled.type = 'checkbox';
        enabled.checked = access.enabled;
        enabledLabel.append(enabled);
        if (!planningKey) box.append(enabledLabel);
        box.append(el('p', 'muted', access.custom_password ? 'Clave personalizada' : 'Clave predeterminada · ' + (planningKey || title)));
        const password = field(box, 'Nueva contraseña de ' + title, id + '_password', '');
        password.type = 'password';
        password.autocomplete = 'new-password';
        password.maxLength = 72;
        const resetLabel = el('label', 'check-label', 'Restaurar clave predeterminada');
        const reset = el('input');
        reset.type = 'checkbox';
        resetLabel.append(reset);
        if (access.custom_password) box.append(resetLabel);
        reset.addEventListener('change', () => { password.disabled = reset.checked; });
        readers[id] = () => ({ ...(!planningKey && { enabled: enabled.checked }), password: reset.checked ? '' : password.value, reset_password: reset.checked });
        if (planningKey) {
          const readPlanning = editProtectedPlanning(box, id, config.planning);
          if (readPlanning) planningReaders.push(readPlanning);
        }
        form.append(box);
      }
      const submit = el('button', 'button primary', 'Guardar accesos y planning');
      submit.type = 'submit';
      form.append(submit);
      host.replaceChildren(form);
      form.addEventListener('submit', async event => {
        event.preventDefault();
        if (submit.disabled) return;
        submit.disabled = true;
        try {
          const section_access = Object.fromEntries(Object.entries(readers).map(([id, read]) => [id, read()]));
          const planning = structuredClone(config.planning);
          for (const read of planningReaders) read(planning);
          await api('/api/operacion/admin/app-campaign', 'POST', { ...config, section_access, planning });
          feedback('Accesos y planning guardados.');
          await sectionAccess();
        } catch (error) {
          feedback(error.message, true);
        } finally {
          submit.disabled = false;
        }
      });
    } catch (error) {
      host.replaceChildren(el('p', 'form-message', error.message));
    }
  }

  async function campaign() {
    const host = document.getElementById('managed-app-content'); host.replaceChildren(el('p', 'muted', 'Cargando recorrido…'));
    try {
      const config = await api('/api/operacion/admin/app-campaign'); host.replaceChildren();
      const form = el('form', 'managed-app-form');
      const title = field(form, 'Título del recorrido', 'title', config.title), intro = field(form, 'Introducción', 'intro', config.intro, true);
      const schedule = config.planning || { day: 'Viernes', place: 'Chinchón', start: '16:00', final: '22:00' };
      const day = field(form, 'Día del viaje', 'day', schedule.day), place = field(form, 'Lugar del viaje', 'place', schedule.place), start = field(form, 'Hora de inicio', 'start', schedule.start), final = field(form, 'Hora de la batalla', 'final', schedule.final);
      day.required = place.required = start.required = final.required = true; day.maxLength = place.maxLength = 80; start.type = final.type = 'time';
      const itinerary = el('details', 'campaign-itinerary'); itinerary.append(el('summary', '', 'Planning por días'));
      const itineraryFields = el('div', 'managed-app-form');
      const transport = field(itineraryFields, 'Transporte', 'transport', schedule.transport || '', true); transport.maxLength = 300;
      const itineraryDays = el('div', 'managed-app-form'), dayReaders = []; itineraryFields.append(itineraryDays);
      function addDay(value = { title: 'Nuevo día', subtitle: 'Plan del día', activities: [{time:'12:00',text:''}] }) {
        const box = el('fieldset', 'campaign-day'); box.append(el('legend', '', 'Día del planning'));
        const name = field(box, 'Nombre del día', 'dayTitle', value.title), subtitle = field(box, 'Plan del día', 'daySubtitle', value.subtitle);
        name.required = true; subtitle.required = !(schedule.version >= 3); name.maxLength = subtitle.maxLength = 120;
        const dayLockLabel = el('label', 'check-label', 'Bloquear este día'), dayLock = el('input'); dayLock.type = 'checkbox'; dayLock.checked = Boolean(value.locked); dayLock.disabled = !(schedule.version >= 2); dayLockLabel.append(dayLock); box.append(dayLockLabel);
        const readActivities = editActivities(box, value.activities || [], schedule.version);
        const remove = el('button', 'button', 'Quitar día'); remove.type = 'button'; remove.addEventListener('click', () => box.remove()); box.append(remove); itineraryDays.append(box);
        dayReaders.push(() => box.isConnected ? {title:name.value,subtitle:subtitle.value,locked:dayLock.checked,unlock_key:value.unlock_key,activities:readActivities()} : null);
      }
      for (const value of schedule.days || []) addDay(value);
      const addDayButton = el('button', 'button', 'Añadir día'); addDayButton.type = 'button'; addDayButton.addEventListener('click', () => addDay()); itineraryFields.append(addDayButton); itinerary.append(itineraryFields); form.append(itinerary);
      if (Array.isArray(schedule.days) && !(schedule.version >= 2)) itineraryFields.append(el('p', 'form-message', 'Actualiza Hostinger para activar los bloqueos del planning.'));
      if (!Array.isArray(schedule.days)) { transport.disabled = addDayButton.disabled = true; itineraryFields.append(el('p', 'form-message', 'Actualiza Hostinger para editar el planning por días. Se conserva el planning actual.')); }
      form.append(el('p', 'muted', 'Diez pruebas. Las dos últimas quedan pendientes hasta que guardes su pista y respuesta. El progreso de los tributos se conserva.'));
      const cards = el('details', 'campaign-cards'); cards.append(el('summary', '', 'Cartas de recompensa'));
      let imageUploads = 0;
      const entries = [];
      for (const [i, station] of config.stations.entries()) {
        const details = el('details', 'campaign-station'); details.append(el('summary', '', String(i + 1).padStart(2, '0') + ' · ' + (station.title || 'Pendiente'))); const fields = el('div', 'managed-app-form');
        const title = field(fields, 'Título / pista', 'title', station.title, true), solution = field(fields, 'Respuesta correcta', 'solution', station.solution || '');
        title.required = i < 8; title.maxLength = 1500; solution.required = i < 8; solution.maxLength = 100; solution.pattern = '[^|]+';
        title.addEventListener('input', () => { details.querySelector('summary').textContent = String(i + 1).padStart(2, '0') + ' · ' + (title.value || 'Prueba sin título'); });
        const cardFields = el('div', 'managed-app-form'); cardFields.append(el('h4', '', 'Sobre ' + (i + 1)));
        const cardTitle = field(cardFields, 'Nombre de la carta del sobre', 'cardTitle', station.card.title), cardDescription = field(cardFields, 'Descripción de la carta', 'cardDescription', station.card.description, true);
        const imageLabel = el('label', '', 'Imagen de la carta'), image = el('input'); image.type = 'file'; image.accept = 'image/png,image/jpeg,image/webp'; imageLabel.append(image); cardFields.append(imageLabel);
        let imageUrl = station.card.image;
        const preview = el('img', 'campaign-card-preview'); preview.alt = 'Vista previa de la carta ' + (i + 1); preview.hidden = true; cardFields.append(preview); cards.append(cardFields);
        if (imageUrl) api('/api/operacion/admin/app-image?name=' + encodeURIComponent(imageUrl.split('/').at(-1))).then(data => { if (preview.isConnected) { preview.src = data.data; preview.hidden = false; } }).catch(() => {});
        image.addEventListener('change', async () => { if (!image.files[0]) return; image.disabled = true; imageUploads++; submit.disabled = true; try { const data = await compressedImage(image.files[0]); const uploaded = await api('/api/operacion/admin/app-image', 'POST', { data }); imageUrl = uploaded.url; preview.src = data; preview.hidden = false; feedback('Imagen preparada. Guarda el recorrido para asignarla a la carta.'); } catch (error) { feedback(error.message, true); } finally { image.disabled = false; imageUploads--; submit.disabled = imageUploads > 0 || config.stations.length !== 10; } });
        entries.push(() => ({ ...station, number: i + 1, title: title.value, kind: 'code', prompt: title.value,
          options: [], solution: solution.value,
          card: { title: cardTitle.value, description: cardDescription.value, image: imageUrl } }));
        details.append(fields); form.append(details);
      }
      form.append(cards);
      const submit = el('button', 'button primary', 'Guardar recorrido y cartas'); submit.type = 'submit'; form.append(submit);
      if (config.stations.length !== 10) { submit.disabled = true; form.append(el('p', 'form-message', 'Actualiza Hostinger para activar el recorrido de diez pruebas.')); }
      form.addEventListener('submit', async event => { event.preventDefault(); if (submit.disabled) return; submit.disabled = true; try { const updated = await api('/api/operacion/admin/app-campaign', 'POST', { revision: config.revision, media: config.media, planning: { ...schedule, day: day.value, place: place.value, start: start.value, final: final.value, ...(schedule.days || dayReaders.length ? {transport:transport.value,days:dayReaders.map(read => read()).filter(Boolean)} : {}) }, title: title.value, intro: intro.value, boss: config.boss, ending: config.ending, stations: entries.map(read => read()) }); config.revision = updated.revision; feedback('Recorrido guardado. Se conservan las cuentas y las estaciones completadas.'); } catch (error) { feedback(error.message, true); } finally { submit.disabled = false; } });
      host.append(form);
    } catch (error) { host.replaceChildren(el('p', 'form-message', error.message)); }
  }
  async function compressedImage(file) {
    if (file.size > 10_000_000 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw new Error('Usa una imagen PNG, JPG o WebP de menos de 10 MB.');
    const url = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
    const image = new Image(); image.src = url; await image.decode(); const scale = Math.min(1, 720 / image.width, 1000 / image.height), canvas = document.createElement('canvas'); canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale); canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height); const data = canvas.toDataURL('image/webp', .75);
    if (data.length > 260000) throw new Error('Reduce un poco la imagen para guardarla.'); return data;
  }
  const onApps = () => location.hash === '#apps' || location.hash.startsWith('#apps/');
  window.addEventListener('hashchange', () => { if (onApps() || ['#inicio', ''].includes(location.hash)) load(); });
  // La cola se consulta cada 1,5 s: solo se redibuja si cambia el trabajo de alguna app.
  let workSignature = '';
  window.addEventListener('terrace-panel-state', () => {
    if (!catalog || !onApps() || saving) return;
    const next = JSON.stringify(catalog.apps.map(app => work(app).map(row => row.title + row.status[0])));
    if (next !== workSignature) { workSignature = next; render(); }
  });
  window.addEventListener('terrace-admin-changed', load);
  window.addEventListener('terrace-content-live', async () => { await load(); const app=catalog?.apps.find(item=>item.id==='gadeos'); if(app) connectedAction('Editar GADEOS',()=>manageApp(app)); });
  window.addEventListener('focus', () => { if (!saving) load(); });
  setInterval(() => { if (!document.hidden && !saving && !dialog.open && (onApps() || ['#inicio', ''].includes(location.hash))) load(); }, 30000);
  load();
}
