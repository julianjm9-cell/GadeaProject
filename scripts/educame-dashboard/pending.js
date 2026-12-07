import { icon } from './icons.js';

// Pendientes como ruta guiada: tu siguiente paso, lo que prepara la fábrica y áreas que se abren de una en una.
const areaInfo = {
  'B0 · Estado y operación': ['shield', 'Que todo funcione', 'Cola, despliegues, copias y avisos.', 'area-0'],
  'B1 · Herramientas y memoria': ['tool', 'Herramientas', 'Agentes, skills, conectores y memoria.', 'area-1'],
  'B2 · Medición y errores': ['chart', 'Medir', 'Visitas, errores y SEO.', 'area-2'],
  'B3 · Juegos y contenido': ['game', 'Juegos y temario', 'Mecánicas, contenido y corrección.', 'area-3'],
  'B4 · Marketing': ['send', 'Darte a conocer', 'Campañas, redes y vídeo.', 'area-4'],
  'B5 · Automatización': ['history', 'Automatizar', 'Rutinas que trabajan solas.', 'area-5'],
  'B6 · Nuevas apps': ['apps', 'Nuevas apps', 'Núcleo reutilizable y productos.', 'area-6'],
  Ideas: ['sparkles', 'Ideas', 'Para decidir con calma.', 'area-7'],
};
const statusLabels = { pending: 'Pendiente', later: 'Para después', done: 'Completado' };
const priorityRank = { alta: 0, media: 1, baja: 2, '': 3 };
const byPriority = (a, b) => priorityRank[a.priority] - priorityRank[b.priority];
const stages = [
  ['now', 'Ahora', 'Lo más importante de esta área.', item => item.status === 'pending' && item.priority === 'alta'],
  ['next', 'Después', 'Cuando lo anterior esté en marcha.', item => item.status === 'pending' && item.priority !== 'alta'],
  ['later', 'Más adelante', 'Aparcado a propósito.', item => item.status === 'later'],
];

export function setupPending({ api, element, formMessage }) {
  const $ = id => document.getElementById(id);
  const dialog = $('pending-dialog'), form = $('pending-form'), panel = $('pending-list'), filters = $('pending-filters');
  const message = $('pending-message');
  let items = [], meta = null, editing = null, busy = false, area = null, stepIndex = 0;

  const who = item => item.owner ? meta.owners[item.owner] : '';
  function options(select, entries, keepFirst = false) {
    select.replaceChildren(...(keepFirst ? [select.options[0]] : []));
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
      message.textContent = status === 'done' ? `¡Hecho! «${item.title}» completado.` : `«${item.title}» · ${statusLabels[status]}.`;
      await load();
    } catch (error) { message.textContent = error.message; if (trigger) trigger.disabled = false; }
    finally { busy = false; }
  }

  function openDialog(item = null) {
    editing = item;
    $('pending-dialog-title').textContent = item ? 'Editar pendiente' : 'Añadir pendiente';
    form.reset(); formMessage(form);
    const values = item || { kind: 'idea', block: area || 'Ideas', owner: '', priority: '', status: 'pending' };
    for (const field of ['title', 'detail', 'kind', 'block', 'owner', 'priority', 'status']) if (values[field] !== undefined) form.elements[field].value = values[field];
    dialog.showModal(); form.elements.title.focus();
  }

  // Fila compacta: círculo para completar, título y, al desplegar, el detalle y las acciones.
  function row(item) {
    const li = element('li', 'pending-row');
    li.dataset.status = item.status; li.dataset.kind = item.kind; li.dataset.id = item.id;
    const done = item.status === 'done';
    const check = element('button', 'pending-check'); check.type = 'button';
    check.setAttribute('aria-label', (done ? 'Reabrir: ' : 'Marcar hecho: ') + item.title);
    check.append(icon('check'));
    check.addEventListener('click', () => setStatus(item, done ? 'pending' : 'done', check));
    const details = element('details', 'pending-row-body');
    const summary = element('summary', '');
    const metaLine = element('span', 'pending-row-meta', [meta.kinds[item.kind], who(item)].filter(Boolean).join(' · '));
    summary.append(element('span', 'pending-row-title', item.title), metaLine);
    if (item.owner === 'propietario' && !done) summary.append(element('span', 'pending-you', 'Te toca'));
    const actions = element('div', 'pending-row-actions');
    const act = (label, handler, aria) => { const node = element('button', 'button quiet', label); node.type = 'button'; node.setAttribute('aria-label', aria); node.addEventListener('click', () => handler(node)); actions.append(node); };
    if (item.status === 'pending') act('Para después', node => setStatus(item, 'later', node), `Dejar para después: ${item.title}`);
    if (item.status === 'later') act('Retomar', node => setStatus(item, 'pending', node), `Retomar: ${item.title}`);
    act('Editar', () => openDialog(item), `Editar ${item.title}`);
    details.append(summary, element('p', 'pending-detail', item.detail || 'Sin detalle adicional.'), actions);
    li.append(check, details);
    return li;
  }

  function renderStep() {
    const mine = items.filter(x => x.owner === 'propietario' && x.status === 'pending').sort(byPriority);
    const actions = $('pending-step-actions');
    if (!mine.length) {
      $('pending-step-index').textContent = '';
      $('pending-step-title').textContent = 'Nada pendiente por tu parte';
      $('pending-step-detail').textContent = 'Cuando haya algo que solo puedas hacer tú, aparecerá aquí.';
      $('pending-step-area').hidden = true;
      actions.replaceChildren();
      return;
    }
    stepIndex %= mine.length;
    const item = mine[stepIndex];
    $('pending-step-index').textContent = `· ${stepIndex + 1} de ${mine.length}`;
    $('pending-step-title').textContent = item.title;
    $('pending-step-detail').textContent = item.detail;
    const [areaIcon, areaName, , areaColor] = areaInfo[item.block] || ['book', item.block || 'Ideas', '', 'area-7'];
    const chip = $('pending-step-area');
    chip.className = 'pending-step-area ' + areaColor;
    chip.replaceChildren(icon(areaIcon), document.createTextNode(areaName));
    chip.hidden = false;
    const done = element('button', 'button primary icon-label', 'Ya lo hice'); done.type = 'button';
    done.prepend(icon('check')); done.setAttribute('aria-label', `Marcar hecho: ${item.title}`);
    done.addEventListener('click', () => setStatus(item, 'done', done));
    actions.replaceChildren(done);
    if (mine.length > 1) {
      const next = element('button', 'button quiet', 'Ver otro paso'); next.type = 'button';
      next.addEventListener('click', () => { stepIndex += 1; renderStep(); });
      actions.append(next);
    }
  }

  function renderFactory() {
    const working = items.filter(x => x.status === 'pending' && x.owner && x.owner !== 'propietario').sort(byPriority).slice(0, 4);
    $('pending-factory-list').replaceChildren(...(working.length ? working.map(item => {
      const li = element('li', '');
      li.append(element('span', 'pending-avatar owner-' + item.owner, { codex: 'Cx', claude: 'Cl', agentes: 'A' }[item.owner] || '·'), element('span', '', item.title), element('small', '', who(item)));
      return li;
    }) : [element('li', 'muted', 'Sin trabajo asignado ahora mismo.')]));
  }

  function renderAreas() {
    $('pending-areas').replaceChildren(...meta.blocks.map(block => {
      const [iconName, name, description, color] = areaInfo[block] || ['book', block, '', 'area-7'];
      const all = items.filter(x => x.block === block);
      const open = all.filter(x => x.status !== 'done').length;
      const tile = element('button', 'pending-area ' + color); tile.type = 'button';
      tile.setAttribute('aria-pressed', String(area === block)); tile.dataset.block = block;
      const badge = element('span', 'pending-area-icon'); badge.append(icon(iconName));
      const bar = element('span', 'pending-bar small'); const fill = element('span');
      fill.style.width = (all.length ? (all.length - open) / all.length * 100 : 0) + '%'; bar.append(fill);
      const ring = element('span', 'pending-area-ring', open ? String(open) : '✓');
      ring.style.setProperty('--value', all.length ? Math.round((all.length - open) / all.length * 100) : 0);
      ring.setAttribute('aria-hidden', 'true');
      const top = element('span', 'pending-area-top'); top.append(badge, ring);
      tile.append(top, element('strong', '', name), element('span', 'pending-area-desc', description),
        element('span', 'pending-area-count', open ? `${open} por hacer` : 'Todo hecho'), bar);
      tile.addEventListener('click', () => { area = area === block ? null : block; render(); if (area) panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
      return tile;
    }));
    if (!area) { panel.replaceChildren(); panel.hidden = true; return; }
    panel.hidden = false;
    const [iconName, name, description, color] = areaInfo[area] || ['book', area, '', 'area-7'];
    const inArea = items.filter(x => x.block === area);
    const head = element('div', 'pending-panel-head ' + color);
    const title = element('h3', ''); title.append(icon(iconName), document.createTextNode(name));
    const close = element('button', 'button quiet', 'Cerrar'); close.type = 'button'; close.addEventListener('click', () => { area = null; render(); });
    head.append(element('div', ''), close); head.firstChild.append(title, element('p', 'muted', description));
    const parts = [head];
    for (const [key, label, hint, test] of stages) {
      const group = inArea.filter(test).sort(byPriority);
      if (!group.length) continue;
      const section = element('section', 'pending-stage stage-' + key);
      const heading = element('h4', ''); heading.append(document.createTextNode(label), element('small', '', String(group.length)));
      const list = element('ul', 'pending-rows'); list.append(...group.map(row));
      section.append(heading, element('p', 'muted', hint), list);
      parts.push(section);
    }
    const finished = inArea.filter(x => x.status === 'done');
    if (finished.length) {
      const done = element('details', 'pending-stage stage-done');
      done.append(element('summary', '', `Hecho (${finished.length})`));
      const list = element('ul', 'pending-rows'); list.append(...finished.map(row)); done.append(list);
      parts.push(done);
    }
    if (parts.length === 1) parts.push(element('p', 'muted pending-empty', 'Aún no hay nada en esta área.'));
    panel.replaceChildren(...parts);
  }

  function renderSearch() {
    const query = filters.elements.search.value.trim().toLocaleLowerCase();
    const status = filters.elements.status.value, owner = filters.elements.owner.value;
    const results = $('pending-search-results');
    if (!query && !status && !owner) { results.replaceChildren(element('li', 'muted pending-empty', 'Escribe algo o elige un filtro.')); return; }
    const shown = items.filter(x => (!status || x.status === status) && (!owner || x.owner === owner) && `${x.title} ${x.detail}`.toLocaleLowerCase().includes(query));
    results.replaceChildren(...(shown.length ? shown.map(row) : [element('li', 'muted pending-empty', 'No hay pendientes con estos filtros.')]));
  }

  function render() {
    if (!meta) return;
    const done = items.filter(x => x.status === 'done').length;
    const percent = items.length ? Math.round(done / items.length * 100) : 0;
    $('pending-percent').textContent = percent + ' %';
    $('pending-bar-fill').style.width = percent + '%';
    $('pending-count').textContent = `${done} de ${items.length} pasos hechos`;
    const route = $('pending-route'), marker = $('pending-marker');
    if (route?.getTotalLength) { const point = route.getPointAtLength(route.getTotalLength() * percent / 100); marker.setAttribute('cx', point.x); marker.setAttribute('cy', point.y); }
    const mine = items.filter(x => x.owner === 'propietario' && x.status === 'pending').length;
    $('pending-hero-tip').textContent = mine ? `Tienes ${mine} ${mine === 1 ? 'paso' : 'pasos'} que solo puedes dar tú. Empieza por el primero: lo demás espera ordenado por áreas.` :
      'No tienes nada pendiente por tu parte. Explora las áreas cuando quieras.';
    renderStep(); renderFactory(); renderAreas(); renderSearch();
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
  filters.addEventListener('input', renderSearch);
  filters.addEventListener('submit', event => event.preventDefault());
  return { open: load };
}
