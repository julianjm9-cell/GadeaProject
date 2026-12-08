// Software interesante: lista de herramientas a la izquierda y ficha de la elegida (#software/{id}).
// La ficha se lee, cambia de estado con un clic, se edita en el sitio y puede convertirse en un encargo de prueba.
const statuses = [['por-probar', 'Por probar'], ['la-uso', 'La uso'], ['descartada', 'Descartada']];
const statusName = Object.fromEntries(statuses);
const fields = { name: 'el nombre', url: 'el enlace', summary: 'el resumen', uses: 'los usos principales' };
const host = url => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; } };
const lines = text => String(text || '').split('\n').map(line => line.trim()).filter(Boolean);
const normalize = text => String(text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const statusOf = tool => statusName[tool.status] ? tool.status : 'por-probar';

export function setupSoftware({ api, element, formMessage }) {
  const list = document.getElementById('software-list'), sheet = document.getElementById('software-sheet');
  const search = document.getElementById('software-search'), filterHost = document.getElementById('software-filter');
  const count = document.getElementById('software-count'), status = document.getElementById('software-status');
  let items = [], loaded = false, saving = false, mode = 'view', filter = '', sheetKey = '';
  try { filter = localStorage.getItem('terrace-software-filter') || ''; } catch {}
  const route = () => /^#software\/([\w-]{1,80})$/.exec(location.hash)?.[1];
  const announce = text => { status.textContent = text; };
  const visible = () => items.filter(tool => (!filter || statusOf(tool) === filter) &&
    (!search.value.trim() || normalize([tool.name, tool.summary, tool.uses, tool.category, host(tool.url)].join(' ')).includes(normalize(search.value.trim()))));
  const selected = () => items.find(tool => tool.id === route());
  function go(id, nextMode = 'view') {
    mode = nextMode;
    const hash = id ? '#software/' + id : '#software';
    if (location.hash !== hash) history.replaceState(null, '', hash);
    render();
  }

  function mark(tool, size = '') {
    // Monograma propio (sin pedir iconos a servicios externos); el tono sale del nombre.
    const tone = [...tool.name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 5;
    const node = element('span', 'software-mark ' + size, tool.name.trim().charAt(0).toUpperCase() || '·');
    node.dataset.tone = String(tone); node.setAttribute('aria-hidden', 'true');
    return node;
  }
  function renderFilter() {
    const options = [['', 'Todas'], ...statuses];
    const buttons = options.map(([id, label]) => {
      const total = id ? items.filter(tool => statusOf(tool) === id).length : items.length;
      const option = element('button', 'apps-area-option', label + ' · ' + total); option.type = 'button'; option.setAttribute('role', 'radio');
      const on = filter === id; option.setAttribute('aria-checked', String(on)); option.tabIndex = on ? 0 : -1;
      option.addEventListener('click', () => { filter = id; try { localStorage.setItem('terrace-software-filter', id); } catch {} render(); filterHost.querySelector('[aria-checked="true"]')?.focus(); });
      option.addEventListener('keydown', event => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]; if (!step) return;
        event.preventDefault(); buttons[(buttons.indexOf(option) + step + buttons.length) % buttons.length].click();
      });
      return option;
    });
    filterHost.replaceChildren(...buttons);
  }
  function renderList() {
    const shown = visible(), current = route();
    count.textContent = items.length === 1 ? '1 herramienta' : items.length + ' herramientas' + (shown.length !== items.length ? ' · ' + shown.length + ' a la vista' : '');
    list.replaceChildren(...shown.map(tool => {
      const row = element('li');
      const pick = element('button', 'software-card'); pick.type = 'button'; pick.dataset.id = tool.id;
      if (tool.id === current) pick.setAttribute('aria-current', 'true');
      const copy = element('span', 'software-card-copy');
      copy.append(element('h3', '', tool.name), element('span', 'software-card-meta', [host(tool.url), tool.category].filter(Boolean).join(' · ')));
      const badge = element('span', 'software-badge', statusName[statusOf(tool)]); badge.dataset.status = statusOf(tool);
      pick.append(mark(tool), copy, badge);
      pick.addEventListener('click', () => { go(tool.id); if (matchMedia('(max-width: 900px)').matches) sheet.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
      row.append(pick); return row;
    }));
    if (!shown.length) list.append(element('li', 'software-none', items.length ? 'Ninguna herramienta coincide. Prueba con otra palabra o con Todas.' : 'Todavía no hay herramientas. Añade la primera.'));
  }

  function renderView(tool) {
    const head = element('header', 'software-sheet-head');
    const titles = element('div', 'software-sheet-title');
    const title = element('h2', '', tool.name); title.id = 'software-sheet-title'; title.tabIndex = -1;
    titles.append(title, element('p', 'muted', [host(tool.url), tool.category].filter(Boolean).join(' · ')));
    const open = element('a', 'button secondary software-link', 'Abrir ↗'); open.href = tool.url; open.target = '_blank'; open.rel = 'noopener noreferrer';
    open.setAttribute('aria-label', `Abrir ${tool.name} en una pestaña nueva`);
    head.append(mark(tool, 'is-large'), titles, open);

    const state = element('div', 'apps-area software-state'); state.setAttribute('role', 'group'); state.setAttribute('aria-label', 'Estado de ' + tool.name);
    for (const [id, label] of statuses) {
      const option = element('button', 'apps-area-option', label); option.type = 'button'; option.setAttribute('aria-pressed', String(statusOf(tool) === id));
      option.disabled = saving;
      option.addEventListener('click', async () => { if (statusOf(tool) === id) return; await save(tool.id, { ...tool, status: id }, `${tool.name}: ${label.toLowerCase()}.`); });
      state.append(option);
    }
    const summary = element('p', 'software-summary', tool.summary);
    const usesTitle = element('h3', 'software-label', 'Para qué sirve');
    const uses = element('ul', 'software-uses'); for (const use of lines(tool.uses)) uses.append(element('li', '', use));

    const actions = element('div', 'software-actions');
    const trial = element('button', 'button primary', 'Encargar una prueba en Educame'); trial.type = 'button';
    trial.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('terrace-compose', { detail: { text: `Evalúa ${tool.name} (${tool.url}) para Educame: qué parte de mis apps o de LA TERRAZA podría mejorar, cómo la probaríamos y cuánto costaría. No instales nada ni crees cuentas sin preguntarme.` } }));
      location.hash = 'chat';
    });
    const edit = element('button', 'button secondary', 'Editar'); edit.type = 'button'; edit.setAttribute('aria-label', `Editar ${tool.name}`);
    edit.addEventListener('click', () => go(tool.id, 'edit'));
    const remove = element('button', 'button danger', 'Borrar'); remove.type = 'button'; remove.setAttribute('aria-label', `Borrar ${tool.name}`);
    remove.addEventListener('click', () => confirmErase(tool, actions));
    actions.append(trial, edit, remove);
    sheet.replaceChildren(head, state, summary, usesTitle, uses, actions);
  }
  function confirmErase(tool, actions) {
    const box = element('div', 'software-confirm'); box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-label', 'Confirmar borrado');
    box.append(element('p', '', `¿Borrar la ficha «${tool.name}»? No se puede deshacer.`));
    const yes = element('button', 'button danger', 'Sí, borrar'); yes.type = 'button';
    const no = element('button', 'button secondary', 'Cancelar'); no.type = 'button';
    no.addEventListener('click', () => { box.remove(); actions.hidden = false; actions.querySelector('.danger')?.focus(); });
    yes.addEventListener('click', async () => {
      yes.disabled = no.disabled = true;
      try {
        const result = await api(`/api/software/${encodeURIComponent(tool.id)}`, 'DELETE');
        items = result.items; announce(`${tool.name} borrada.`);
        go(visible()[0]?.id || items[0]?.id);
      } catch (error) {
        yes.disabled = no.disabled = false; box.querySelector('p').textContent = error.message || 'No se pudo borrar la ficha.';
        if (error.status === 404) load();
      }
    });
    box.append(yes, no); actions.hidden = true; actions.after(box); no.focus();
  }
  function renderForm(tool) {
    const form = element('form', 'software-form'); form.id = 'software-form'; form.noValidate = true;
    const heading = element('h2', '', tool ? `Editar ${tool.name}` : 'Añadir herramienta'); heading.id = 'software-sheet-title'; heading.tabIndex = -1;
    form.append(heading);
    const input = (name, label, attributes = {}, multiline = false) => {
      const wrapper = element('label', '', label), control = element(multiline ? 'textarea' : 'input');
      control.name = name; Object.assign(control, attributes); control.value = tool?.[name] ?? attributes.value ?? '';
      wrapper.append(control); form.append(wrapper); return control;
    };
    const url = input('url', 'Enlace', { type: 'url', inputMode: 'url', maxLength: 1500, placeholder: 'https://', autocomplete: 'off', required: true });
    const name = input('name', 'Nombre', { maxLength: 80, autocomplete: 'off', required: true });
    // Pegar el enlace propone el nombre a partir de su dirección si aún está vacío.
    url.addEventListener('change', () => {
      if (name.value.trim()) return;
      const label = host(url.value.trim()).split('.').filter(part => !['app', 'com', 'io', 'ai', 'es', 'org', 'net', 'co', 'dev'].includes(part))[0];
      if (label && label !== url.value.trim()) name.value = label.charAt(0).toUpperCase() + label.slice(1);
    });
    input('summary', 'Resumen breve', { rows: 2, maxLength: 280, required: true }, true);
    input('uses', 'Usos principales', { rows: 3, maxLength: 400, required: true, placeholder: 'Un uso por línea' }, true);
    const category = input('category', 'Categoría (opcional)', { maxLength: 40, autocomplete: 'off', placeholder: 'Vídeo, IA, diseño…' });
    const known = [...new Set(items.map(item => item.category).filter(Boolean))];
    if (known.length) { const options = element('datalist'); options.id = 'software-categories'; options.append(...known.map(value => new Option(value))); category.setAttribute('list', options.id); form.append(options); }
    const stateLabel = element('label', '', 'Estado'), state = element('select'); state.name = 'status';
    for (const [id, label] of statuses) state.append(new Option(label, id));
    state.value = tool ? statusOf(tool) : 'por-probar'; stateLabel.append(state); form.append(stateLabel);
    const message = element('p', 'form-message'); message.setAttribute('role', 'alert'); message.hidden = true; form.append(message);
    const actions = element('div', 'software-actions');
    const submit = element('button', 'button primary', tool ? 'Guardar cambios' : 'Guardar herramienta'); submit.type = 'submit';
    const cancel = element('button', 'button secondary', tool ? 'Cancelar edición' : 'Cancelar'); cancel.type = 'button';
    cancel.addEventListener('click', () => go(tool?.id || items[0]?.id));
    actions.append(submit, cancel); form.append(actions);
    form.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); cancel.click(); } });
    form.addEventListener('submit', async event => {
      event.preventDefault(); if (saving) return;
      const data = Object.fromEntries(new FormData(form));
      const empty = Object.keys(fields).filter(field => !String(data[field] || '').trim());
      for (const field of Object.keys(fields)) form.elements[field].removeAttribute('aria-invalid');
      if (empty.length) {
        for (const field of empty) form.elements[field].setAttribute('aria-invalid', 'true');
        form.elements[empty[0]].focus();
        return formMessage(form, `Completa ${empty.map(field => fields[field]).join(', ')}.`);
      }
      const link = URL.parse(String(data.url).trim());
      if (!link || !['http:', 'https:'].includes(link.protocol) || link.username || link.password) {
        form.elements.url.setAttribute('aria-invalid', 'true'); form.elements.url.focus();
        return formMessage(form, 'Introduce un enlace completo que empiece por https:// o http://.');
      }
      submit.disabled = true; formMessage(form);
      const saved = await save(tool?.id, data, `${data.name.trim()} ${tool ? 'actualizada' : 'guardada'}.`, form);
      submit.disabled = false;
      if (saved) go(saved);
    });
    sheet.replaceChildren(form);
    return form;
  }
  async function save(id, data, done, form) {
    if (saving) return null;
    saving = true;
    try {
      const result = await api(id ? `/api/software/${encodeURIComponent(id)}` : '/api/software', id ? 'PUT' : 'POST', data);
      items = result.items; announce(done);
      return id || result.item?.id || items.at(-1)?.id;
    } catch (error) {
      if (form) formMessage(form, error.message || 'No se pudo guardar la herramienta.');
      else announce(error.message || 'No se pudo guardar la herramienta.');
      if (error.status === 404) load();
      return null;
    } finally { saving = false; if (!form) render(); }
  }

  function render() {
    if (!loaded) return;
    renderFilter(); renderList();
    // Un formulario abierto no se redibuja mientras escribes (filtros y búsqueda solo cambian la lista).
    if (route() === 'nueva' || mode === 'new') {
      mode = 'new'; if (sheetKey !== 'new') { sheetKey = 'new'; renderForm(null).elements.url.focus(); } return;
    }
    const tool = selected() || visible()[0] || items[0];
    if (!tool) { sheetKey = ''; sheet.replaceChildren(element('h2', '', 'Tu biblioteca está vacía'), element('p', 'muted', 'Añade una herramienta con su enlace, un resumen y para qué te sirve.')); return; }
    if (route() !== tool.id) history.replaceState(null, '', '#software/' + tool.id);
    list.querySelector(`[data-id="${tool.id}"]`)?.setAttribute('aria-current', 'true');
    if (mode === 'edit') { if (sheetKey !== 'edit:' + tool.id) { sheetKey = 'edit:' + tool.id; renderForm(tool).elements.name.focus(); } }
    else { sheetKey = 'view:' + tool.id; renderView(tool); }
  }
  async function load() {
    try { items = (await api('/api/software')).items; loaded = true; render(); }
    catch (error) { list.replaceChildren(element('li', 'form-message', error.message || 'No se pudieron cargar las herramientas.')); }
  }
  document.getElementById('software-new').addEventListener('click', () => { mode = 'new'; sheetKey = ''; history.replaceState(null, '', '#software/nueva'); render(); if (matchMedia('(max-width: 900px)').matches) sheet.scrollIntoView({ block: 'start' }); });
  search.addEventListener('input', () => { renderFilter(); renderList(); });
  window.addEventListener('hashchange', () => { if (location.hash.startsWith('#software/')) { mode = route() === 'nueva' ? 'new' : 'view'; render(); } });
  return { open: load };
}
