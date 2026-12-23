import { executionUsage } from './execution-usage.mjs';
import { taskLineage } from './task-lineage.mjs';

const failing = new Set(['fallido', 'bloqueado', 'interrumpido', 'borrador']);
const engines = { codex: 'Codex local', 'claude-local': 'Claude Code', openai: 'OpenAI API', claude: 'Claude API' };

function consumptionLabel(consumption) {
  const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 4 });
  if (consumption?.tokens !== undefined) {
    return number.format(consumption.tokens) + ' tokens' + (consumption.partial ? ' (registro parcial)' : '');
  }
  return consumption?.quotas?.map(({ percent, window }) =>
    number.format(percent) + ' % de la cuota ' + (window === 'daily' ? 'diaria' : 'semanal')).join(' · ') || 'Sin datos';
}
export function queueEntries(state, messages = []) {
  if (!state) return [];
  const entries = [], seen = new Set();
  const lineage = taskLineage(state.batches || []);
  const continued = new Set((state.batches || []).flatMap(batch => batch.tasks.map(task => task.continuar)).filter(Boolean));
  function hasImages(item) {
    return Boolean(item?.attachments?.length || item?.attachmentPreviews?.length);
  }
  function requestInfo(message) {
    const seen = new Set();
    let images = hasImages(message);
    while (message?.replyTo && !seen.has(message.id)) {
      seen.add(message.id);
      const parent = messages.find(item => item.id === message.replyTo);
      if (!parent || (parent.scope || '') !== (message.scope || '')) break;
      message = parent;
      images ||= hasImages(parent);
    }
    return { title: message?.text, hasImages: images };
  }
  for (const batch of state.batches || []) for (const task of batch.tasks) {
    if (seen.has(task.id) || continued.has(task.id)) continue;
    seen.add(task.id);
    const ancestors = lineage.ancestors(task.id);
    const source = messages.find(message => message.batchId === batch.id) || messages.find(message =>
      (message.taskIds || [message.taskId]).some(id => ancestors.includes(id)));
    const delivery = state.history.find(item => item.id === task.id && item.mode === batch.mode);
    const record = state.executionRecords?.[batch.mode + '/' + task.id];
    const push = state.board.pushes?.['implementacion/' + task.id];
    const uploaded = push?.integratedRevision &&
      (!(record || delivery) || push.commit === (record ? record.commit : delivery.implementation?.commit));
    const attempt = state.automaticUploads?.[task.id];
    const job = batch.jobs[task.id];
    const draftReady = batch.mode === 'real' && job?.status === 'borrador';
    const external = job?.externalCompletion;
    const resolved = /^[a-f0-9]{40}$/.test(external?.revision || '') && typeof external.summary === 'string';
    let status = 'queued', detail = 'Empezará automáticamente cuando llegue su turno.';
    const review = state.board.reviews?.[delivery?.key || 'implementacion/' + task.id];
    if (batch.cancelled) { status = 'cancelled'; detail = 'Quitado de la cola sin ejecutarse.'; }
    else if (review?.decision === 'descartada' && !uploaded) { status = 'cancelled'; detail = 'Descartado. Su copia sigue guardada en Cambios.'; }
    else if (resolved) { status = 'completed'; detail = external.summary + ' · GitHub ' + external.revision.slice(0, 7); }
    else if (uploaded) { status = push.undoneRevision ? 'undone' : 'completed'; detail = push.undoneRevision ? 'Se ha deshecho esta subida.' : 'Guardado en GitHub · ' + push.integratedRevision.slice(0, 7); }
    else if (['failed', 'attention'].includes(attempt?.state)) { status = 'attention'; detail = attempt.message; }
    else if (attempt?.state === 'uploading') { status = 'publishing'; detail = 'Comprobando e integrando los cambios para subirlos a GitHub.'; }
    else if (draftReady) { status = 'completed'; detail = 'Resultado disponible.'; }
    else if (batch.state === 'paused' || failing.has(job?.status)) { status = 'attention'; detail = job?.error || batch.error || delivery?.error || 'El encargo necesita una corrección. Su copia sigue guardada.'; }
    else if (batch.state === 'finished') {
      if (batch.mode !== 'implementacion') { status = 'completed'; detail = 'Resultado disponible.'; }
      else if (record?.verified ?? delivery?.implementation?.verified) { status = 'publishing'; detail = 'Se está preparando la subida automática a GitHub.'; }
      else { status = 'attention'; detail = delivery?.error || 'No se ha podido completar el encargo. Su copia sigue guardada.'; }
    } else if (job?.status === 'en curso' || (job?.status === 'completado' && batch.state === 'running')) { status = 'running'; detail = 'El agente está implementando y comprobando el encargo.'; }
    if (status === 'running' && job?.progress?.message) detail = job.progress.message;
    const execution = state.activeExecutions?.find(item => item.id === task.id && item.mode === batch.mode);
    if (execution && status === 'attention') {
      status = 'running';
      detail = 'El agente está corrigiendo el encargo.';
    }
    // Piloto automático: o lo resuelve solo o pregunta. No quedan estados sin salida.
    const pilot = state.autopilot, autoTask = pilot?.tasks?.[task.id], question = pilot?.questions?.[task.id];
    const pilotApplies = Boolean(pilot) && batch.mode === 'implementacion' &&
      (!pilot.since || (batch.finishedAt || batch.queuedAt || batch.startedAt || '') >= pilot.since);
    const manualResume = Boolean(pilotApplies && batch.state === 'paused' && status === 'attention' && pilot.resumed?.[batch.id] && !question);
    if (pilotApplies && !['completed', 'undone', 'cancelled'].includes(status)) {
      if (question) { status = 'question'; detail = question.text; }
      else if (manualResume) detail = pilot.resumeWait?.[batch.id]?.message || batch.error || 'El lote sigue en pausa. Puedes retomarlo desde la copia guardada.';
      else if (batch.state === 'paused' && status === 'attention') {
        status = 'fixing';
        const wait = pilot.resumeWait?.[batch.id];
        detail = wait ? wait.message + ' Volveré a comprobar la conexión en un minuto.' : 'Esperando para retomar el lote guardado.';
      }
      else if (status === 'attention') { status = 'fixing'; detail = 'Lo estoy resolviendo solo: preparo un ajuste automático con lo que falta.'; }
    }
    if (autoTask && ['queued', 'running', 'fixing'].includes(status)) detail = (autoTask.round ? `Objetivo · iteración ${autoTask.round} de ${pilot.maxRounds} · ` : 'Reintento automático · ') + detail;
    entries.push({ id: task.id, title: lineage.tasks.get(ancestors.at(-1))?.task.encargo || task.encargo, app: task.app,
      agent: execution ? execution.agentName : record?.agentName || delivery?.agentName || task.agentName,
      engine: batch.mode === 'prueba' ? undefined : execution?.provider || record?.provider || delivery?.provider || batch.engine,
      consumption: batch.mode === 'prueba' ? null : record ? record.consumption : delivery ? executionUsage(delivery) : job?.consumption,
      status, detail, at: batch.queuedAt || batch.startedAt, batch, delivery, source, attachmentPreviews: task.attachmentPreviews,
      hasImages: requestInfo(source).hasImages || ancestors.some(id => hasImages(lineage.tasks.get(id)?.task)),
      clarification: source?.replyTo ? source.text : undefined, progressAt: status === 'running' ? job?.progress?.at : undefined,
      // Un encargo ya completado (en GitHub o cerrado desde el repositorio) no ofrece reintentar su subida fallida.
      pilot: pilotApplies, pilotQuestion: Boolean(question) && pilotApplies, manualResume,
      publicationRetry: !pilotApplies && attempt?.state === 'failed' && !['completed', 'undone', 'cancelled'].includes(status) });
  }
  for (const message of messages) {
    // Un lote antiguo omitido conserva su recibo de chat, como antes.
    if (message.batchId && (state.batches || []).some(batch => batch.id === message.batchId)) continue;
    // Una pregunta ya respondida sigue en la tarjeta de su respuesta; no pide nada más.
    if (message.state === 'question' && message.answeredBy) continue;
    // Older chat receipts remain visible even after their batch leaves the recent window.
    const ids = message.taskIds || (message.proposal ? [message.taskId] : []);
    if (ids.length && ids.every(id => continued.has(id))) continue;
    const receipts = message.publicationReceipts || ids.map(id => state.board.pushes?.['implementacion/' + id]).filter(Boolean);
    const published = ids.length && receipts.length >= ids.length && receipts.every(item => item.revision || item.integratedRevision);
    const record = ids.length === 1 ? state.executionRecords?.['implementacion/' + ids[0]] : undefined;
    const legacyDelivery = ids.length === 1 ? state.history.find(item => item.key === 'implementacion/' + ids[0]) : undefined;
    // Older chat adapters could store zero even when the response had no usage.
    const chatConsumption = message.consumption === undefined && message.tokens !== 0
      ? executionUsage(message) : message.consumption;
    entries.push({ id: message.id, ...requestInfo(message), source: message, at: message.at, pilot: Boolean(state.autopilot),
      agent: record?.agentName || legacyDelivery?.agentName,
      engine: record?.provider || legacyDelivery?.provider || message.provider || 'codex',
      consumption: message.batchId || ids.length ? record ? record.consumption : executionUsage(legacyDelivery) : chatConsumption,
      clarification: message.replyTo ? message.text : undefined,
      status: published ? (receipts.every(item => item.undoneRevision) ? 'undone' : 'completed') :
        ({ queued: 'queued', working: 'running', question: 'question', error: 'attention', answer: 'completed' })[message.state] || 'attention',
      detail: message.reply || (message.state === 'queued' ? 'Mensaje guardado en la cola.' : 'Entendiendo tu petición…') });
  }
  const order = { question: 0, running: 1, publishing: 1, fixing: 1, attention: 2, queued: 3, completed: 4, undone: 4, cancelled: 5 };
  return entries.sort((a, b) => order[a.status] - order[b.status] || (b.at || '').localeCompare(a.at || ''));
}

export function renderQueue({ state, messages, host, element, button, respond, retry, resume, retryMessage, adjust, openReport, retryWithClaude, cancel, discard, scope = '' }) {
  const expanded = new Set([...host.querySelectorAll('article[data-order-id]')]
    .filter(card => card.querySelector('details')?.open).map(card => card.dataset.orderId));
  const labels = { queued: 'En cola', running: 'En curso', publishing: 'Subiendo a GitHub', completed: 'Completado',
    question: 'Necesita tu respuesta', attention: 'Necesita atención', fixing: 'Resolviéndolo solo', undone: 'Deshecho', cancelled: 'Retirado' };
  const entries = queueEntries(state, messages).filter(row => !scope || row.source?.scope === scope);
  for (const [id, statuses] of [['queue-waiting', ['queued']], ['queue-active', ['running', 'publishing', 'fixing']], ['queue-done', ['completed']]]) {
    document.getElementById(id).textContent = entries.filter(row => statuses.includes(row.status)).length;
  }
  host.replaceChildren(...entries.map(row => {
    const card = element('article', 'order-card order-' + row.status);
    card.dataset.orderId = row.id;
    const heading = element('div', 'order-heading'), copy = element('div');
    copy.append(element('small', 'order-meta', [state?.projectProfiles?.[row.app]?.name || row.app,
      row.agent, engines[row.engine] || (row.status === 'running' ? 'Motor sin datos' : ''),
      row.at && new Date(row.at).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })].filter(Boolean).join(' · ')),
      element('h3', '', row.title));
    heading.append(copy, element('span', 'order-status', labels[row.status]));
    let detailText = row.detail;
    if (row.source?.retryable) detailText = 'Este mensaje antiguo no llegó a ejecutarse. Puedes reintentarlo.';
    else if (/^Falta la entrega de /.test(detailText || '')) detailText = 'Depende de otro encargo que todavía necesita una corrección.';
    else if (/La revisión conserva puntos pendientes/.test(detailText || '')) detailText = 'Quedan ajustes pendientes. Pide al agente que los resuelva desde esta tarjeta.';
    card.append(heading, element('p', 'order-detail', detailText));
    if (['completed', 'undone'].includes(row.status)) card.append(element('p', 'order-meta', 'Consumo · ' + consumptionLabel(row.consumption)));
    if (row.clarification) card.append(element('p', 'muted', 'Tu respuesta: ' + row.clarification));
    if (row.progressAt) card.append(element('small', 'order-meta', 'Último avance: ' + new Date(row.progressAt).toLocaleTimeString('es-ES')));
    if (row.source?.selection) card.append(element('p', 'muted', row.source.selection.reason));
    const references = row.attachmentPreviews || row.source?.attachmentPreviews || [];
    if (references.length) {
      const images = element('div', 'order-images');
      images.setAttribute('aria-label', 'Referencias del encargo');
      for (const item of references) {
        if (!/^[a-f0-9]{64}$/.test(item.id) || item.url !== '/api/chat/imagenes/' + item.id) continue;
        const link = element('a'); link.href = item.url; link.target = '_blank'; link.rel = 'noopener';
        link.setAttribute('aria-label', 'Ampliar ' + item.name);
        const image = element('img'); image.src = item.url; image.alt = item.name; image.loading = 'lazy'; link.append(image); images.append(link);
      }
      card.append(images);
    }
    const actions = element('div', 'actions');
    if (row.pilot) {
      // Solo un lote que sigue en pausa tras la recuperación requiere reanudación manual.
      if (row.manualResume && resume) actions.append(button('Retomar', () => resume(row.batch.id)));
      if (row.status === 'question') {
        card.querySelector('.order-detail').replaceWith(element('p', 'order-question', detailText));
        const answer = row.pilotQuestion && row.delivery?.key ? () => adjust(row.delivery) : row.source && !row.source.answeredBy ? () => respond(row.source) : null;
        if (answer) actions.append(button('Responder', answer));
        if (discard && row.delivery?.key) actions.append(button('Descartar', () => discard(row.delivery)));
      }
      if (cancel && row.status === 'queued' && row.batch?.state === 'queued') actions.append(button('Quitar de la cola', () => cancel(row.batch.id)));
      if (row.status === 'completed' && row.app && row.app !== 'control' && row.delivery?.implementation) {
        card.append(element('p', 'muted', 'Ya está en GitHub. Para que se vea en la web, confirma la publicación en Cambios.'));
        const link = element('a', 'button secondary', 'Publicar en Hostinger'); link.href = '#cambios';
        actions.append(link);
      }
      if (actions.childElementCount) card.append(actions);
    }
    else if (row.delivery?.mode === 'real') actions.append(button('Ver resultado', () => openReport(row.delivery)));
    if (row.pilot) { /* acciones ya colocadas arriba, antes del resultado */ }
    else if (row.source?.state === 'question' && !row.source.answeredBy) actions.append(button('Responder', () => respond(row.source)));
    if (row.pilot) { /* sin reintentos manuales */ }
    else if (row.publicationRetry) actions.append(button('Reintentar', () => retry(row.id)));
    else if (row.status !== 'completed' && row.batch?.state === 'paused') actions.append(button('Retomar', () => resume(row.batch.id)));
    else if (row.source?.retryable) actions.append(button('Reintentar', () => retryMessage(row.source)));
    else if (['attention', 'completed'].includes(row.status) && row.delivery?.implementation && !row.delivery.externalCompletion) actions.append(button('Pedir ajuste', () => adjust(row.delivery)));
    else if (row.status === 'attention' && row.source && !row.source.answeredBy) actions.append(button('Pedir ajuste', () => respond(row.source)));
    // Si Codex no pudo terminar (sin crédito, sandbox…), el mismo encargo se repite con Claude Code.
    if (!row.pilot && discard && row.status === 'attention' && row.delivery?.key) actions.append(button('Descartar', () => discard(row.delivery)));
    if (!row.pilot && cancel && row.status === 'queued' && row.batch?.state === 'queued') actions.append(button('Quitar de la cola', () => cancel(row.batch.id)));
    // Un solo reintento: si ya hay un mensaje de Claude con el mismo encargo vivo, no se ofrece otro.
    const retried = (messages || []).some(item => item.provider === 'claude-local' && item.text === row.title && item.state !== 'error');
    if (!row.pilot && retryWithClaude && !retried && row.status === 'attention' && (row.batch?.engine || row.source?.provider || 'codex') === 'codex') {
      if (row.hasImages) card.append(element('p', 'muted', 'Claude Code no admite imágenes adjuntas en este panel.'));
      else actions.append(button('Repetir con Claude', () => retryWithClaude(row)));
    }
    const draft = row.delivery?.draft;
    const result = draft?.entrega || draft?.resumen;
    if (result || row.delivery?.checks?.length || draft?.comprobaciones?.length || draft?.pendientes?.length || draft?.notas?.length) {
      const detail = element('details', 'order-result');
      detail.open = expanded.has(row.id);
      detail.append(element('summary', '', 'Resultado y comprobaciones'));
      if (result) detail.append(element('p', '', result));
      for (const [title, items] of [
        ['Comprobaciones indicadas por el agente', draft?.comprobaciones],
        ['Pruebas registradas por el panel', Array.isArray(row.delivery?.checks) ? row.delivery.checks.map(check => `${check.passed ? 'Pasó' : 'No pasó'} · ${check.command}`) : []],
        ['Pendientes indicados por el agente', draft?.pendientes],
        ['Notas para ti', draft?.notas],
      ]) {
        if (!Array.isArray(items) || !items.length) continue;
        const list = element('ul');
        list.append(...items.map(item => element('li', '', item)));
        detail.append(element('h4', '', title), list);
      }
      card.append(detail);
    }
    if (!row.pilot && actions.childElementCount) card.append(actions);
    return card;
  }));
  if (!entries.length) host.append(element('p', 'queue-empty', 'Tu cola está vacía. Escribe arriba el primer encargo.'));
}
