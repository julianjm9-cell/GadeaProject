export function setupSoftware({ api, element, formMessage }) {
  const form = document.getElementById('software-form');
  const list = document.getElementById('software-list');
  const count = document.getElementById('software-count');
  let saving = false;
  let editing = null;
  const submit = form.querySelector('[type="submit"]');
  const cancel = document.getElementById('software-cancel');
  const title = document.getElementById('software-form-title');

  function setEditing(tool) {
    editing = tool?.id || null;
    title.textContent = tool ? `Editar ${tool.name}` : 'Añadir herramienta';
    submit.textContent = tool ? 'Guardar cambios' : 'Guardar herramienta';
    cancel.hidden = !tool;
    for (const field of ['name', 'url', 'summary', 'uses']) {
      form.elements[field].value = tool ? tool[field] : '';
      form.elements[field].removeAttribute('aria-invalid');
    }
    formMessage(form);
    if (tool) { form.scrollIntoView({ block: 'nearest' }); form.elements.name.focus(); }
  }

  async function erase(tool, button) {
    if (!window.confirm(`¿Borrar la ficha «${tool.name}»? Esta acción no se puede deshacer.`)) return;
    button.disabled = true;
    try {
      const result = await api(`/api/software/${encodeURIComponent(tool.id)}`, 'DELETE');
      document.getElementById('software-status').textContent = `${tool.name} borrada.`;
      render(result.items);
    } catch (error) {
      button.disabled = false;
      document.getElementById('software-status').textContent = error.message || 'No se pudo borrar la ficha.';
      if (error.status === 404) load();
    }
  }

  function card(tool) {
    const article = element('article', 'software-card');
    article.dataset.id = tool.id;
    const link = element('a', 'text-link software-link', tool.url);
    link.href = tool.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', `Abrir ${tool.name} en una pestaña nueva`);
    const uses = element('ul', 'software-uses');
    for (const use of tool.uses.split('\n').map(line => line.trim()).filter(Boolean)) uses.append(element('li', '', use));
    const actions = element('div', 'actions software-actions');
    const edit = element('button', 'button', 'Editar');
    edit.type = 'button';
    edit.setAttribute('aria-label', `Editar ${tool.name}`);
    edit.addEventListener('click', () => setEditing(tool));
    const remove = element('button', 'button danger', 'Borrar');
    remove.type = 'button';
    remove.setAttribute('aria-label', `Borrar ${tool.name}`);
    remove.addEventListener('click', () => erase(tool, remove));
    actions.append(edit, remove);
    article.append(element('h3', '', tool.name), element('p', 'software-summary', tool.summary),
      element('p', 'software-label', 'Usos principales'), uses, link, actions);
    return article;
  }

  function render(items) {
    if (editing && !items.some(item => item.id === editing)) setEditing(null);
    list.replaceChildren(...(items.length ? items.map(card) : [element('p', 'empty', 'Añade la primera herramienta.')]));
    count.textContent = items.length === 1 ? '1 herramienta' : `${items.length} herramientas`;
  }

  async function load() {
    try { render((await api('/api/software')).items); }
    catch (error) { list.replaceChildren(element('p', 'form-message', error.message || 'No se pudieron cargar las herramientas.')); }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (saving) return;
    const data = Object.fromEntries(new FormData(form));
    const labels = { name: 'el nombre', url: 'el enlace', summary: 'el resumen', uses: 'los usos principales' };
    const empty = Object.keys(labels).filter(field => !String(data[field] || '').trim());
    for (const field of Object.keys(labels)) form.elements[field].removeAttribute('aria-invalid');
    if (empty.length) {
      for (const field of empty) form.elements[field].setAttribute('aria-invalid', 'true');
      form.elements[empty[0]].focus();
      return formMessage(form, `Completa ${empty.map(field => labels[field]).join(', ')}.`);
    }
    const url = URL.parse(String(data.url).trim());
    if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
      form.elements.url.setAttribute('aria-invalid', 'true');
      form.elements.url.focus();
      return formMessage(form, 'Introduce un enlace completo que empiece por https:// o http://.');
    }
    saving = true;
    form.querySelector('[type="submit"]').disabled = true;
    formMessage(form);
    try {
      const id = editing;
      const result = await api(id ? `/api/software/${encodeURIComponent(id)}` : '/api/software', id ? 'PUT' : 'POST', data);
      setEditing(null);
      render(result.items);
      document.getElementById('software-status').textContent = `${data.name.trim()} ${id ? 'actualizada' : 'guardada'}.`;
    } catch (error) {
      formMessage(form, error.message || 'No se pudo guardar la herramienta.');
    } finally {
      saving = false;
      form.querySelector('[type="submit"]').disabled = false;
    }
  });

  cancel.addEventListener('click', () => setEditing(null));
  return { open: load };
}
