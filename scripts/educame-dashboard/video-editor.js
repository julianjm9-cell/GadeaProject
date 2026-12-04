// Interfaz del agente editor de vídeo (pantalla Vídeo).
const states = { subido: 'Subido', 'en-cola': 'En cola', editando: 'Editando', listo: 'Listo', error: 'Error', interrumpido: 'Interrumpido' };
const formatNames = { original: 'Formato original', vertical: 'Vertical 9:16', 'vertical-fondo': 'Vertical con fondo', cuadrado: 'Cuadrado 1:1', horizontal: 'Horizontal 16:9' };

export function setupVideoEditor({ api }) {
  const form = document.querySelector('#video-editor-form');
  if (!form) return;
  const list = document.querySelector('#video-editor-list');
  const status = document.querySelector('#video-editor-status');
  const message = form.querySelector('.form-message');
  const submit = form.querySelector('button[type="submit"]');
  let timer;

  const show = (text, error = false) => { message.hidden = !text; message.textContent = text || ''; message.classList.toggle('error', error); };
  const size = bytes => bytes > 1e9 ? (bytes / 1e9).toFixed(1) + ' GB' : Math.max(1, Math.round(bytes / 1e6)) + ' MB';
  const seconds = value => value ? Math.round(value) + ' s' : '—';

  function item(job) {
    const card = document.createElement('article');
    card.className = 'item video-editor-job';
    card.dataset.state = job.state;
    const title = document.createElement('h3');
    title.textContent = job.name;
    const meta = document.createElement('p');
    meta.className = 'item-meta';
    meta.textContent = [states[job.state] || job.state, size(job.size), seconds(job.duration) + (job.outputDuration ? ' → ' + seconds(job.outputDuration) : ''),
      job.options ? formatNames[job.options.formato] : ''].filter(Boolean).join(' · ');
    const text = document.createElement('p');
    text.textContent = [job.resumen, job.message].filter(Boolean).join(' — ');
    card.append(title, meta, text);
    if (job.log?.length && job.state !== 'listo') {
      const log = document.createElement('p');
      log.className = 'inline-hint';
      log.textContent = job.log.at(-1);
      card.append(log);
    }
    const actions = document.createElement('div');
    actions.className = 'actions';
    if (job.ready) {
      const link = document.createElement('a');
      link.className = 'button primary';
      link.href = '/api/editor-video/descargar?id=' + encodeURIComponent(job.id);
      link.textContent = 'Descargar vídeo editado';
      actions.append(link);
    }
    if (!['editando', 'en-cola'].includes(job.state)) {
      const again = document.createElement('button');
      again.type = 'button'; again.className = 'button secondary';
      again.textContent = job.state === 'subido' ? 'Editar este vídeo' : 'Volver a editar';
      again.addEventListener('click', () => start(job.id));
      const remove = document.createElement('button');
      remove.type = 'button'; remove.className = 'button secondary';
      remove.textContent = 'Borrar';
      remove.addEventListener('click', async () => {
        if (!confirm('¿Borrar el vídeo original y el editado de este equipo?')) return;
        await api('/api/editor-video/borrar', 'POST', { id: job.id }).catch(error => show(error.message, true));
        load();
      });
      actions.append(again, remove);
    }
    card.append(actions);
    return card;
  }

  async function load() {
    clearTimeout(timer);
    try {
      const data = await api('/api/editor-video');
      status.textContent = !data.ffmpeg ? 'Falta ffmpeg: instálalo con winget install --id Gyan.FFmpeg y reinicia LA TERRAZA.' :
        [data.ai ? 'El agente interpreta tus peticiones con Claude Code o Codex.' : 'Sin motor de IA: usa las opciones del formulario.',
          data.subtitles ? 'Subtítulos automáticos con OpenAI.' : 'Para subtítulos automáticos, configura OpenAI API en Conexiones.'].join(' ');
      submit.disabled = !data.ffmpeg;
      list.replaceChildren(...(data.jobs.length ? data.jobs.map(item) : [Object.assign(document.createElement('p'), { className: 'empty', textContent: 'Los vídeos que edites aparecerán aquí. Se guardan solo en este equipo.' })]));
      if (data.jobs.some(job => ['editando', 'en-cola'].includes(job.state)) && location.hash === '#video') timer = setTimeout(load, 3000);
    } catch (error) { status.textContent = 'No se pudo consultar el editor: ' + error.message; }
  }

  function options() {
    const values = new FormData(form);
    return { quitarSilencios: values.get('quitarSilencios') === 'on', formato: values.get('formato'),
      duracionMaxima: Number(values.get('duracionMaxima') || 0), normalizarAudio: values.get('normalizarAudio') === 'on',
      subtitulos: values.get('subtitulos') === 'on', velocidad: Number(values.get('velocidad') || 1) };
  }

  async function start(id) {
    show('');
    try {
      await api('/api/editor-video/editar', 'POST', { id, instruction: form.elements.instruction.value, options: options() });
      load();
    } catch (error) { show(error.message, true); }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const file = form.elements.video.files[0];
    if (!file) return show('Elige un vídeo.', true);
    submit.disabled = true;
    show('Subiendo ' + file.name + ' (' + size(file.size) + ')…');
    try {
      const response = await fetch('/api/editor-video/subir?nombre=' + encodeURIComponent(file.name), {
        method: 'POST', headers: { 'Content-Type': file.type || 'application/octet-stream' }, body: file });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      await start(result.id);
      form.elements.video.value = '';
      show('Vídeo subido. El agente está editando; puedes seguir trabajando.');
    } catch (error) { show(error.message || 'No se pudo subir el vídeo.', true); }
    finally { submit.disabled = false; }
  });

  window.addEventListener('hashchange', () => { if (location.hash === '#video') load(); });
  if (location.hash === '#video') load();
}
