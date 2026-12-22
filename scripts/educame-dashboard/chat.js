import { renderQueue } from './queue-view.js';
import { setupChatAttachments } from './chat-attachments.js';
const $ = id => document.getElementById(id);
const preference = 'terrace-chat-model';
const pendingKey = 'terrace-chat-pending';
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

export function setupChat({ api, element, button, feedback, formMessage, getState, openDelivery }) {
  const form = $('chat-form');
  const model = $('chat-model');
  const provider = $('chat-provider');
  const orderProvider = $('order-provider');
  const orderModel = $('order-model');
  const orderStatus = $('order-model-status');
  let orderModels = [];
  let orderLoad = 0;
  const orderEngine = () => orderProvider.value || provider.value;
  const composerChoice = () => ({ provider: orderProvider.value, model: orderModel.value });
  const orderChoice = () => {
    const engine = orderEngine();
    if (pending?.order?.provider === orderProvider.value && pending.order.model === orderModel.value && pending.provider === engine) return pending.model;
    return orderModel.value || preferredModel(orderModels, engine, model.dataset.provider === engine ? model.value : '');
  };
  const modelCatalog = (engine, fresh) => api('/api/chat/modelos?provider=' + engine + (fresh ? '&actualizar=1' : ''));
  const modelOption = item => new Option(item.label + (item.recommended ? ' · Recomendado' : ''), item.id);
  function preferredModel(models, engine, ...preferred) {
    try { preferred.push(localStorage.getItem(preference + '-' + engine) || (engine === 'codex' ? localStorage.getItem(preference) : '')); } catch {}
    const saved = preferred.find(Boolean);
    return models.find(item => item.id === saved)?.id || models.find(item => item.recommended)?.id || models[0]?.id || '';
  }
  try { provider.value = localStorage.getItem('terrace-chat-provider') || 'codex'; } catch {}
  const mode = $('chat-mode');
  const input = form.elements.text;
  const submit = form.querySelector('[type=submit]');
  const log = $('chat-messages');
  const refresh = $('chat-refresh-models');
  const restart = $('chat-restart').querySelector('button');
  let snapshot;
  let pending;
  let catalog = [];
  let modelStatus = 'Consultando modelos…';
  let automaticHint = '';
  let sending = false;
  let uploading = false;
  let attachments;
  let loading;
  let loadError;
  let timer;
  let leaving = false;
  function stopPolling() {
    leaving = true;
    clearTimeout(timer);
  }
  window.addEventListener('beforeunload', stopPolling);
  window.addEventListener('pagehide', stopPolling);
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    leaving = false;
    if (visible()) load();
  });
  let publications;
  let replyTo;
  let adjustment;
  let scope = '';
  let scopeApps = [];
  try { scope = localStorage.getItem('terrace-chat-scope') || ''; } catch {}
  const draftKey = 'terrace-chat-draft';
  const scopedDraftKey = () => draftKey + (scope ? ':' + scope : '');
  const scopedPendingKey = () => pendingKey + (scope ? ':' + scope : '');
  let restoredDraft;
  try {
    const draft = JSON.parse(localStorage.getItem(scopedDraftKey()));
    restoredDraft = draft;
    if (draft && !pending) { input.value = draft.text || ''; replyTo = draft.replyTo; adjustment = draft.adjustment; }
  } catch {}
  try {
    pending = JSON.parse(sessionStorage.getItem(scopedPendingKey()));
    if (pending) {
      if (!restoredDraft) {
        input.value = pending.text || '';
        if (pending.key) { adjustment = { key: pending.key, title: pending.title || 'Entrega guardada' }; replyTo = undefined; }
        else replyTo = pending.replyTo;
      }
      if (!pending.key && !pending.order) { mode.value = pending.mode || 'auto'; provider.value = pending.provider || 'codex'; }
    }
  } catch {}

  function switchScope(next) {
    if (sending || uploading) { feedback('El mensaje o sus imágenes se están guardando. Puedes cambiar de sección enseguida.'); return; }
    saveDraft(); scope = next || ''; replyTo = undefined; adjustment = undefined; input.value = ''; pending = undefined;
    attachments.restore();
    try {
      localStorage.setItem('terrace-chat-scope', scope);
      const draft = JSON.parse(localStorage.getItem(scopedDraftKey()));
      if (draft) { input.value = draft.text || ''; replyTo = draft.replyTo; adjustment = draft.adjustment; }
      attachments.restore(draft?.attachments || []);
      pending = JSON.parse(sessionStorage.getItem(scopedPendingKey()));
      if (pending) {
        if (!draft) {
          input.value = pending.text || '';
          attachments.restore(pending.attachmentPreviews || []);
          if (pending.key) { adjustment = { key: pending.key, title: pending.title || 'Entrega guardada' }; replyTo = undefined; }
          else replyTo = pending.replyTo;
        }
        if (!pending.key && !pending.order) {
          mode.value = pending.mode || 'auto';
          if (provider.value !== (pending.provider || 'codex')) { provider.value = pending.provider || 'codex'; catalog = []; model.replaceChildren(); loadModels(); }
          else if (catalog.some(item => item.id === pending.model)) model.value = pending.model;
        }
      }
    } catch {}
    restoreOrder();
    if (snapshot) { const previous = snapshot; snapshot = undefined; render(previous); }
    controls();
  }
  $('chat-general').addEventListener('click', () => switchScope(''));
  // «Pedir un cambio» en Apps: abre la conversación de esa parte de la app y envía el texto a la cola.
  // Si los modelos aún no están listos, el texto queda escrito y guardado para enviarlo con un clic.
  window.addEventListener('terrace-chat-send', async event => {
    const { app, area, name, text } = event.detail || {};
    if ((app && !area) || !String(text || '').trim()) return;
    if (sending || uploading) { feedback('Hay un mensaje guardándose. Escríbelo de nuevo en un momento.', true); return; }
    // Sin app, la petición va a la conversación general y LA TERRAZA decide a qué app afecta.
    const next = app ? app + '/' + area : '';
    if (app && !scopeApps.some(item => item.id === app)) scopeApps.push({ id: app, name: name || app });
    if (scope !== next) switchScope(next);
    replyTo = undefined; adjustment = undefined; input.value = String(text).trim(); saveDraft(); controls();
    for (let wait = 0; submit.disabled && wait < 40; wait++) await pause(250);
    if (submit.disabled || input.value.trim() !== String(text).trim()) { input.focus(); feedback('Revisa el motor y pulsa Añadir a la cola para enviarlo.'); return; }
    form.requestSubmit();
  });
  window.addEventListener('terrace-chat-scope', event => {
    if (!scopeApps.some(app => app.id === event.detail.app)) scopeApps.push({ id: event.detail.app, name: event.detail.name || event.detail.app });
    switchScope(event.detail.app + '/' + event.detail.area); input.focus();
  });
  api('/api/apps/catalogo').then(data => { scopeApps = data.apps; controls(); }).catch(() => {});

  const visible = () => !$('chat-title').closest('[data-page]').hidden;
  const isWorking = () => snapshot?.messages.some(item => item.state === 'working');
  const queued = () => snapshot?.messages.filter(item => item.state === 'queued').length || 0;
  function controls() {
    const strip = $('chat-context');
    strip.hidden = !scope;
    const [scopeApp, area] = scope.split('/');
    $('chat-context-label').textContent = (scopeApps.find(app => app.id === scopeApp)?.name || scopeApp || '') + ' · ' + ({ app: 'App', landing: 'Landing', redes: 'Redes sociales' })[area];
    $('chat-general').disabled = sending || uploading;
    $('chat-attach-image').disabled = sending;

    const usesOrder = Boolean(orderProvider.value || orderModel.value);
    submit.disabled = !snapshot || (!adjustment && !replyTo && !(usesOrder ? orderChoice() : model.value)) || sending || uploading;
    orderProvider.disabled = sending || Boolean(adjustment || replyTo);
    orderModel.disabled = orderProvider.disabled || orderModel.options.length < 2;
    submit.textContent = adjustment ? 'Enviar ajuste' : replyTo ? 'Enviar respuesta' : 'Añadir a la cola';
    $('chat-status').textContent = sending ? 'Enviando…' : queued() ?
      queued() + ' en espera. Se enviarán automáticamente cuando termine el trabajo actual.' :
      isWorking() ? 'El agente está trabajando. Puedes añadir otro mensaje.' : adjustment ? 'El ajuste continuará desde la copia guardada con su motor original.' : modelStatus;
    model.required = !adjustment && !replyTo && !usesOrder;
    input.maxLength = adjustment ? 2000 : 4000;
    const change = mode.value === 'change';
    $('chat-mode-hint').textContent = mode.value === 'auto' ?
      'Pregunta o pide cambios en tus apps y en LA TERRAZA. Si falta algo, te preguntará aquí. El encargo se hace y se sube a GitHub automáticamente.' : change ?
      'El motor elegido prepara el cambio. Si hay otro trabajo en marcha, lo guarda y continúa después.' :
      'Pregunta sobre LA TERRAZA o cualquier otro tema. El agente usa los mensajes recientes para seguir el hilo.';
    if (['openai', 'claude'].includes(provider.value)) $('chat-mode-hint').textContent += ' API de pago. Hasta 24 pasos o 120.000 tokens por pasada, incluida una segunda pasada para revisar las implementaciones.';
    if (orderEngine() === 'automatic' && automaticHint) $('chat-mode-hint').textContent += ' ' + automaticHint;
    input.placeholder = mode.value === 'auto' ? 'Ejemplo: mejora el juego de fracciones de Profesor Particular y simplifica las tarjetas de LA TERRAZA.' : change ? 'Ejemplo: haz más fácil encontrar las entregas pendientes.' :
      'Ejemplo: ¿cómo se diferencia un commit de una propuesta en GitHub?';
    const context = $('chat-reply-context');
    if (context) {
      const question = snapshot?.messages.find(item => item.id === replyTo);
      context.hidden = !question && !adjustment;
      context.replaceChildren();
      if (question) context.append(element('span', '', 'Respondiendo: ' + question.reply), button('Cancelar respuesta', () => { replyTo = undefined; saveDraft(); controls(); }));
      if (adjustment) context.append(element('span', '', 'Ajustando: ' + adjustment.title), button('Cancelar ajuste', () => {
        adjustment = undefined;
        if (pending?.key) { pending = null; try { sessionStorage.removeItem(scopedPendingKey()); } catch {} }
        saveDraft(); controls();
      }));
    }
  }
  function saveDraft() { try { localStorage.setItem(scopedDraftKey(), JSON.stringify({ text: input.value, replyTo, adjustment, attachments: attachments?.items() || [] })); } catch {} }
  attachments = setupChatAttachments({ api, form, changed: saveDraft, busy: value => { uploading = value; controls(); },
    canAdd: () => !sending, error: message => formMessage(form, message) });
  attachments.restore(restoredDraft?.attachments || pending?.attachmentPreviews || []);
  input.addEventListener('input', saveDraft);
  window.addEventListener('terrace-compose', event => {
    const detail = event.detail || {};
    if (!input.value.trim()) input.value = detail.text || (detail.app ? 'En ' + (getState()?.projectProfiles?.[detail.app]?.name || detail.app) + ': ' : '');
    saveDraft(); input.focus();
  });
  function respond(item) { if (sending || uploading) return; if ((item.scope || '') !== scope) switchScope(item.scope || ''); adjustment = undefined; replyTo = item.id; mode.value = 'auto'; attachments.restore(item.attachmentPreviews || []); saveDraft(); controls(); form.scrollIntoView({ block: 'center' }); input.focus(); }

  function render(data) {
    clearTimeout(timer);
    const published = JSON.stringify([getState()?.board.pushes, getState()?.batches, getState()?.automaticUploads,
      getState()?.history, getState()?.executionRecords, getState()?.activeExecutions]);
    const changed = JSON.stringify(snapshot?.messages) !== JSON.stringify(data.messages) || publications !== published;
    publications = published;
    snapshot = data;
    $('chat-restart').hidden = !data.needsRestart;
    if (changed) {
      renderQueue({ state: getState(), messages: data.messages, host: log, element, button, respond, scope, openReport: openDelivery,
        adjust: delivery => { if (sending || uploading) return; replyTo = undefined; adjustment = { key: delivery.key, title: delivery.encargo }; if (delivery.attachmentPreviews) attachments.restore(delivery.attachmentPreviews); else attachments.restoreIds(delivery.attachments || []); saveDraft(); controls(); form.scrollIntoView({ block: 'center' }); input.focus(); },
        retry: id => action('/api/encargos/reintentar-subida', { id }),
        resume: id => action('/api/encargos/retomar', { id }),
        // Mensaje nuevo con el encargo completo (ya interpretado) para Claude Code; la tarjeta original se conserva.
        cancel: id => action('/api/encargos/quitar', { id }),
        discard: delivery => action('/api/revisar', { key: delivery.key, decision: 'descartada', note: 'Descartado desde Encargos.',
          revision: getState()?.board.revision, ...(delivery.implementation?.commit ? { commit: delivery.implementation.commit } : {}) }),
        retryWithClaude: row => action('/api/chat', { id: crypto.randomUUID(), provider: 'claude-local', model: 'sonnet', mode: 'auto',
          text: String(row.title || row.source?.text || '').slice(0, 4000), ...(row.source?.scope ? { scope: row.source.scope } : {}) }),
        retryMessage: item => action('/api/chat', { id: item.id, provider: item.provider || 'codex', mode: item.mode, model: item.model, text: item.text, ...(item.explicitEngine ? { explicitEngine: true } : {}), ...(item.attachments?.length ? { attachments: item.attachments } : {}), ...(item.scope ? { scope: item.scope } : {}), ...(item.replyTo ? { replyTo: item.replyTo } : {}) }),
      });
    }
    controls();
    if (!leaving && visible()) timer = setTimeout(load, 1500);
  }
  async function action(path, body) {
    try { await api(path, 'POST', body); await load(); }
    catch (error) { feedback(error.message, true); }
  }

  function load() {
    if (leaving) return;
    if (!loading) loading = api('/api/chat').then(data => {
      if (loadError && form.querySelector('.form-message')?.textContent === loadError) formMessage(form);
      loadError = undefined;
      render(data);
    }).catch(error => {
      if (leaving) return;
      loadError = error.message;
      formMessage(form, error.message);
      if (visible()) timer = setTimeout(load, 2400);
    }).finally(() => { loading = null; });
    return loading;
  }
  async function loadModels(fresh = false) {
    if (refresh.disabled) return;
    refresh.disabled = true;
    const chosenProvider = provider.value;
    const previousModel = model.dataset.provider === chosenProvider ? model.value : '';
    model.replaceChildren(); controls();
    try {
      const result = await modelCatalog(chosenProvider, fresh);
      if (chosenProvider !== provider.value) return;
      if (chosenProvider === 'automatic') automaticHint = result.message || '';
      catalog = result.ready ? result.models : [];
      const stored = pending && !pending.order && (pending.provider || 'codex') === chosenProvider ? pending.model : '';
      model.replaceChildren(...catalog.map(modelOption));
      model.dataset.provider = chosenProvider;
      model.value = preferredModel(catalog, chosenProvider, previousModel, stored);
      modelStatus = catalog.length ? '' : result.ready ? 'El motor aún no devolvió el catálogo. Actualiza los modelos.' : result.message;
      if (snapshot) {
        const data = snapshot;
        snapshot = null;
        render(data);
      }
    } catch (error) { modelStatus = error.message; }
    finally { refresh.disabled = false; controls(); if (chosenProvider !== provider.value) loadModels(); }
  }
  async function loadOrderModels(selected = '', fresh = false) {
    const request = ++orderLoad;
    const engine = orderEngine();
    const pendingModel = pending?.provider === engine && pending.order?.provider === orderProvider.value
      && pending.order.model === selected ? selected : '';
    orderModels = [];
    orderModel.replaceChildren(new Option('Predeterminado', ''));
    orderStatus.textContent = '';
    controls();
    if (engine === 'automatic') return;
    try {
      const result = await modelCatalog(engine, fresh);
      if (request !== orderLoad) return;
      orderModels = result.ready ? result.models : [];
      orderModel.append(...orderModels.map(modelOption));
      if (orderProvider.value && !orderModels.length) orderStatus.textContent = result.message || 'El motor aún no devolvió sus modelos.';
    } catch (error) {
      if (request === orderLoad && orderProvider.value) orderStatus.textContent = error.message;
    } finally {
      if (request === orderLoad) {
        const available = orderModels.some(item => item.id === selected);
        if (pendingModel && !available) orderModel.append(new Option(pendingModel, pendingModel));
        if (available || pendingModel) orderModel.value = selected;
        controls();
      }
    }
  }
  function restoreOrder() {
    orderProvider.value = pending?.order?.provider || '';
    void loadOrderModels(pending?.order?.model);
  }
  orderProvider.addEventListener('change', () => loadOrderModels(orderModel.value));
  restoreOrder();
  provider.addEventListener('change', () => {
    try { localStorage.setItem('terrace-chat-provider', provider.value); } catch {}
    catalog = []; model.replaceChildren(); modelStatus = 'Consultando modelos…'; controls(); loadModels();
    if (!orderProvider.value) loadOrderModels(orderModel.value);
  });
  model.addEventListener('change', () => {
    try { localStorage.setItem(preference + '-' + provider.value, model.value); } catch {}
    controls();
  });
  orderModel.addEventListener('change', controls);
  mode.addEventListener('change', controls);
  refresh.addEventListener('click', () => { loadModels(true); loadOrderModels(orderModel.value, true); });
  window.addEventListener('terrace-claude-session', () => {
    if (['claude-local', 'automatic'].includes(provider.value)) loadModels();
    if (orderEngine() === 'claude-local') loadOrderModels(orderModel.value);
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const text = input.value.trim();
    const imageIds = attachments.ids();
    if (!text) return formMessage(form, 'Escribe un mensaje.');
    if (adjustment) {
      if (text.length > 2000) return formMessage(form, 'El ajuste admite hasta 2.000 caracteres. Acorta el texto; el borrador sigue guardado.');
      if (!pending || pending.key !== adjustment.key || pending.text !== text || JSON.stringify(pending.attachments || []) !== JSON.stringify(imageIds)) pending = { id: crypto.randomUUID(), key: adjustment.key, title: adjustment.title, text, attachments: imageIds, attachmentPreviews: attachments.items() };
      try { sessionStorage.setItem(scopedPendingKey(), JSON.stringify(pending)); } catch {}
      sending = true; controls(); formMessage(form);
      try {
        const submitted = pending;
        await api('/api/encargos/ajustes', 'POST', { id: submitted.id, key: submitted.key, note: text, attachments: submitted.attachments });
        pending = null;
        if (adjustment?.key === submitted.key) adjustment = undefined;
        if (input.value.trim() === text) { input.value = ''; attachments.restore(); }
        saveDraft();
        try { sessionStorage.removeItem(scopedPendingKey()); } catch {}
        await load();
      } catch (error) { formMessage(form, error.message); }
      finally { sending = false; controls(); }
      return;
    }
    mode.value = pending?.text === text ? pending.mode || 'auto' :
      snapshot?.messages.find(item => item.id === replyTo)?.mode === 'ask' ? 'ask' : 'auto';
    const source = snapshot?.messages.find(item => item.id === replyTo);
    const order = !source && (orderProvider.value || orderModel.value) ? composerChoice() : undefined;
    const engine = order ? orderEngine() : provider.value;
    const explicitEngine = Boolean(source?.explicitEngine || (order && ['codex', 'claude-local'].includes(engine)));
    const request = { ...(scope ? { scope } : {}), text, provider: source?.provider || engine,
      model: source?.model || (order ? orderChoice() : model.value), mode: mode.value,
      ...(explicitEngine ? { explicitEngine } : {}), ...(order ? { order } : {}), ...(replyTo ? { replyTo } : {}) };
    request.attachments = imageIds;
    if (!pending || JSON.stringify(pending.attachments || []) !== JSON.stringify(imageIds) ||
        JSON.stringify(pending.order) !== JSON.stringify(order) ||
        ['text', 'provider', 'model', 'mode', 'replyTo', 'scope', 'explicitEngine'].some(key => request[key] !== (key === 'provider' ? pending[key] || 'codex' : pending[key]))) {
      pending = { id: crypto.randomUUID(), ...request, attachmentPreviews: attachments.items() };
    }
    try { sessionStorage.setItem(scopedPendingKey(), JSON.stringify(pending)); } catch {}
    sending = true;
    formMessage(form);
    controls();
    try {
      if (loading) await loading;
      const { order: savedOrder, ...message } = pending;
      render(await api('/api/chat', 'POST', message));
      if (input.value.trim() === text && (source || order || model.value === request.model) && mode.value === request.mode) { input.value = ''; replyTo = undefined; attachments.restore(); saveDraft(); }
      pending = null;
      if (order) restoreOrder();
      mode.value = 'auto';
      try { sessionStorage.removeItem(scopedPendingKey()); } catch {}
      input.focus();
    } catch (error) { formMessage(form, error.message); }
    finally { sending = false; controls(); }
  });

  async function restartPanel() {
    restart.disabled = true;
    restart.textContent = 'Reiniciando…';
    try {
      await api('/api/chat/reiniciar', 'POST', {});
      for (let attempt = 0; attempt < 35; attempt++) {
        await pause(500);
        const data = await api('/api/chat').catch(() => null);
        if (data && !data.needsRestart) { location.reload(); return; }
      }
      throw new Error('El panel aún no responde. Abre el acceso directo de LA TERRAZA.');
    } catch (error) { feedback(error.message, true); }
    finally { restart.disabled = false; restart.textContent = 'Cargar actualización'; }
  }
  restart.addEventListener('click', restartPanel);
  return {
    restart: restartPanel,
    open() { load(); if (!catalog.length) loadModels(); },
    suggest(text) {
      if (sending || uploading || pending || replyTo || adjustment) {
        feedback('Termina el envío o la respuesta actual antes de incorporar la skill.', true);
        return;
      }
      if (!input.value.includes(text)) {
        const next = [input.value.trimEnd(), text].filter(Boolean).join('\n\n');
        if (input.maxLength > 0 && next.length > input.maxLength) {
          feedback('El borrador está al límite de longitud.', true);
          return;
        }
        input.value = next;
        saveDraft();
        controls();
      }
      location.hash = 'chat';
      requestAnimationFrame(() => input.focus());
    },
  };
}
