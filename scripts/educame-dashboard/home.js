// Inicio: pedir algo, ver lo que necesita tu atención, lo que está en marcha y lo terminado hace poco.
// Usa la misma cola que Encargos (queueEntries) para que ambas pantallas cuenten lo mismo.
import { queueEntries } from './queue-view.js';

const labels = { queued: 'En cola', running: 'En curso', publishing: 'Subiendo a GitHub', fixing: 'Resolviéndolo solo',
  question: 'Necesita tu respuesta', attention: 'Necesita atención', completed: 'Completado' };
const tones = { queued: 'queued', running: 'working', publishing: 'working', fixing: 'working', question: 'attention', attention: 'attention', completed: 'done' };
const draftKey = 'terrace-home-draft';

export function setupHome({ api, element, getState }) {
  const $ = id => document.getElementById(id);
  const form = $('home-compose'), text = $('home-text'), target = $('home-app'), send = $('home-send');
  let messages = [], messagesAt = 0, loadingMessages, apps = [];
  const visible = () => !document.querySelector('[data-page="inicio"]').hidden;
  const when = value => {
    const at = Date.parse(value || ''); if (!at) return '';
    const minutes = Math.round((Date.now() - at) / 60000);
    if (minutes < 1) return 'ahora';
    if (minutes < 60) return 'hace ' + minutes + ' min';
    if (minutes < 24 * 60) return 'hace ' + Math.round(minutes / 60) + ' h';
    return new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' }).format(at);
  };
  const appName = id => apps.find(app => app.id === id)?.name || getState()?.projectProfiles?.[id]?.name || '';

  try { const saved = JSON.parse(localStorage.getItem(draftKey)); if (saved) { text.value = saved.text || ''; target.dataset.saved = saved.app || ''; } } catch {}
  const saveDraft = () => { try { localStorage.setItem(draftKey, JSON.stringify({ text: text.value, app: target.value })); } catch {} };
  const controls = () => { send.disabled = !text.value.trim(); };
  text.addEventListener('input', () => { saveDraft(); controls(); });
  target.addEventListener('change', saveDraft);
  text.addEventListener('keydown', event => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); form.requestSubmit(); } });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const value = text.value.trim(); if (!value) return;
    const app = apps.find(item => item.id === target.value);
    window.dispatchEvent(new CustomEvent('terrace-chat-send', { detail: { app: app?.id || '', area: 'app', name: app?.name, text: value } }));
    text.value = ''; saveDraft(); controls();
    location.hash = 'chat';
  });
  controls();
  api('/api/apps/catalogo').then(data => {
    apps = data.apps || [];
    const chosen = target.value || target.dataset.saved || '';
    target.replaceChildren(new Option('Cualquier app (lo decide LA TERRAZA)', ''), ...apps.map(app => new Option(app.name, app.id)));
    target.value = apps.some(app => app.id === chosen) ? chosen : '';
  }).catch(() => {});

  function item({ title, detail, status, label, href, action, at }) {
    const row = element('li', 'home-item');
    const copy = element('div', 'home-item-copy');
    copy.append(element('strong', '', title));
    if (detail) copy.append(element('span', 'home-item-detail', detail));
    const side = element('div', 'home-item-side');
    if (status) { const badge = element('span', 'home-badge', label || labels[status] || status); badge.dataset.tone = tones[status] || status; side.append(badge); }
    if (at) side.append(element('small', 'home-item-time', at));
    if (href) { const link = element('a', 'text-link', action || 'Ver →'); link.href = href; side.append(link); }
    row.append(copy, side);
    return row;
  }
  const empty = message => element('li', 'home-empty', message);
  const title = row => String(row.title || 'Encargo').replace(/\s+/g, ' ').slice(0, 160);
  const context = row => [appName(row.app), row.detail].filter(Boolean).join(' · ').slice(0, 220);

  function render() {
    const state = getState();
    if (!state || !visible()) return;
    const hour = new Date().getHours();
    $('home-greeting').textContent = (hour < 7 ? 'Buenas noches' : hour < 14 ? 'Buenos días' : hour < 21 ? 'Buenas tardes' : 'Buenas noches') + ' · ' +
      new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
    const entries = queueEntries(state, messages);
    const attention = entries.filter(row => ['question', 'attention'].includes(row.status));
    const running = entries.filter(row => ['running', 'publishing', 'fixing', 'queued'].includes(row.status));
    const done = entries.filter(row => row.status === 'completed').slice(0, 5);

    const alerts = attention.map(row => item({ title: title(row), detail: context(row), status: row.status,
      href: '#chat', action: row.status === 'question' ? 'Responder →' : 'Ver →' }));
    // Hostinger: cambios ya en GitHub que todavía no están publicados en la web.
    if (document.getElementById('deployment-chip')?.dataset.state === 'pending') alerts.push(item({ title: 'Hay cambios en GitHub sin publicar en la web',
      detail: 'Hostinger tiene una versión anterior. Revísalos y publícalos cuando quieras.', status: 'attention', label: 'Hostinger', href: '#cambios', action: 'Revisar →' }));
    $('home-attention').replaceChildren(...(alerts.length ? alerts : [empty('Nada pendiente. Si un agente necesita una respuesta, aparecerá aquí.')]));
    $('home-attention-count').textContent = alerts.length ? String(alerts.length) : '';
    $('home-running').replaceChildren(...(running.length ? running.slice(0, 6).map(row => item({ title: title(row), detail: context(row), status: row.status })) :
      [empty('No hay trabajo en marcha. Escribe arriba lo que necesitas.')]));
    $('home-done').replaceChildren(...(done.length ? done.map(row => item({ title: title(row), detail: appName(row.app), status: 'completed',
      label: row.detail?.startsWith('Guardado en GitHub') ? 'En GitHub' : 'Completado', at: when(row.at) })) : [empty('Aquí aparecerán los encargos terminados.')]));
    const parts = [running.length && running.length + (running.length === 1 ? ' encargo en marcha' : ' encargos en marcha'),
      alerts.length && alerts.length + (alerts.length === 1 ? ' cosa necesita tu atención' : ' cosas necesitan tu atención')].filter(Boolean);
    $('home-summary').textContent = parts.length ? parts.join(' · ') : 'Todo al día.';
  }
  async function refreshMessages() {
    if (loadingMessages || Date.now() - messagesAt < 10000) return;
    loadingMessages = api('/api/chat').then(data => { messages = data.messages || []; messagesAt = Date.now(); render(); }).catch(() => {}).finally(() => { loadingMessages = null; });
  }
  window.addEventListener('terrace-panel-state', () => { if (visible()) { render(); refreshMessages(); } });
  window.addEventListener('hashchange', () => { if (visible()) { messagesAt = 0; refreshMessages(); render(); } });
  return { render };
}
