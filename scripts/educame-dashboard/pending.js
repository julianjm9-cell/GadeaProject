import { icon } from './icons.js';

// Pendientes: resumen de avance, lo que toca al propietario, pestañas por tipo y grupos por área.
const areaInfo = {
  'B0 · Estado y operación': ['shield', 'Que la fábrica funcione: cola, despliegues, copias y avisos.'],
  'B1 · Herramientas y memoria': ['tool', 'Agentes, skills, conectores y memoria compartida.'],
  'B2 · Medición y errores': ['chart', 'Saber qué pasa: visitas, errores y SEO.'],
  'B3 · Juegos y contenido': ['game', 'Juegos, temario y corrección educativa.'],
  'B4 · Marketing': ['send', 'Campañas, redes y vídeo por app.'],
  'B5 · Automatización': ['history', 'Rutinas que trabajan solas, siempre con tu aprobación.'],
  'B6 · Nuevas apps': ['apps', 'Núcleo reutilizable y productos nuevos.'],
  Ideas: ['sparkles', 'Lo que se te ocurra, para decidirlo después.'],
};
const tabs = [['all', 'Todo'], ['linea', 'Líneas de trabajo'], ['agente', 'Agentes'], ['rutina', 'Automatizaciones'],
  ['herramientas', 'Conectores y skills'], ['tarea', 'Tareas y decisiones'], ['idea', 'Ideas']];
const statusLabels = { pending: 'Pendiente', later: 'Para después', done: 'Completado' };
const priorityRank = { alta: 0, media: 1, baja: 2, '': 3 };
const statusRank = { pending: 0, later: 1, done: 2 };
const inTab = (item, tab) => tab === 'all' || (tab === 'herramientas' ? ['conector', 'skill'].includes(item.kind) : item.kind === tab);

export function setupPending({ api, element, formMessage }) {
  const $ = id => document.getElementById(id);
  const dialog = $('pending-dialog'), form = $('pending-form'), list = $('pending-list'), filters = $('pending-filters');
  const message = $('pending-message');
  let items = [], meta = null, editing = null, busy = false, tab = 'all';

  const tag = (className, text) => element('span', 'pending-tag ' + className, text);
  const iconLabel = (name, text, className = '') => { const node = element('span', ('icon-label ' + className).trim()); node.append(icon(name), document.createTextNode(text)); return node; };
  function options(select, entries, keepFirst = false) {
    if (!keepFirst) select.replaceChildren();
    else select.replaceChildren(select.options[0]);
    for (const [value, label] of entries) { const option = element('option', '', label); option.value = value; select.append(option); }
  }

  function guide(text) {
    const root = $('pending-guide');
    if (root.childNodes.length) return;
    for (const section of text.split(/^## /m).slice(1)) {
      const [heading, ...lines] = section.split('\n');
      const details = element('details', 'pending-reference'); details.append(element('summary', '', heading));
      let code = false;
      for (let line of lines) {
        if (line.startsWith('```')) { code = !code; continue; }
        if (code || !line.trim() || /^\|[\s:|-]+\|$/.test(line)) continue;
        line = line.replace(/^#{1,4} /, '').replace(/\*\*/g, '').replace(/`/g, '').replace(/^\| | \|$/g, '').replace(/ \| /g, ' · ');
        const paragraph = element('p', 'pending-detail'); let cursor = 0;
        for (const match of line.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)) {
          paragraph.append(document.createTextNode(line.slice(cursor, match.index)));
          if (/^https?:\/\//i.test(match[2])) { const a = element('a', 'text-link', match[1]); a.href = match[2]; a.target = '_blank'; a.rel = 'noopener noreferrer'; paragraph.append(a); }
          else paragraph.append(document.createTextNode(match[1]));
          cursor = match.index + match[0].length;
        }
        paragraph.append(document.createTextNode(line.slice(cursor))); details.append(paragraph);
      }
      root.append(details);
    }
  }

  async function setStatus(item, status, trigger) {
    if (busy) return;
    busy = true; if (trigger) trigger.disabled = true;
    try {
      await api(`/api/pendientes/${item.id}`, 'PUT', { ...item, status });
      message.textContent = `«${item.title}» · ${statusLabels[status]}.`;
      await load();
    } catch (error) { message.textContent = error.message; if (trigger) trigger.disabled = false; }
    finally { busy = false; }
  }

  function openDialog(item = null) {
    editing = item;
    $('pending-dialog-title').textContent = item ? 'Editar pendiente' : 'Añadir pendiente';
    form.reset(); formMessage(form);
    const values = item || { kind: tab !== 'all' && tab !== 'herramientas' ? tab : 'idea', block: 'Ideas', owner: '', priority: '', status: 'pending' };
    for (const field of ['title', 'detail', 'kind', 'block', 'owner', 'priority', 'status']) if (values[field] !== undefined) form.elements[field].value = values[field];
    dialog.showModal(); form.elements.title.focus();
  }

  function card(item) {
    const article = element('article', 'pending-card');
    article.dataset.status = item.status; article.dataset.kind = item.kind; article.dataset.id = item.id;
    const tags = element('div', 'pending-tags');
    tags.append(tag('kind-' + item.kind, meta.kinds[item.kind] || item.kind));
    if (item.owner) tags.append(tag('owner-' + item.owner, meta.owners[item.owner]));
    if (item.priority && item.status !== 'done') tags.append(tag('priority-' + item.priority, 'Prioridad ' + meta.priorities[item.priority].toLowerCase()));
    if (item.status !== 'pending') tags.append(tag('status-' + item.status, statusLabels[item.status]));
    const title = element('h3', '', item.title);
    const body = item.detail && item.detail.length > 170 ? element('details', 'pending-more') : null;
    if (body) body.append(element('summary', '', item.detail.slice(0, 150).replace(/\s+\S*$/, '') + '…'), element('p', 'pending-detail', item.detail));
    const actions = element('div', 'pending-actions');
    const act = (label, className, handler, aria) => { const node = element('button', 'button ' + className, label); node.type = 'button'; node.setAttribute('aria-label', aria); node.addEventListener('click', () => handler(node)); actions.append(node); };
    if (item.status !== 'done') act('Hecho', 'pending-done', node => setStatus(item, 'done', node), `Marcar hecho: ${item.title}`);
    if (item.status === 'pending') act('Para después', 'quiet', node => setStatus(item, 'later', node), `Dejar para después: ${item.title}`);
    if (item.status !== 'pending') act('Reabrir', 'quiet', node => setStatus(item, 'pending', node), `Reabrir: ${item.title}`);
    act('Editar', 'quiet', () => openDialog(item), `Editar ${item.title}`);
    article.append(tags, title, body || element('p', 'pending-detail', item.detail || 'Sin detalle adicional.'), actions);
    return article;
  }

  function render() {
    if (!meta) return;
    const query = filters.elements.search.value.trim().toLocaleLowerCase();
    const status = filters.elements.status.value, owner = filters.elements.owner.value;
    const done = items.filter(x => x.status === 'done').length;
    const percent = items.length ? Math.round(done / items.length * 100) : 0;
    $('pending-percent').textContent = percent + ' %';
    $('pending-bar-fill').style.width = percent + '%';
    $('pending-count').textContent = `${done} de ${items.length} completados`;
    const mine = items.filter(x => x.owner === 'propietario' && x.status === 'pending')
      .sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);
    const stats = [['pending', 'Pendientes', items.filter(x => x.status === 'pending').length, { status: 'pending', owner: '' }],
      ['mine', 'Te tocan a ti', mine.length, { status: 'pending', owner: 'propietario' }],
      ['later', 'Para después', items.filter(x => x.status === 'later').length, { status: 'later', owner: '' }],
      ['done', 'Completados', done, { status: 'done', owner: '' }]];
    $('pending-stats').replaceChildren(...stats.map(([key, label, count, preset]) => {
      const node = element('button', 'pending-stat stat-' + key); node.type = 'button';
      node.setAttribute('aria-pressed', String(status === preset.status && owner === preset.owner));
      node.append(element('strong', '', String(count)), element('span', '', label));
      node.addEventListener('click', () => { filters.elements.status.value = preset.status; filters.elements.owner.value = preset.owner; tab = 'all'; render(); });
      return node;
    }));
    $('pending-mine').hidden = !mine.length;
    $('pending-mine-list').replaceChildren(...mine.map(item => {
      const row = element('li', 'pending-mine-item');
      const text = element('div', ''); text.append(element('strong', '', item.title));
      if (item.priority) text.append(tag('priority-' + item.priority, meta.priorities[item.priority]));
      const doneButton = element('button', 'button pending-done', 'Hecho'); doneButton.type = 'button';
      doneButton.setAttribute('aria-label', `Marcar hecho: ${item.title}`);
      doneButton.addEventListener('click', () => setStatus(item, 'done', doneButton));
      const view = element('button', 'button quiet', 'Ver'); view.type = 'button'; view.setAttribute('aria-label', `Ver ${item.title}`);
      view.addEventListener('click', () => openDialog(item));
      row.append(text, element('div', 'pending-mine-actions')); row.lastChild.append(view, doneButton);
      return row;
    }));
    const matches = x => (status === 'open' ? x.status !== 'done' : !status || x.status === status) && (!owner || x.owner === owner) &&
      `${x.title} ${x.detail}`.toLocaleLowerCase().includes(query);
    $('pending-tabs').replaceChildren(...tabs.map(([key, label]) => {
      const node = element('button', 'pending-tab'); node.type = 'button';
      node.setAttribute('aria-pressed', String(tab === key));
      node.append(element('span', '', label), element('small', '', String(items.filter(x => inTab(x, key) && matches(x)).length)));
      node.addEventListener('click', () => { tab = key; render(); });
      return node;
    }));
    const shown = items.filter(x => inTab(x, tab) && matches(x));
    const groups = meta.blocks.map(block => {
      const all = items.filter(x => x.block === block && inTab(x, tab));
      const visible = shown.filter(x => x.block === block)
        .sort((a, b) => statusRank[a.status] - statusRank[b.status] || priorityRank[a.priority] - priorityRank[b.priority]);
      if (!visible.length) return null;
      const [iconName, description] = areaInfo[block] || ['book', ''];
      const [code, name] = block.includes(' · ') ? block.split(' · ') : ['', block];
      const group = element('details', 'pending-group'); group.open = true; group.dataset.block = block;
      const summary = element('summary', 'pending-group-head');
      const heading = element('div', 'pending-group-title');
      const titleRow = element('h2', ''); titleRow.append(icon(iconName), document.createTextNode(name));
      if (code) titleRow.append(element('small', 'pending-code', code));
      heading.append(titleRow, element('p', 'muted', description));
      const finished = all.filter(x => x.status === 'done').length;
      const progress = element('div', 'pending-group-progress');
      const bar = element('div', 'pending-bar small'); const fill = element('span'); fill.style.width = (all.length ? finished / all.length * 100 : 0) + '%'; bar.append(fill);
      progress.append(element('span', '', `${all.length - finished} por hacer · ${finished} hechos`), bar);
      summary.append(heading, progress);
      const grid = element('div', 'pending-items'); grid.append(...visible.map(card));
      group.append(summary, grid);
      return group;
    }).filter(Boolean);
    list.replaceChildren(...(groups.length ? groups : [element('p', 'empty pending-empty', 'No hay pendientes con estos filtros.')]));
  }

  async function load() {
    try {
      const data = await api('/api/pendientes');
      items = data.items; guide(data.guide);
      if (!meta) {
        meta = data;
        options(form.elements.kind, Object.entries(data.kinds));
        options(form.elements.block, data.blocks.map(block => [block, block]));
        options(form.elements.owner, Object.entries(data.owners));
        options(form.elements.priority, Object.entries(data.priorities));
        options(filters.elements.owner, Object.entries(data.owners).filter(([value]) => value), true);
      }
      render();
    } catch (error) { message.textContent = error.message; }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault(); if (busy) return;
    if (!form.elements.title.value.trim()) { form.elements.title.focus(); return formMessage(form, 'Escribe un título.'); }
    busy = true; const submit = form.querySelector('[type=submit]'); submit.disabled = true;
    try {
      const input = { ...Object.fromEntries(new FormData(form)), ...(editing ? { revision: editing.revision } : {}) };
      await api(editing ? `/api/pendientes/${editing.id}` : '/api/pendientes', editing ? 'PUT' : 'POST', input);
      dialog.close(); editing = null;
      message.textContent = 'Pendiente guardado. No se ha iniciado ningún encargo.';
      await load();
    } catch (error) { formMessage(form, error.message); }
    finally { busy = false; submit.disabled = false; }
  });
  $('pending-cancel').addEventListener('click', () => { dialog.close(); editing = null; });
  $('pending-add').addEventListener('click', () => openDialog());
  filters.addEventListener('input', render);
  filters.addEventListener('submit', event => event.preventDefault());
  return { open: load };
}
