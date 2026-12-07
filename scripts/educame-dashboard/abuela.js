import { icon } from './icons.js';

// Vídeos de la abuela: biblioteca por temática y por vídeo y un editor sencillo de cortes y subtítulos.
// El editor reproduce una copia ligera del vídeo original saltando lo cortado, así se ve el montaje antes de generarlo.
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
  let data = null, view = 'temas', topic = 0, version = Date.now(), poll = null, lastJobEnd = null, reopen = null, stopStudio = null;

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
    if (clip.rutaSolo) foot.append(element('span', 'abuela-solo-tag', 'Solo abuela'));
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
    const clips = data.temas.flatMap(t => t.clips), done = clips.filter(c => c.rutaSolo).length;
    const solo = element('section', 'card abuela-actions abuela-solo-card');
    solo.append(element('h2', '', 'Versión «solo la abuela»'),
      element('p', 'muted', 'Un clip por pregunta sin las otras voces: solo habla la abuela y la pregunta se lee escrita arriba. ' +
        'Se guardan en la carpeta «CLIPS SOLO ABUELA». Revisa las voces de cada clip en su editor si algo no cuadra.'),
      element('p', 'abuela-solo-count', `${done} de ${clips.length} clips generados`));
    const soloRow = element('div', 'abuela-row-actions');
    soloRow.append(button(done ? 'Volver a generar todos' : 'Generar todos los clips solo con la abuela', 'button primary', () => run({ tipo: 'solo' })));
    solo.append(soloRow);
    wrap.append(solo, actions);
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

  // ---------- Reproductor sencillo de un vídeo ya generado, con sus frases para saltar
  function generatedPlayer(path, srtPath) {
    const box = element('div', 'abuela-player');
    const video = element('video'); video.controls = true; video.preload = 'metadata'; video.src = fileUrl(path, version);
    const cues = element('ol', 'abuela-cues'); cues.setAttribute('aria-label', 'Frases del vídeo');
    box.append(video, cues);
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
    return box;
  }

  // ---------- Estudio: vista previa del montaje, línea de tiempo y atajos
  // segments: frases visibles; kept(id): entra en el montaje; text(id): subtítulo actual; other(id): voz que no es de la abuela.
  function studio({ phrases, segments, kept, text, other, question, generated }) {
    const root = element('section', 'abuela-studio');
    const tabs = element('div', 'abuela-stage-tabs'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'Qué ver');
    const stage = element('div', 'abuela-stage');
    let soloMode = false, selected = null, video = null, frame = 0, listeners = [];
    const onSelect = handler => listeners.push(handler);
    const keptList = () => segments().filter(s => kept(s.id) && !(soloMode && other?.(s.id)));

    const overlayQuestion = element('div', 'abuela-overlay-question'), overlaySub = element('div', 'abuela-overlay-sub');
    const clock = element('span', 'abuela-clock', '0:00');
    const playButton = button('', 'button primary abuela-play');
    const paintPlay = () => { playButton.replaceChildren(video && !video.paused ? '❚❚ Pausa' : '▶ Ver el montaje'); };
    const timeline = element('div', 'abuela-timeline'); timeline.setAttribute('role', 'group'); timeline.setAttribute('aria-label', 'Línea de tiempo de las frases');

    function current(t) { return keptList().find(s => t >= s.start - 0.15 && t < s.end + 0.35); }
    function tick() {
      if (!video) return;
      const t = video.currentTime;
      if (!video.paused) {
        const inside = current(t);
        if (!inside) {
          const next = keptList().find(s => s.start > t - 0.05);
          if (next) video.currentTime = Math.max(0, next.start - 0.1);
          else { video.pause(); paintPlay(); }
        }
      }
      const now = segments().find(s => t >= s.start && t < s.end + 0.2);
      overlaySub.textContent = now && kept(now.id) && !(soloMode && other?.(now.id)) ? text(now.id) : '';
      overlaySub.hidden = !overlaySub.textContent;
      for (const block of timeline.children) block.classList.toggle('active', Number(block.dataset.id) === now?.id);
      clock.textContent = time(t);
      if (!video.paused) frame = requestAnimationFrame(tick);
    }
    function play() {
      if (!video) return;
      if (!video.paused) { video.pause(); paintPlay(); return; }
      const list = keptList();
      if (!list.length) return;
      if (!current(video.currentTime)) video.currentTime = (list.find(s => s.start >= video.currentTime - 0.05) || list[0]).start;
      video.play().then(() => { paintPlay(); cancelAnimationFrame(frame); frame = requestAnimationFrame(tick); }).catch(() => {});
    }
    function seek(id, autoplay = false) {
      const s = segments().find(x => x.id === id);
      if (!s || !video) return;
      video.currentTime = s.start + 0.01;
      tick();
      if (autoplay) { video.pause(); playOne(s); }
    }
    // Escuchar una frase suelta, aunque esté cortada.
    function playOne(s) {
      if (!video) return;
      video.currentTime = s.start;
      video.play().then(() => {
        const stop = () => { if (video.currentTime >= s.end + 0.2) { video.pause(); video.removeEventListener('timeupdate', stop); paintPlay(); } };
        video.addEventListener('timeupdate', stop);
        cancelAnimationFrame(frame); frame = requestAnimationFrame(function only() { const t = video.currentTime; clock.textContent = time(t);
          overlaySub.textContent = text(s.id); overlaySub.hidden = !overlaySub.textContent; if (!video.paused) frame = requestAnimationFrame(only); });
      }).catch(() => {});
    }
    function select(id, scroll = true) {
      selected = id;
      for (const block of timeline.children) block.classList.toggle('selected', Number(block.dataset.id) === id);
      listeners.forEach(handler => handler(id, scroll));
    }
    function paint() {
      const list = segments();
      timeline.replaceChildren(...list.map(s => {
        const block = button('', 'abuela-block');
        block.dataset.id = s.id;
        block.style.flexGrow = String(Math.max(0.5, s.end - s.start));
        block.classList.toggle('cut', !kept(s.id));
        block.classList.toggle('other', Boolean(other?.(s.id)) && kept(s.id));
        block.classList.toggle('muted-sub', kept(s.id) && text(s.id) === '');
        block.classList.toggle('selected', s.id === selected);
        block.title = `#${s.id} · ${time(s.start)} · ${text(s.id) || '(sin subtítulo)'}`;
        block.setAttribute('aria-label', `Frase ${s.id}: ${kept(s.id) ? (other?.(s.id) ? 'otra voz' : 'entra') : 'cortada'}`);
        block.addEventListener('click', () => { select(s.id); seek(s.id); });
        return block;
      }));
      const total = keptList().reduce((sum, s) => sum + (s.end - s.start), 0);
      length.textContent = `Montaje: ${time(total)}${soloMode ? ' · solo la abuela' : ''}`;
      if (video && !video.paused) tick();
    }
    const length = element('span', 'abuela-length');

    // Pestañas: vista previa del montaje (si existe la copia ligera) y los vídeos ya generados.
    const views = [];
    if (phrases.previa) views.push(['Vista previa del montaje', 'previa']);
    for (const [label, path, srt] of generated) if (path) views.push([label, path, srt]);
    let active = views[0]?.[1];
    function show(kind) {
      active = kind;
      for (const tab of tabs.children) tab.setAttribute('aria-selected', String(tab.dataset.kind === kind));
      cancelAnimationFrame(frame);
      video?.pause();
      if (kind === 'previa') {
        video = element('video'); video.preload = 'auto'; video.src = phrases.previa; video.playsInline = true;
        video.addEventListener('pause', paintPlay); video.addEventListener('play', paintPlay);
        video.addEventListener('seeked', () => { if (video.paused) tick(); });
        video.addEventListener('loadedmetadata', () => { const first = keptList()[0]; if (first) video.currentTime = first.start; });
        const screen = element('div', 'abuela-screen');
        screen.append(video, overlayQuestion, overlaySub);
        video.addEventListener('click', play);
        const controls = element('div', 'abuela-transport');
        controls.append(playButton, clock, length);
        if (other) {
          const solo = button('Solo la abuela', 'button quiet abuela-solo-toggle', () => {
            soloMode = !soloMode; solo.setAttribute('aria-pressed', String(soloMode));
            overlayQuestion.hidden = !soloMode; paint();
          });
          solo.setAttribute('aria-pressed', 'false');
          controls.append(solo);
        }
        overlayQuestion.textContent = question?.() || '';
        overlayQuestion.hidden = !soloMode;
        stage.replaceChildren(screen, controls);
        paintPlay();
      } else {
        video = null;
        const [, path, srt] = views.find(v => v[1] === kind);
        stage.replaceChildren(generatedPlayer(path, srt));
      }
    }
    playButton.addEventListener('click', play);
    tabs.append(...views.map(([label, kind]) => {
      const tab = button(label, 'abuela-stage-tab', () => show(kind)); tab.dataset.kind = kind; tab.setAttribute('role', 'tab'); return tab;
    }));
    if (!phrases.previa) {
      const prepare = element('div', 'abuela-prepare');
      prepare.append(element('strong', '', 'Prepara la vista previa para ver el montaje al momento'),
        element('span', 'muted', 'Se hace una vez por vídeo (uno o dos minutos) y también reconoce qué frases dice la abuela y cuáles otras personas.'),
        button('Preparar la vista previa', 'button primary', () => run({ tipo: 'previa', video: phrases.video })));
      root.append(prepare);
    }
    if (views.length) show(active); else stage.append(element('p', 'muted abuela-empty-stage', 'Todavía no hay ningún vídeo generado.'));
    const legend = element('p', 'abuela-legend');
    legend.append(element('span', 'abuela-key kept', 'Entra'), element('span', 'abuela-key cut', 'Cortada'),
      ...(other ? [element('span', 'abuela-key other', 'Otra voz')] : []), element('span', 'abuela-key muted-sub', 'Sin subtítulo'));
    const hint = element('p', 'abuela-shortcuts muted', 'Atajos: espacio reproduce · ← → frase anterior o siguiente · X corta o recupera · S sin subtítulo' + (other ? ' · V cambia la voz' : '') + ' · Intro escucha la frase.');
    root.append(...(views.length > 1 ? [tabs] : []), stage, timeline, legend, hint);
    paint();
    return { root, paint, select, seek, onSelect, play, playOne, get selected() { return selected; },
      stop: () => { cancelAnimationFrame(frame); video?.pause(); } };
  }

  // Filas de frases: incluir o quitar, corregir texto, sin subtítulo y, en los clips, de quién es la voz.
  function phraseRows({ segments, corrections, included, changes, others, label, onChange, onPick }) {
    const list = element('ol', 'abuela-phrases');
    const rows = segments.map(segment => {
      const li = element('li', 'abuela-phrase'); li.dataset.id = segment.id;
      const current = () => Object.hasOwn(changes, segment.id) ? (changes[segment.id] ?? segment.text) : (corrections[segment.id] ?? segment.text);
      const check = element('input'); check.type = 'checkbox'; check.checked = included.has(segment.id);
      check.setAttribute('aria-label', `${label}: frase ${segment.id}`);
      const input = element('textarea'); input.rows = 1; input.value = current();
      input.setAttribute('aria-label', `Subtítulo de la frase ${segment.id}`);
      const mute = button('Sin subtítulo', 'button quiet abuela-mute');
      const voice = others ? button('', 'button quiet abuela-voice') : null;
      const listen = button('▶', 'button quiet abuela-listen');
      listen.setAttribute('aria-label', `Escuchar la frase ${segment.id}`);
      const state = element('span', 'abuela-phrase-state');
      const paint = () => {
        const value = current();
        li.classList.toggle('off', !check.checked);
        li.classList.toggle('muted-sub', value === '');
        li.classList.toggle('other', Boolean(others?.has(segment.id)));
        mute.setAttribute('aria-pressed', String(value === ''));
        input.disabled = value === '';
        input.placeholder = value === '' ? 'Se oye, pero sin subtítulo' : '';
        state.textContent = value === '' ? 'sin subtítulo' : value !== segment.text ? 'corregido' : '';
        if (voice) {
          const isOther = others.has(segment.id);
          voice.textContent = isOther ? 'Otra voz' : 'Abuela';
          voice.setAttribute('aria-label', `Voz de la frase ${segment.id}: ${isOther ? 'otra persona' : 'la abuela'}`);
          voice.setAttribute('aria-pressed', String(isOther));
        }
      };
      const changed = () => { paint(); onChange?.(); };
      check.addEventListener('change', () => { included[check.checked ? 'add' : 'delete'](segment.id); changed(); });
      input.addEventListener('input', () => {
        const stored = corrections[segment.id];
        const value = input.value.replace(/\s+/g, ' ').trim();
        if (value === (stored ?? segment.text)) delete changes[segment.id];
        else changes[segment.id] = value === segment.text ? null : value;
        changed();
      });
      input.addEventListener('focus', () => onPick?.(segment.id, false));
      const toggleMute = () => {
        if (current() === '') changes[segment.id] = Object.hasOwn(corrections, segment.id) && corrections[segment.id] !== '' ? corrections[segment.id] : null;
        else changes[segment.id] = '';
        if (changes[segment.id] === (corrections[segment.id] ?? null)) delete changes[segment.id];
        input.value = current(); changed();
      };
      mute.addEventListener('click', toggleMute);
      const toggleVoice = () => { others[others.has(segment.id) ? 'delete' : 'add'](segment.id); changed(); };
      voice?.addEventListener('click', toggleVoice);
      const toggleCut = () => { check.checked = !check.checked; included[check.checked ? 'add' : 'delete'](segment.id); changed(); };
      listen.addEventListener('click', () => onPick?.(segment.id, false, true));
      const head = element('label', 'abuela-phrase-head');
      head.append(check, element('span', 'abuela-cue-time', time(segment.start)), element('span', 'abuela-phrase-id', '#' + segment.id));
      const tools = element('div', 'abuela-phrase-tools');
      tools.append(state, listen, ...(voice ? [voice] : []), mute);
      li.append(head, input, tools);
      li.addEventListener('click', event => { if (event.target === li) onPick?.(segment.id, false); });
      paint();
      return { li, segment, toggleCut, toggleMute, toggleVoice, input };
    });
    list.append(...rows.map(row => row.li));
    list.rows = rows;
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

  // Une el estudio con la lista de frases: seleccionar, atajos de teclado y repintar al cambiar algo.
  function connect(editor, rowsList, workspace) {
    const rowsById = () => new Map((rowsList().rows || []).map(row => [row.segment.id, row]));
    editor.onSelect((id, scroll) => {
      for (const row of rowsList().rows || []) row.li.classList.toggle('selected', row.segment.id === id);
      if (scroll) rowsById().get(id)?.li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
    workspace.addEventListener('keydown', event => {
      if (event.target.closest('textarea, input, select') || event.ctrlKey || event.metaKey || event.altKey) return;
      const rows = rowsList().rows || [];
      const index = rows.findIndex(row => row.segment.id === editor.selected);
      const row = rows[index];
      const key = event.key.toLowerCase();
      if (key === ' ') { event.preventDefault(); editor.play(); }
      else if (key === 'arrowright' || key === 'arrowleft') {
        const next = rows[Math.min(rows.length - 1, Math.max(0, index + (key === 'arrowright' ? 1 : -1)))] || rows[0];
        if (next) { event.preventDefault(); editor.select(next.segment.id); editor.seek(next.segment.id); }
      } else if (row && key === 'x') { event.preventDefault(); row.toggleCut(); }
      else if (row && key === 's') { event.preventDefault(); row.toggleMute(); }
      else if (row && key === 'v') { event.preventDefault(); row.toggleVoice(); }
      else if (row && key === 'enter' && event.target.tagName !== 'BUTTON') { event.preventDefault(); editor.seek(row.segment.id, true); }
    });
  }

  async function openClip(key, focusId) {
    const clip = data.temas.flatMap(t => t.clips).find(c => c.clave === key);
    if (!clip) return;
    reopen = () => openClip(key);
    const phrases = await api('/api/abuela/frases?video=' + clip.video);
    const subtitle = element('p', 'abuela-detail-sub');
    subtitle.append(element('span', 'abuela-num', String(clip.numero).padStart(3, '0')), document.createTextNode(` ${clip.tema} · vídeo ${clip.video} · `), badge(clip.estado));

    const titulo = element('input'); titulo.value = clip.titulo; titulo.maxLength = 120;
    const tema = select(data.temasDisponibles, clip.tema), estado = select(data.estados, clip.estado);
    const pregunta = textarea(clip.pregunta), respuesta = textarea(clip.respuesta, 3), notas = textarea(clip.notas);
    const meta = element('details', 'card abuela-meta-box');
    meta.open = true;
    const metaGrid = element('div', 'abuela-meta');
    metaGrid.append(field('Título', titulo), field('Temática', tema), field('Estado', estado), field('Pregunta', pregunta), field('Respuesta resumida', respuesta), field('Notas', notas));
    meta.append(element('summary', '', 'Datos del clip'), metaGrid);

    const quitar = new Set(clip.quitar);
    const included = new Set(phrases.segmentos.filter(s => s.id >= clip.ini && s.id <= clip.fin && !quitar.has(s.id)).map(s => s.id));
    const others = new Set(clip.otras || []);
    const changes = {};
    let from = Math.max(0, phrases.segmentos.findIndex(s => s.id >= clip.ini) - 4);
    const last = phrases.segmentos.findIndex(s => s.id >= clip.fin);
    let to = last < 0 ? phrases.segmentos.length : Math.min(phrases.segmentos.length, last + 5);
    const byId = new Map(phrases.segmentos.map(s => [s.id, s]));
    const textOf = id => Object.hasOwn(changes, id) ? (changes[id] ?? byId.get(id).text) : (phrases.correcciones[id] ?? byId.get(id).text);
    const editor = studio({ phrases, segments: () => phrases.segmentos.slice(from, to), kept: id => included.has(id), text: textOf,
      other: id => others.has(id), question: () => pregunta.value.trim() || titulo.value,
      generated: [['Clip generado', clip.ruta, clip.srt], ['Solo la abuela (generado)', clip.rutaSolo, clip.srtSolo]] });
    pregunta.addEventListener('input', () => editor.paint());

    const rowsBox = element('div', 'abuela-rows');
    let rows;
    const renderRows = () => {
      const more = (text, handler) => button(text, 'button quiet abuela-more', handler);
      rows = phraseRows({ segments: phrases.segmentos.slice(from, to), corrections: phrases.correcciones, included, changes, others, label: 'Incluir en el clip',
        onChange: () => editor.paint(), onPick: (id, scroll, listen) => { editor.select(id, scroll); editor.seek(id, listen); } });
      rowsBox.replaceChildren(
        ...(from > 0 ? [more('Ver frases anteriores', () => { from = Math.max(0, from - 10); renderRows(); editor.paint(); })] : []),
        rows,
        ...(to < phrases.segmentos.length ? [more('Ver frases posteriores', () => { to = Math.min(phrases.segmentos.length, to + 10); renderRows(); editor.paint(); })] : []));
    };
    renderRows();
    const cuts = element('section', 'card abuela-cuts');
    cuts.append(element('h3', '', 'Frases: cortes, subtítulos y voces'),
      element('p', 'muted', 'Desmarca para cortar. Corrige el texto o usa «Sin subtítulo» si no se entiende: no inventes texto. ' +
        '«Otra voz» marca lo que dice otra persona: la versión «solo la abuela» lo quita y deja la pregunta escrita arriba.'),
      rowsBox);
    const message = element('p', 'abuela-message'); message.setAttribute('role', 'status');
    const save = async generar => {
      const ids = phrases.segmentos.map(s => s.id).filter(id => included.has(id));
      if (!ids.length) { message.textContent = 'Marca al menos una frase.'; return; }
      const ini = Math.min(...ids), fin = Math.max(...ids);
      const removed = phrases.segmentos.map(s => s.id).filter(id => id > ini && id < fin && !included.has(id));
      try {
        await api('/api/abuela/clip', 'PUT', { clave: key, titulo: titulo.value, tema: tema.value, estado: estado.value, pregunta: pregunta.value,
          respuesta: respuesta.value, notas: notas.value, ini, fin, quitar: removed, correcciones: changes,
          otras: [...others].filter(id => included.has(id) && id >= ini && id <= fin), generar });
        message.textContent = generar === 'solo' ? 'Guardado. Generando la versión solo la abuela…' : generar ? 'Guardado. Generando el clip…' : 'Guardado. Actualizando el Excel…';
        watchJob();
      } catch (error) { message.textContent = error.message; }
    };
    const actions = element('div', 'abuela-row-actions abuela-savebar');
    actions.append(button('Guardar cambios', 'button secondary', () => save(false)), button('Guardar y volver a generar el clip', 'button primary', () => save(true)),
      button('Generar solo la abuela', 'button secondary', () => save('solo')));
    const side = element('div', 'abuela-side'); side.append(cuts, actions, message);
    const main = element('div', 'abuela-main'); main.append(editor.root, meta);
    const workspace = element('div', 'abuela-workspace'); workspace.tabIndex = -1; workspace.append(main, side);
    connect(editor, () => rows, workspace);
    stopStudio = editor.stop;
    showDetail(detailShell(clip.titulo, subtitle), workspace);
    if (focusId !== undefined) { editor.select(focusId); editor.seek(focusId); }
  }

  async function openVideo(key, focusId) {
    const v = data.videos.find(x => x.clave === key);
    if (!v) return;
    reopen = () => openVideo(key);
    const phrases = await api('/api/abuela/frases?video=' + key);
    const subtitle = element('p', 'abuela-detail-sub', `${time(v.duracion)} en bruto · ${v.editado ? time(v.duracionEditado) + ' editado' : 'sin editar'} · ${v.nombre}`);
    const included = new Set(phrases.editado), changes = {};
    const byId = new Map(phrases.segmentos.map(s => [s.id, s]));
    const textOf = id => Object.hasOwn(changes, id) ? (changes[id] ?? byId.get(id).text) : (phrases.correcciones[id] ?? byId.get(id).text);
    const editor = studio({ phrases, segments: () => phrases.segmentos, kept: id => included.has(id), text: textOf, generated: [['Vídeo editado', v.editado, v.srt]] });
    const message = element('p', 'abuela-message'); message.setAttribute('role', 'status');
    const save = async generar => {
      const editado = Object.fromEntries(phrases.segmentos.map(s => [s.id, included.has(s.id)]));
      try {
        await api('/api/abuela/video', 'PUT', { clave: key, editado, correcciones: changes, generar });
        message.textContent = generar ? 'Guardado. Montando el vídeo editado…' : 'Guardado. Actualizando el Excel…';
        watchJob();
      } catch (error) { message.textContent = error.message; }
    };
    const actions = element('div', 'abuela-row-actions abuela-savebar');
    actions.append(button('Guardar cambios', 'button secondary', () => save(false)), button('Guardar y volver a generar el vídeo editado', 'button primary', () => save(true)));
    // Nuevo clip a partir de este vídeo.
    const create = element('details', 'card abuela-create');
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
    const rows = phraseRows({ segments: phrases.segmentos, corrections: phrases.correcciones, included, changes, label: 'Incluir en el vídeo editado',
      onChange: () => editor.paint(), onPick: (id, scroll, listen) => { editor.select(id, scroll); editor.seek(id, listen); } });
    // Al elegir frases en la línea de tiempo se proponen como clip nuevo.
    editor.onSelect(id => { if (!create.open) return; const first = Number(ini.value); if (id < first) ini.value = String(id); else fin.value = String(id); });
    const cuts = element('section', 'card abuela-cuts');
    cuts.append(element('h3', '', 'Frases del vídeo editado'),
      element('p', 'muted', 'Desmarca una frase para cortarla del vídeo editado. Corrige el texto o márcalo «Sin subtítulo» si no se entiende.'), rows);
    const clips = data.temas.flatMap(t => t.clips).filter(c => c.video === key);
    const clipList = element('section', 'card abuela-video-clips');
    if (clips.length) { clipList.append(element('h3', '', 'Sus clips')); clipList.append(...clips.map(clipCard)); }
    const side = element('div', 'abuela-side'); side.append(cuts, actions, message);
    const main = element('div', 'abuela-main'); main.append(editor.root, create, ...(clips.length ? [clipList] : []));
    const workspace = element('div', 'abuela-workspace'); workspace.tabIndex = -1; workspace.append(main, side);
    connect(editor, () => rows, workspace);
    stopStudio = editor.stop;
    showDetail(detailShell(`Vídeo ${key}`, subtitle), workspace);
    if (focusId !== undefined) { editor.select(focusId); editor.seek(focusId); }
  }

  function showDetail(...nodes) {
    detail.replaceChildren(...nodes); detail.hidden = false;
    browse.hidden = true; document.querySelector('.abuela-tabs').hidden = true;
    detail.scrollIntoView({ block: 'start' });
  }
  function closeDetail() {
    stopStudio?.(); stopStudio = null;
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

  // ---------- Trabajos (generar, transcribir, Excel, vista previa)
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
        if (trabajo?.fin && trabajo.fin !== lastJobEnd) { lastJobEnd = trabajo.fin; version = Date.now(); await load(); if (reopen) { stopStudio?.(); reopen(); } }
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
