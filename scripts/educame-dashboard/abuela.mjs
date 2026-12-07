import { spawn } from 'node:child_process';
import { createReadStream, existsSync } from 'node:fs';
import { copyFile, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// Vídeos de la abuela: biblioteca local, subtítulos y cortes. Solo escribe en EDITADOS/datos y en edicion.txt;
// los vídeos se regeneran con los scripts de la propia carpeta a través de scripts/abuela/abuela.py.
export class AbuelaError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
export const defaultPreviewDir = () => process.env.EDUCAME_ABUELA_PREVIA || join(process.env.LOCALAPPDATA || join(homedir(), '.cache'), 'educame-abuela', 'previa');
export const defaultRoot = () => process.env.EDUCAME_ABUELA_DIR || join(homedir(), 'OneDrive', 'imagenes_extraidas', '4. ABUELAJOSE', 'VIDEOS ABUELA BRUTO');
const helper = fileURLToPath(new URL('../abuela/abuela.py', import.meta.url));
const jobKinds = { guardar: 'Guardar y actualizar el Excel', excel: 'Actualizar el Excel', clip: 'Volver a generar el clip',
  video: 'Volver a generar el vídeo editado', resumen: 'Volver a generar el resumen', transcribir: 'Transcribir un vídeo nuevo',
  solo: 'Versión solo la abuela', previa: 'Preparar la vista previa del editor' };
const clipKey = /^([A-Z]):(\d{1,5})$/;

export function pythonRunner({ root, previewDir = defaultPreviewDir(), python = process.env.EDUCAME_PYTHON || 'python' }) {
  return (args, onLine = () => {}) => new Promise(resolvePromise => {
    const child = spawn(python, ['-u', helper, ...args], { env: { ...process.env, ABUELA_DIR: root, ABUELA_PREVIA: previewDir, PYTHONIOENCODING: 'utf-8', PYTHONUNBUFFERED: '1', PYTHONDONTWRITEBYTECODE: '1' }, windowsHide: true });
    let out = '', partial = '';
    const take = chunk => {
      const text = partial + chunk.toString('utf8');
      const lines = text.split(/\r?\n|\r/); partial = lines.pop();
      for (const line of lines) if (line.trim()) onLine(line);
    };
    child.stdout.on('data', chunk => { out += chunk; take(chunk); });
    child.stderr.on('data', take);
    child.on('error', error => resolvePromise({ code: 1, out: '', error: error.message }));
    child.on('close', code => { if (partial.trim()) onLine(partial); resolvePromise({ code, out }); });
  });
}

const clock = seconds => {
  const m = Math.floor(seconds / 60), s = seconds - m * 60;
  return `${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`;
};

export function createAbuela({ root = defaultRoot(), previewDir = defaultPreviewDir(), run = pythonRunner({ root, previewDir }) } = {}) {
  const datos = join(root, 'EDITADOS', 'datos');
  let library = null, job = null;
  const available = () => existsSync(join(root, 'EDITADOS'));

  async function readData(name, fallback) {
    try { return JSON.parse(await readFile(join(datos, name), 'utf8')); } catch { return fallback; }
  }
  async function writeData(name, value) {
    const path = join(datos, name);
    await writeFile(path + '.tmp', JSON.stringify(value, null, 1), 'utf8');
    await rename(path + '.tmp', path);
  }
  function busy() { if (job?.estado === 'en curso') throw new AbuelaError('Espera a que termine el trabajo en curso.', 409); }

  async function load(force = false) {
    if (!available()) return null;
    if (library && !force) return library;
    const { code, out, error } = await run(['biblioteca']);
    if (code) throw new AbuelaError('No se pudo leer la carpeta de vídeos: ' + (error || 'revisa Python y los scripts.'), 500);
    library = JSON.parse(out.slice(out.indexOf('{')));
    return library;
  }

  function start(tipo, args) {
    busy();
    const current = { tipo, titulo: jobKinds[tipo], estado: 'en curso', lineas: [], inicio: new Date().toISOString() };
    job = current;
    run([tipo, ...args], line => { current.lineas.push(line); if (current.lineas.length > 60) current.lineas.shift(); })
      .then(({ code, error }) => {
        if (error) current.lineas.push(error);
        current.estado = code ? 'error' : 'hecho';
        current.fin = new Date().toISOString();
        library = null;
      });
    return publicJob();
  }
  const publicJob = () => job && { ...job, lineas: job.lineas.slice(-12) };

  async function videoName(key) {
    const videos = await readData('videos.json', {});
    if (!Object.hasOwn(videos, key)) throw new AbuelaError('No existe ese vídeo.', 404);
    return videos[key];
  }
  async function transcript(key) {
    const name = await videoName(key);
    const data = JSON.parse(await readFile(join(root, 'EDITADOS', name, 'transcripcion.json'), 'utf8'));
    return { name, segments: data.segments.map(({ id, start, end, text }) => ({ id, start, end, text: text.trim() })) };
  }
  async function readEdition(name) {
    const folder = join(root, 'EDITADOS', name);
    const path = existsSync(join(folder, 'edicion.txt')) ? join(folder, 'edicion.txt') : join(folder, 'transcripcion.txt');
    const texts = new Map();
    for (const line of (await readFile(path, 'utf8')).split(/\r?\n/)) {
      const match = /^\s*\[(\d+)\]\s+\S+\s+-\s+\S+\s+(.*)$/.exec(line);
      if (match) texts.set(Number(match[1]), match[2].trim());
    }
    return texts;
  }

  async function phrases(key) {
    const { name, segments } = await transcript(key);
    const corrections = (await readData('correcciones.json', {}))[key] || {};
    const edition = await readEdition(name);
    const preview = join(previewDir, key + '.mp4');
    return { video: key, nombre: name, segmentos: segments, correcciones: corrections, editado: [...edition.keys()],
      previa: existsSync(preview) ? '/api/abuela/previa?video=' + encodeURIComponent(key) + '&v=' + Math.round((await stat(preview)).mtimeMs) : null };
  }

  function cleanCorrections(input) {
    const result = {};
    for (const [id, text] of Object.entries(input || {})) {
      if (!/^\d{1,5}$/.test(id)) throw new AbuelaError('Frase no válida.');
      if (text !== null && (typeof text !== 'string' || text.length > 500)) throw new AbuelaError('Revisa el texto de los subtítulos.');
      result[id] = text === null ? null : text.replace(/\s+/g, ' ').trim();
    }
    return result;
  }
  async function applyCorrections(key, changes) {
    if (!Object.keys(changes).length) return;
    const all = await readData('correcciones.json', {});
    const mine = { ...(all[key] || {}) };
    for (const [id, text] of Object.entries(changes)) { if (text === null) delete mine[id]; else mine[id] = text; }
    all[key] = mine;
    await writeData('correcciones.json', all);
  }

  async function saveClip(input) {
    busy();
    const match = clipKey.exec(input?.clave || '');
    if (!match) throw new AbuelaError('Clip no válido.');
    const [, video, id] = match;
    const clips = await readData('clips.json', []), questions = await readData('preguntas.json', []), topics = await readData('temas.json', []);
    const clip = clips.find(x => x.video === video && x.id === Number(id));
    const question = questions.find(x => x.video === video && x.id === Number(id));
    if (!clip || !question) throw new AbuelaError('Este clip ya no existe.', 404);
    const { segments } = await transcript(video);
    const ids = new Set(segments.map(x => x.id));
    const ini = Number(input.ini), fin = Number(input.fin);
    const quitar = [...new Set((input.quitar || []).map(Number))].filter(x => x > ini && x < fin).sort((a, b) => a - b);
    if (!ids.has(ini) || !ids.has(fin) || ini > fin) throw new AbuelaError('Elige al menos una frase para el clip.');
    const titulo = String(input.titulo || '').trim();
    if (!titulo || titulo.length > 120) throw new AbuelaError('Escribe un título de hasta 120 caracteres.');
    if (!topics.includes(input.tema)) throw new AbuelaError('Elige una temática.');
    const states = (await load())?.estados || [];
    if (!states.includes(input.estado)) throw new AbuelaError('Elige un estado.');
    Object.assign(clip, { titulo, ini, fin, quitar });
    // Voces marcadas a mano (frases que no son de la abuela): las usa la versión «solo la abuela».
    if (Array.isArray(input.otras)) clip.otras = [...new Set(input.otras.map(Number))].filter(x => x >= ini && x <= fin && !quitar.includes(x)).sort((a, b) => a - b);
    for (const field of ['pregunta', 'respuesta', 'notas']) question[field] = String(input[field] ?? '').trim().slice(0, 2000);
    Object.assign(question, { tema: input.tema, estado: input.estado });
    const changes = cleanCorrections(input.correcciones);
    await writeData('clips.json', clips);
    await writeData('preguntas.json', questions);
    if (Object.keys(changes).length) await writeEdition(video, changes);
    await applyCorrections(video, changes);
    library = null;
    if (input.generar === 'solo') return start('solo', [input.clave]);
    return start(input.generar ? 'clip' : 'guardar', input.generar ? [input.clave] : []);
  }

  async function newClip(input) {
    busy();
    const video = String(input?.video || '');
    const { segments } = await transcript(video);
    const ini = Number(input.ini), fin = Number(input.fin);
    const ids = new Set(segments.map(x => x.id));
    if (!ids.has(ini) || !ids.has(fin) || ini > fin) throw new AbuelaError('Elige la primera y la última frase.');
    const clips = await readData('clips.json', []), questions = await readData('preguntas.json', []), topics = await readData('temas.json', []);
    if (clips.some(x => x.video === video && x.id === ini)) throw new AbuelaError('Ya hay un clip que empieza en esa frase.', 409);
    const titulo = String(input.titulo || '').trim();
    if (!titulo || titulo.length > 120) throw new AbuelaError('Escribe un título de hasta 120 caracteres.');
    if (!topics.includes(input.tema)) throw new AbuelaError('Elige una temática.');
    clips.push({ video, id: ini, titulo, ini, fin, quitar: [] });
    questions.push({ tema: input.tema, video, id: ini, pregunta: String(input.pregunta || titulo).trim().slice(0, 2000), respuesta: '', estado: 'Respondida', notas: '' });
    await writeData('clips.json', clips);
    await writeData('preguntas.json', questions);
    library = null;
    return start('clip', [`${video}:${ini}`]);
  }

  // edicion.txt (vídeo editado completo): una línea por frase que se queda. Las correcciones de subtítulos
  // se aplican también aquí para que una frase diga lo mismo en el clip, en el resumen y en el vídeo editado.
  async function writeEdition(key, changes, keep = {}) {
    const { name, segments } = await transcript(key);
    const folder = join(root, 'EDITADOS', name);
    const edition = await readEdition(name);
    const corrections = (await readData('correcciones.json', {}))[key] || {};
    const lines = [];
    for (const segment of segments) {
      const kept = Object.hasOwn(keep, segment.id) ? Boolean(keep[segment.id]) : edition.has(segment.id);
      if (!kept) continue;
      let text = corrections[segment.id] ?? edition.get(segment.id) ?? segment.text;
      if (Object.hasOwn(changes, segment.id)) text = changes[segment.id] ?? segment.text;
      lines.push(`[${String(segment.id).padStart(3, '0')}] ${clock(segment.start)} - ${clock(segment.end)}  ${text}`);
    }
    if (!lines.length) throw new AbuelaError('El vídeo editado necesita al menos una frase.');
    const target = join(folder, 'edicion.txt'), backup = join(folder, 'edicion.antes-terraza.txt');
    if (existsSync(target) && !existsSync(backup)) await copyFile(target, backup);
    await writeFile(target, lines.join('\n') + '\n', 'utf8');
  }

  async function saveVideo(input) {
    busy();
    const key = String(input?.clave || '');
    const changes = cleanCorrections(input.correcciones);
    await writeEdition(key, changes, input.editado && typeof input.editado === 'object' ? input.editado : {});
    await applyCorrections(key, changes);
    library = null;
    return start(input.generar ? 'video' : 'excel', input.generar ? [key] : []);
  }

  async function generate(input) {
    if (input?.tipo === 'resumen') return start('resumen', []);
    if (input?.tipo === 'excel') return start('excel', []);
    if (input?.tipo === 'solo') {
      if (input.clave !== undefined && !clipKey.test(input.clave)) throw new AbuelaError('Clip no válido.');
      return start('solo', [input.clave || 'todos']);
    }
    if (input?.tipo === 'previa') { const key = String(input.video || ''); await videoName(key); return start('previa', [key]); }
    if (input?.tipo === 'transcribir') {
      const lib = await load();
      const item = lib.nuevos.find(x => x.ruta === input.ruta);
      if (!item) throw new AbuelaError('Ese vídeo no está pendiente de procesar.', 404);
      return start('transcribir', [item.ruta]);
    }
    throw new AbuelaError('Acción no válida.');
  }

  let searchCache = null;
  async function search(query) {
    const words = String(query || '').toLocaleLowerCase('es').normalize('NFD').replace(/\p{M}/gu, '').split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    if (!searchCache) {
      searchCache = [];
      for (const key of Object.keys(await readData('videos.json', {}))) {
        try { for (const s of (await transcript(key)).segments) searchCache.push({ video: key, ...s, plain: s.text.toLocaleLowerCase('es').normalize('NFD').replace(/\p{M}/gu, '') }); } catch {}
      }
      setTimeout(() => { searchCache = null; }, 60_000).unref?.();
    }
    return searchCache.filter(x => words.every(w => x.plain.includes(w))).slice(0, 80).map(({ plain, ...rest }) => rest);
  }

  // Vista previa del editor: vive fuera de OneDrive y se pide por la letra del vídeo.
  async function preview(key, request, response) {
    await videoName(String(key || ''));
    return stream(join(previewDir, key + '.mp4'), request, response);
  }
  async function file(path, request, response) {
    const full = resolve(root, path || '');
    if (relative(root, full).startsWith('..') || !full.startsWith(resolve(root) + sep) || !/\.(mp4|srt)$/i.test(full)) throw new AbuelaError('Archivo no permitido.', 403);
    return stream(full, request, response);
  }
  async function stream(full, request, response) {
    const info = await stat(full).catch(() => null);
    if (!info?.isFile()) throw new AbuelaError('No encuentro ese archivo.', 404);
    if (full.toLowerCase().endsWith('.srt')) {
      response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cross-Origin-Resource-Policy': 'same-origin' });
      response.end(await readFile(full));
      return;
    }
    const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range || '');
    let startByte = 0, endByte = info.size - 1, status = 200;
    if (range) {
      startByte = range[1] ? Number(range[1]) : Math.max(0, info.size - Number(range[2]));
      endByte = range[1] && range[2] ? Math.min(Number(range[2]), info.size - 1) : info.size - 1;
      if (startByte > endByte || startByte >= info.size) { response.writeHead(416, { 'Content-Range': `bytes */${info.size}` }); response.end(); return; }
      status = 206;
    }
    response.writeHead(status, { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cross-Origin-Resource-Policy': 'same-origin', 'Content-Length': endByte - startByte + 1,
      ...(status === 206 ? { 'Content-Range': `bytes ${startByte}-${endByte}/${info.size}` } : {}) });
    const stream = createReadStream(full, { start: startByte, end: endByte });
    response.on('close', () => stream.destroy());
    stream.pipe(response);
  }

  async function overview() {
    if (!available()) return { disponible: false, raiz: root };
    const lib = await load();
    return { disponible: true, ...lib, temasDisponibles: await readData('temas.json', []), trabajo: publicJob() };
  }

  return { overview, phrases, saveClip, newClip, saveVideo, generate, search, file, preview, job: publicJob };
}
