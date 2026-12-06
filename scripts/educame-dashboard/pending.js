export function setupPending({ api, element }) {
  const form = document.querySelector('#pending-form'), list = document.querySelector('#pending-list');
  const message = document.querySelector('#pending-message'), filters = document.querySelector('#pending-filters');
  let items = [], editing = null, busy = false;
  function guide(text) {
    const root = document.querySelector('#pending-guide');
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
  function reset() { editing = null; form.reset(); document.querySelector('#pending-cancel').hidden = true; }
  function render() {
    const query = filters.elements.search.value.toLocaleLowerCase();
    const shown = items.filter(x => (!filters.elements.block.value || x.block === filters.elements.block.value) && (!filters.elements.status.value || x.status === filters.elements.status.value) && `${x.title} ${x.detail}`.toLocaleLowerCase().includes(query));
    document.querySelector('#pending-count').textContent = `${items.filter(x => x.status === 'pending').length} pendientes · ${items.filter(x => x.status === 'done').length} completados · ${items.filter(x => x.status === 'later').length} para después`;
    const cards = shown.map(item => {
      const card = element('article', 'software-card pending-card');
      const detail = element('details', ''); detail.append(element('summary', '', 'Ver detalle'), element('p', 'pending-detail', item.detail || 'Sin detalle adicional.'));
      const edit = element('button', 'button', 'Editar'); edit.type = 'button'; edit.setAttribute('aria-label', `Editar ${item.title}`);
      edit.addEventListener('click', () => { editing = item; for (const field of ['title','detail','block','status']) form.elements[field].value = item[field]; form.closest('details').open = true; document.querySelector('#pending-cancel').hidden = false; form.elements.title.focus(); });
      const status = element('span', 'badge', { pending:'Pendiente', done:'Completado', later:'Para después' }[item.status]);
      card.append(element('p', 'software-label', item.block), element('h2', '', item.title), status, detail, edit);
      return card;
    });
    list.replaceChildren(...(cards.length ? cards : [element('p', 'empty', 'No hay pendientes con estos filtros.')]));
  }
  async function load() {
    try {
      const data = await api('/api/pendientes'); items = data.items; guide(data.guide);
      for (const select of [form.elements.block, filters.elements.block]) if (select.options.length <= 1) for (const block of data.blocks) { const option = element('option', '', block); option.value = block; select.append(option); }
      render();
    } catch (error) { message.textContent = error.message; }
  }
  form.addEventListener('submit', async event => {
    event.preventDefault(); if (busy) return;
    busy = true; const button = form.querySelector('[type=submit]'); button.disabled = true;
    try {
      const input = { ...Object.fromEntries(new FormData(form)), ...(editing ? { revision: editing.revision } : {}) };
      await api(editing ? `/api/pendientes/${editing.id}` : '/api/pendientes', editing ? 'PUT' : 'POST', input);
      reset(); await load(); message.textContent = 'Pendiente guardado. No se ha iniciado ningún encargo.';
    } catch (error) { message.textContent = error.message; }
    finally { busy = false; button.disabled = false; }
  });
  document.querySelector('#pending-cancel').addEventListener('click', reset);
  filters.addEventListener('input', render);
  return { open: load };
}
