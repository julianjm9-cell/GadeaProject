import { icon } from './icons.js';

// Vídeos de la abuela: biblioteca por temática y por vídeo, reproductor con frases y editor de subtítulos y cortes.
const stateClass = { 'Respondida': 'ok', 'Respondida en parte': 'part', 'Sin respuesta': 'none', 'Transcripción dudosa': 'doubt' };
const time = seconds => {
  if (!Number.isFinite(seconds)) return '—';
  const total = Math.round(seconds), h = Math.floor(total / 3600), m = Math.floor(total % 3600 / 60), s = total % 60;
  return (h ? `${h}:${String(m).padStart(2, '0')}` : String(m)) + ':' + String(s).padStart(2, '0');
};
const fileUrl = (path, version = '') => '/api/abuela/archivo?ruta=' + encodeURIComponent(path) + (version ? '&v=' + version : '');
function parseSrt(text) {
  const seconds = value => { const [h, m, rest] = value.split(':'); return Number(h) * 3600 + Number(m) * 60 + Number(rest.replace(',', '.')); };
  return text.replace(/\r/g, '').split(/\n\n+/).map(block => {
    const lines = block.trim().split('\n');
    const index = lines.findIndex(line => line.includes('-->'));
    if (index < 0) return null;
    const [a, b] = lines[index].split('-->').map(x => seconds(x.trim()));
    return { start: a, end: b, text: lines.slice(index + 1).join(' ') };
  }).filter(Boolean);
}

export function setupAbuela({ api, element }) {
  const $ = id => document.getElementById(id);
  const app = $('abuela-app'), browse = $('abuela-browse'), detail = $('abuela-detail'), jobBox = $('abuela-job');
  let data = null, view = 'temas', topic = 0, version = Date.now(), poll = null, lastJobEnd = null, reopen = null;

  const button = (label, className = 'button secondary', handler) => {
    const node = element('button', className, label); node.type = 'button';
    if (handler) node.addEventListener('click', handler);
    return node;
  };
  const badge = state => element('span', 'abuela-state ' + (stateClass[state] || ''), state);

  function clipCard(clip) {
    const card = element('button', 'abuela-clip'); card.type = 'button';
    card.dataset.clave = clip.clave;
    const head = element('span', 'abuela-clip-head');
    head.append(element('span', 'abuela-num', String(clip.numero).padStart(3, '0')), element('strong', '', clip.titulo));
    const foot = element('span', 'abuela-clip-foot');
    foot.append(badge(clip.estado), element('span', 'muted', clip.ruta ? time(clip.duracion) : 'Sin generar'));
    card.append(head, element('span', 'abuela-question', clip.pregunta), foot);
    card.addEventListener('click', () => openClip(clip.clave));
    return card;
  }

  function renderStats() {
    const clips = data.temas.reduce((n, t) => n + t.clips.length, 0);
    const doubtful = data.temas.flatMap(t => t.clips).filter(c => c.estado === 'Transcripción dudosa').length;
    $('abuela-stats').replaceChildren(...[[clips, 'clips'], [data.temas.length, 'temáticas'], [data.videos.length, 'vídeos'], [doubtful, 'por escuchar']]
      .map(([n, label]) => { const box = element('span', 'abuela-stat'); box.append(element('strong', '', String(n)), element('span', '', label)); return box; }));
  }

  function renderTopics() {
    const list = element('div', 'abuela-topics'); list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'Temáticas');
    data.temas.forEach((t, index) => {
      const chip = button('', 'abuela-topic t' + (index % 11), () => { topic = index; renderBrowse(); });
      chip.setAttribute('aria-pressed', String(index === topic));
      chip.append(element('span', 'abuela-topic-n', String(t.numero).padStart(2, '0')), element('span', '', t.nombre), element('small', '', String(t.clips.length)));
      list.append(chip);
    });
    const current = data.temas[topic] || data.temas[0];
    const panel = element('section', 'abuela-topic-panel');
    panel.append(element('h2', '', current.nombre));
    const grid = element('div', 'abuela-clips'); grid.append(...current.clips.map(clipCard));
    panel.append(grid);
    return [list, panel];
  }

  function renderVideos() {
    const grid = element('div', 'abuela-videos');
    for (const v of data.videos) {
      const card = button('', 'abuela-video', () => openVideo(v.clave));
      card.append(element('span', 'abuela-letter', v.clave), element('strong', '', v.temas.slice(0, 3).join(' · ') || 'Fragmento'),
        element('span', 'muted', `${time(v.duracion)} en bruto · ${v.editado ? time(v.duracionEditado) + ' editado' : 'sin editar'} · ${v.clips} clips`),
        element('small', 'muted', v.nombre));
      grid.append(card);
    }
    return [grid];
  }

  function renderSummary() {
    const wrap = element('div', 'abuela-summary');
    for (const r of data.resumenes) {
      const card = element('section', 'card abuela-summary-card');
      const player = element('video'); player.controls = true; player.preload = 'metadata'; player.src = fileUrl(r.ruta, version);
      card.append(element('h2', '', r.nombre), element('p', 'muted', `${time(r.duracion)} · ${(r.tamano / 1e6).toFixed(0)} MB`), player);
      wrap.append(card);
    }
    const actions = element('section', 'card abuela-actions');
    actions.append(element('h2', '', 'Volver a generar'),
      element('p', 'muted', 'Rehace el resumen con las correcciones de subtítulos y su versión para compartir. Tarda unos minutos y usa la tarjeta gráfica.'));
    const row = element('div', 'abuela-row-actions');
    row.append(button('Volver a generar el resumen', 'button primary', () => run({ tipo: 'resumen' })),
      button('Actualizar el Excel', 'button secondary', () => run({ tipo: 'excel' })));
    actions.append(row);
    wrap.append(actions);
    return [wrap];
  }

  function renderNew() {
    if (!data.nuevos.length) return [element('p', 'card muted', 'No hay vídeos nuevos. Copia un vídeo a la carpeta de la abuela o a BRUTO y aparecerá aquí.')];
    const list = element('div', 'abuela-new');
    for (const n of data.nuevos) {
      const card = element('section', 'card abuela-new-card');
      card.append(element('strong', '', n.nombre), element('span', 'muted', `${(n.tamano / 1e6).toFixed(0)} MB · sin transcribir`),
        button('Transcribir y preparar', 'button primary', () => run({ tipo: 'transcribir', ruta: n.ruta })));
      list.append(card);
    }
    return [element('p', 'muted', 'Whisper lo transcribe en la tarjeta gráfica, se monta su vídeo editado y después puedes crear clips desde «Vídeos originales».'), list];
  }

  function renderBrowse() {
    document.querySelectorAll('.abuela-tabs [data-view]').forEach(tab => tab.setAttribute('aria-selected', String(tab.dataset.view === view)));
    browse.replaceChildren(...({ temas: renderTopics, videos: renderVideos, resumen: renderSummary, nuevos: renderNew }[view])());
  }

  // ---------- Detalle: reproductor con frases y editor
  function player(path, srtPath) {
    const box = element('div', 'abuela-player');
    if (!path) { box.append(element('p', 'card muted', 'Todavía no hay vídeo generado. Guarda y pulsa «Volver a generar».')); return { box, video: null }; }
    const video = element('video'); video.controls = true; video.preload = 'metadata'; video.src = fileUrl(path, version);
    const cues = element('ol', 'abuela-cues'); cues.setAttribute('aria-label', 'Frases del vídeo');
    box.append(video, element('h3', '', 'Frases'), cues);
    if (srtPath) fetch(fileUrl(srtPath, version)).then(r => r.text()).then(text => {
      const items = parseSrt(text);
      cues.replaceChildren(...items.map(cue => {
        const li = element('li'); const jump = button('', 'abuela-cue');
        jump.append(element('span', 'abuela-cue-time', time(cue.start)), element('span', '', cue.text));
        jump.addEventListener('click', () => { video.currentTime = cue.start + 0.01; video.play().catch(() => {}); });
        li.append(jump); return li;
      }));
      video.addEventListener('timeupdate', () => {
        const now = video.currentTime;
        items.forEach((cue, i) => cues.children[i]?.classList.toggle('active', now >= cue.start && now < cue.end));
      });
    }).catch(() => {});
    return { box, video };
  }

  // Filas de frases: incluir o quitar, corregir texto y marcar sin subtítulo.
  function phraseRows({ segments, corrections, included, changes, label }) {
    const list = element('ol', 'abuela-phrases');
    const rows = segments.map(segment => {
      const li = element('li', 'abuela-phrase'); li.dataset.id = segment.id;
      const current = () => Object.hasOwn(changes, segment.id) ? (changes[segment.id] ?? segment.text) : (corrections[segment.id] ?? segment.text);
      const check = element('input'); check.type = 'checkbox'; check.checked = included.has(segment.id);
      check.setAttribute('aria-label', `${label}: frase ${segment.id}`);
      const input = element('textarea'); input.rows = 1; input.value = current();
      input.setAttribute('aria-label', `Subtítulo de la frase ${segment.id}`);
      const mute = button('Sin subtítulo', 'button quiet abuela-mute');
      const state = element('span', 'abuela-phrase-state');
      const paint = () => {
        const value = current();
        li.classList.toggle('off', !check.checked);
        li.classList.toggle('muted-sub', value === '');
        mute.setAttribute('aria-pressed', String(value === ''));
        input.disabled = value === '';
        input.placeholder = value === '' ? 'Se oye, pero sin subtítulo' : '';
        state.textContent = value === '' ? 'sin subtítulo' : value !== segment.text ? 'corregido' : '';
      };
      check.addEventListener('change', () => { included[check.checked ? 'add' : 'delete'](segment.id); paint(); });
      input.addEventListener('input', () => {
        const stored = corrections[segment.id];
        const value = input.value.replace(/\s+/g, ' ').trim();
        if (value === (stored ?? segment.text)) delete changes[segment.id];
        else changes[segment.id] = value === segment.text ? null : value;
        paint();
      });
      mute.addEventListener('click', () => {
        if (current() === '') changes[segment.id] = Object.hasOwn(corrections, segment.id) && corrections[segment.id] !== '' ? corrections[segment.id] : null;
        else changes[segment.id] = '';
        if (changes[segment.id] === (corrections[segment.id] ?? null)) delete changes[segment.id];
        input.value = current(); paint();
      });
      const head = element('label', 'abuela-phrase-head');
      head.append(check, element('span', 'abuela-cue-time', time(segment.start)), element('span', 'abuela-phrase-id', '#' + segment.id));
      li.append(head, input, element('div', 'abuela-phrase-tools'));
      li.lastChild.append(state, mute);
      paint();
      return li;
    });
    list.append(...rows);
    return list;
  }

  function detailShell(titleText, subtitle) {
    const back = button('← Volver a la biblioteca', 'button quiet', closeDetail);
    const head = element('div', 'abuela-detail-head');
    const title = element('div'); title.append(element('h2', '', titleText), subtitle);
    head.append(back, title);
    return head;
  }
  function field(labelText, control) { const label = element('label', 'abuela-field'); label.append(element('span', '', labelText), control); return label; }
  function select(options, value) {
    const node = element('select');
    for (const option of options) { const o = element('option', '', option); o.value = option; node.append(o); }
    node.value = value; return node;
  }
  function textarea(value, rows = 2) { const node = element('textarea'); node.rows = rows; node.value = value || ''; return node; }

  async function openClip(key, focusId) {
    const clip = data.temas.flatMap(t => t.clips).find(c => c.clave === key);
    if (!clip) return;
    reopen = () => openClip(key);
    const phrases = await api('/api/abuela/frases?video=' + clip.video);
    const subtitle = element('p', 'abuela-detail-sub');
    subtitle.append(element('span', 'abuela-num', String(clip.numero).padStart(3, '0')), document.createTextNode(` ${clip.tema} · vídeo ${clip.video} · `), badge(clip.estado));
    const { box } = player(clip.ruta, clip.srt);
    const editor = element('section', 'card abuela-editor');
    const form = element('form', 'abuela-form');
    const titulo = element('input'); titulo.value = clip.titulo; titulo.maxLength = 120;
    const tema = select(data.temasDisponibles, clip.tema), estado = select(data.estados, clip.estado);
    const pregunta = textarea(clip.pregunta), respuesta = textarea(clip.respuesta, 3), notas = textarea(clip.notas);
    const meta = element('div', 'abuela-meta');
    meta.append(field('Título', titulo), field('Temática', tema), field('Estado', estado), field('Pregunta', pregunta), field('Respuesta resumida', respuesta), field('Notas', notas));

    const quitar = new Set(clip.quitar);
    const included = new Set(phrases.segmentos.filter(s => s.id >= clip.ini && s.id <= clip.fin && !quitar.has(s.id)).map(s => s.id));
    const changes = {};
    let from = Math.max(0, phrases.segmentos.findIndex(s => s.id >= clip.ini) - 4);
    const last = phrases.segmentos.findIndex(s => s.id >= clip.fin);
    let to = last < 0 ? phrases.segmentos.length : Math.min(phrases.segmentos.length, last + 5);
    const rowsBox = element('div', 'abuela-rows');
    const renderRows = () => {
      const more = (text, handler) => button(text, 'button quiet abuela-more', handler);
      rowsBox.replaceChildren(
        ...(from > 0 ? [more('Ver frases anteriores', () => { from = Math.max(0, from - 10); renderRows(); })] : []),
        phraseRows({ segments: phrases.segmentos.slice(from, to), corrections: phrases.correcciones, included, changes, label: 'Incluir en el clip' }),
        ...(to < phrases.segmentos.length ? [more('Ver frases posteriores', () => { to = Math.min(phrases.segmentos.length, to + 10); renderRows(); })] : []));
    };
    renderRows();
    const cuts = element('section', 'abuela-cuts');
    cuts.append(element('h3', '', 'Subtítulos y cortes'),
      element('p', 'muted', 'Marca las frases que entran en el clip y corrige el texto. Si algo no se entiende, usa «Sin subtítulo»: no inventes texto. Las correcciones valen para este vídeo en todos sus clips y en el resumen.'),
      rowsBox);
    const message = element('p', 'abuela-message'); message.setAttribute('role', 'status');
    const actions = element('div', 'abuela-row-actions');
    const save = async generar => {
      const ids = phrases.segmentos.map(s => s.id).filter(id => included.has(id));
      if (!ids.length) { message.textContent = 'Marca al menos una frase.'; return; }
      const ini = Math.min(...ids), fin = Math.max(...ids);
      const removed = phrases.segmentos.map(s => s.id).filter(id => id > ini && id < fin && !included.has(id));
      try {
        await api('/api/abuela/clip', 'PUT', { clave: key, titulo: titulo.value, tema: tema.value, estado: estado.value, pregunta: pregunta.value,
          respuesta: respuesta.value, notas: notas.value, ini, fin, quitar: removed, correcciones: changes, generar });
        message.textContent = generar ? 'Guardado. Generando el clip…' : 'Guardado. Actualizando el Excel…';
        watchJob();
      } catch (error) { message.textContent = error.message; }
    };
    actions.append(button('Guardar cambios', 'button secondary', () => save(false)), button('Guardar y volver a generar el clip', 'button primary', () => save(true)));
    form.append(meta, cuts, actions, message);
    form.addEventListener('submit', event => event.preventDefault());
    editor.append(form);
    const layout = element('div', 'abuela-detail-layout'); layout.append(box, editor);
    showDetail(detailShell(clip.titulo, subtitle), layout);
    if (focusId !== undefined) detail.querySelector(`.abuela-phrase[data-id="${focusId}"]`)?.scrollIntoView({ block: 'center' });
  }

  async function openVideo(key, focusId) {
    const v = data.videos.find(x => x.clave === key);
    if (!v) return;
    reopen = () => openVideo(key);
    const phrases = await api('/api/abuela/frases?video=' + key);
    const subtitle = element('p', 'abuela-detail-sub', `${time(v.duracion)} en bruto · ${v.editado ? time(v.duracionEditado) + ' editado' : 'sin editar'} · ${v.nombre}`);
    const { box } = player(v.editado, v.srt);
    const clips = data.temas.flatMap(t => t.clips).filter(c => c.video === key);
    if (clips.length) {
      const list = element('div', 'abuela-video-clips'); list.append(element('h3', '', 'Sus clips'));
      list.append(...clips.map(clipCard)); box.append(list);
    }
    const included = new Set(phrases.editado), changes = {};
    const editor = element('section', 'card abuela-editor');
    const message = element('p', 'abuela-message'); message.setAttribute('role', 'status');
    const save = async generar => {
      const editado = Object.fromEntries(phrases.segmentos.map(s => [s.id, included.has(s.id)]));
      try {
        await api('/api/abuela/video', 'PUT', { clave: key, editado, correcciones: changes, generar });
        message.textContent = generar ? 'Guardado. Montando el vídeo editado…' : 'Guardado. Actualizando el Excel…';
        watchJob();
      } catch (error) { message.textContent = error.message; }
    };
    const actions = element('div', 'abuela-row-actions');
    actions.append(button('Guardar cambios', 'button secondary', () => save(false)), button('Guardar y volver a generar el vídeo editado', 'button primary', () => save(true)));
    // Nuevo clip a partir de este vídeo.
    const create = element('details', 'abuela-create');
    create.append(element('summary', '', 'Crear un clip nuevo con frases de este vídeo'));
    const ids = phrases.segmentos.map(s => String(s.id));
    const ini = select(ids, ids[0]), fin = select(ids, ids[Math.min(5, ids.length - 1)]);
    const titulo = element('input'); titulo.maxLength = 120;
    const tema = select(data.temasDisponibles, data.temasDisponibles[0]), pregunta = textarea('');
    const createMessage = element('p', 'abuela-message');
    const createGrid = element('div', 'abuela-meta');
    createGrid.append(field('Primera frase', ini), field('Última frase', fin), field('Título', titulo), field('Temática', tema), field('Pregunta', pregunta));
    create.append(createGrid, button('Crear y generar el clip', 'button primary', async () => {
      try {
        await api('/api/abuela/clip', 'POST', { video: key, ini: Number(ini.value), fin: Number(fin.value), titulo: titulo.value, tema: tema.value, pregunta: pregunta.value });
        createMessage.textContent = 'Clip creado. Generándolo…'; watchJob();
      } catch (error) { createMessage.textContent = error.message; }
    }), createMessage);
    editor.append(element('h3', '', 'Subtítulos y cortes del vídeo editado'),
      element('p', 'muted', 'Desmarca una frase para cortarla del vídeo editado. Corrige el texto o márcalo «Sin subtítulo» si no se entiende.'),
      phraseRows({ segments: phrases.segmentos, corrections: phrases.correcciones, included, changes, label: 'Incluir en el vídeo editado' }),
      actions, message, create);
    const layout = element('div', 'abuela-detail-layout'); layout.append(box, editor);
    showDetail(detailShell(`Vídeo ${key}`, subtitle), layout);
    if (focusId !== undefined) detail.querySelector(`.abuela-phrase[data-id="${focusId}"]`)?.scrollIntoView({ block: 'center' });
  }

  function showDetail(...nodes) {
    detail.replaceChildren(...nodes); detail.hidden = false;
    browse.hidden = true; document.querySelector('.abuela-tabs').hidden = true;
    detail.scrollIntoView({ block: 'start' });
  }
  function closeDetail() {
    reopen = null; detail.hidden = true; detail.replaceChildren();
    browse.hidden = false; document.querySelector('.abuela-tabs').hidden = false;
    renderBrowse();
  }

  // ---------- Búsqueda en las transcripciones
  let searchTimer;
  $('abuela-search').addEventListener('submit', event => event.preventDefault());
  $('abuela-q').addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(async () => {
      const q = $('abuela-q').value.trim();
      if (!q) { renderBrowse(); return; }
      const { resultados } = await api('/api/abuela/buscar?q=' + encodeURIComponent(q));
      const clips = data.temas.flatMap(t => t.clips);
      const textMatches = clips.filter(c => `${c.titulo} ${c.pregunta} ${c.respuesta}`.toLocaleLowerCase('es').includes(q.toLocaleLowerCase('es')));
      if (!detail.hidden) closeDetail();
      const parts = [];
      if (textMatches.length) { const grid = element('div', 'abuela-clips'); grid.append(...textMatches.map(clipCard)); parts.push(element('h2', '', 'Clips'), grid); }
      const list = element('ol', 'abuela-results');
      for (const r of resultados) {
        const owner = clips.find(c => c.video === r.video && r.id >= c.ini && r.id <= c.fin);
        const item = element('li'); const open = button('', 'abuela-result', () => owner ? openClip(owner.clave, r.id) : openVideo(r.video, r.id));
        open.append(element('span', 'abuela-letter small', r.video), element('span', 'abuela-cue-time', time(r.start)), element('span', '', r.text),
          element('small', 'muted', owner ? `Clip ${String(owner.numero).padStart(3, '0')} · ${owner.titulo}` : 'Fuera de los clips'));
        item.append(open); list.append(item);
      }
      parts.push(element('h2', '', `En las transcripciones (${resultados.length})`), resultados.length ? list : element('p', 'muted', 'Nadie lo dice así en los vídeos.'));
      browse.replaceChildren(...parts);
    }, 250);
  });
  document.querySelectorAll('.abuela-tabs [data-view]').forEach(tab => tab.addEventListener('click', () => { view = tab.dataset.view; $('abuela-q').value = ''; renderBrowse(); }));

  // ---------- Trabajos (generar, transcribir, Excel)
  async function run(payload) {
    try { await api('/api/abuela/generar', 'POST', payload); watchJob(); } catch (error) { showJob({ titulo: 'No se pudo empezar', estado: 'error', lineas: [error.message] }); }
  }
  function showJob(job) {
    if (!job) { jobBox.hidden = true; return; }
    jobBox.hidden = false; jobBox.dataset.state = job.estado;
    const head = element('div', 'abuela-job-head');
    head.append(element('strong', '', job.titulo), element('span', 'abuela-job-state', { 'en curso': 'En curso…', hecho: 'Terminado', error: 'Ha fallado' }[job.estado] || job.estado));
    const log = element('pre', 'abuela-job-log', job.lineas.slice(-4).join('\n'));
    jobBox.replaceChildren(head, ...(job.estado === 'en curso' ? [element('span', 'abuela-job-bar')] : []), log);
    if (job.estado !== 'en curso') jobBox.append(button('Cerrar', 'button quiet', () => { jobBox.hidden = true; }));
  }
  function watchJob() {
    clearInterval(poll);
    const tick = async () => {
      const { trabajo } = await api('/api/abuela/trabajo').catch(() => ({}));
      showJob(trabajo);
      if (trabajo?.estado !== 'en curso') {
        clearInterval(poll); poll = null;
        if (trabajo?.fin && trabajo.fin !== lastJobEnd) { lastJobEnd = trabajo.fin; version = Date.now(); await load(); if (reopen) reopen(); }
      }
    };
    tick(); poll = setInterval(tick, 2000);
  }

  async function load() {
    try {
      data = await api('/api/abuela');
      if (!data.disponible) {
        app.hidden = true; $('abuela-missing').hidden = false;
        $('abuela-missing').textContent = `No encuentro la carpeta de los vídeos en ${data.raiz}. Conecta OneDrive o indica otra ruta con EDUCAME_ABUELA_DIR.`;
        return;
      }
      $('abuela-missing').hidden = true; app.hidden = false;
      renderStats();
      if (detail.hidden) renderBrowse();
      if (data.trabajo?.estado === 'en curso' && !poll) watchJob();
      else if (data.trabajo) lastJobEnd ??= data.trabajo.fin;
    } catch (error) {
      $('abuela-missing').hidden = false; $('abuela-missing').textContent = error.message;
    }
  }
  return { open: () => { if (!data) { browse.replaceChildren(element('p', 'muted', 'Cargando la biblioteca…')); app.hidden = false; } return load(); } };
}
