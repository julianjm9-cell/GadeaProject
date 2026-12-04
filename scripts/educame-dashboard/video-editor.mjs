// Editor de vídeo de LA TERRAZA: un vídeo en bruto + una petición → un clip editado con ffmpeg.
// Un modelo (Claude Code o Codex) traduce la petición en un plan; ffmpeg lo ejecuta en local.
import { spawn } from 'node:child_process';
import { createReadStream, createWriteStream, existsSync, readdirSync } from 'node:fs';
import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { pipeline } from 'node:stream/promises';

export class VideoEditorError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export const formats = {
  original: null,
  vertical: { width: 1080, height: 1920, fill: 'crop' },
  'vertical-fondo': { width: 1080, height: 1920, fill: 'blur' },
  cuadrado: { width: 1080, height: 1080, fill: 'crop' },
  horizontal: { width: 1920, height: 1080, fill: 'crop' },
};

export const defaultOptions = { quitarSilencios: true, formato: 'original', duracionMaxima: 0, inicio: 0, fin: 0,
  velocidad: 1, normalizarAudio: true, subtitulos: false, umbralSilencio: -35, silencioMinimo: 0.6 };

const clamp = (value, min, max, fallback) => Number.isFinite(Number(value)) ? Math.min(max, Math.max(min, Number(value))) : fallback;

// Acepta solo claves conocidas y valores en rango: el plan de un modelo nunca llega tal cual a ffmpeg.
export function normalizeOptions(input = {}) {
  const value = { ...defaultOptions };
  if (typeof input.quitarSilencios === 'boolean') value.quitarSilencios = input.quitarSilencios;
  if (Object.hasOwn(formats, input.formato)) value.formato = input.formato;
  value.duracionMaxima = clamp(input.duracionMaxima, 0, 3600, 0);
  value.inicio = clamp(input.inicio, 0, 36000, 0);
  value.fin = clamp(input.fin, 0, 36000, 0);
  value.velocidad = clamp(input.velocidad, 0.5, 2, 1);
  if (typeof input.normalizarAudio === 'boolean') value.normalizarAudio = input.normalizarAudio;
  if (typeof input.subtitulos === 'boolean') value.subtitulos = input.subtitulos;
  value.umbralSilencio = clamp(input.umbralSilencio, -60, -20, -35);
  value.silencioMinimo = clamp(input.silencioMinimo, 0.3, 5, 0.6);
  return value;
}

export function parseSilences(log) {
  const silences = [];
  let start = null;
  for (const line of String(log).split(/\r?\n/)) {
    const begin = /silence_start: (-?[\d.]+)/.exec(line);
    if (begin) start = Math.max(0, Number(begin[1]));
    const end = /silence_end: ([\d.]+)/.exec(line);
    if (end && start !== null) { silences.push({ start, end: Number(end[1]) }); start = null; }
  }
  if (start !== null) silences.push({ start, end: Infinity });
  return silences;
}

export function parseDuration(log) {
  const match = /Duration: (\d+):(\d+):([\d.]+)/.exec(String(log));
  return match ? Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]) : null;
}

// Tramos que se conservan: todo menos los silencios, con un margen para no cortar sílabas.
export function keepSegments({ duration, silences = [], inicio = 0, fin = 0, padding = 0.15, minimum = 0.3 }) {
  const end = fin > inicio ? Math.min(fin, duration) : duration;
  const segments = [];
  let cursor = Math.max(0, inicio);
  for (const silence of [...silences].sort((a, b) => a.start - b.start)) {
    const cutStart = silence.start + padding, cutEnd = Math.min(silence.end, end) - padding;
    if (cutEnd <= cutStart || cutEnd <= cursor) continue;
    if (cutStart > cursor) segments.push({ start: cursor, end: Math.min(cutStart, end) });
    cursor = Math.max(cursor, cutEnd);
    if (cursor >= end) break;
  }
  if (cursor < end) segments.push({ start: cursor, end });
  return segments.filter(item => item.end - item.start >= minimum).map(item => ({
    start: Math.round(item.start * 1000) / 1000, end: Math.round(item.end * 1000) / 1000 }));
}

const between = segments => segments.map(item => `between(t,${item.start},${item.end})`).join('+');

function atempo(speed) {
  return speed === 1 ? [] : [`atempo=${speed}`];
}

export function renderArgs({ input, output, options, segments, hasAudio = true }) {
  const video = [], audio = [];
  if (segments?.length) {
    video.push(`select='${between(segments)}'`, 'setpts=N/FRAME_RATE/TB');
    audio.push(`aselect='${between(segments)}'`, 'asetpts=N/SR/TB');
  }
  if (options.velocidad !== 1) video.push(`setpts=PTS/${options.velocidad}`);
  audio.push(...atempo(options.velocidad));
  if (options.normalizarAudio) audio.push('loudnorm=I=-16:TP=-1.5:LRA=11');
  const format = formats[options.formato];
  let graph;
  const base = video.length ? video.join(',') : 'null';
  if (format?.fill === 'blur') {
    const { width: w, height: h } = format;
    graph = `[0:v]${base},split[a][b];[a]scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},boxblur=20:2[bg];` +
      `[b]scale=${w}:${h}:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1[v]`;
  } else if (format) {
    const { width: w, height: h } = format;
    graph = `[0:v]${base},scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},setsar=1[v]`;
  } else {
    graph = `[0:v]${base}[v]`;
  }
  if (hasAudio) graph += `;[0:a]${audio.length ? audio.join(',') : 'anull'}[a]`;
  const args = ['-y', '-hide_banner', '-i', input, '-filter_complex', graph, '-map', '[v]'];
  if (hasAudio) args.push('-map', '[a]', '-c:a', 'aac', '-b:a', '160k');
  if (options.duracionMaxima > 0) args.push('-t', String(options.duracionMaxima));
  args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', output);
  return args;
}

export function planPrompt(instruction, info) {
  return 'Eres el editor de vídeo de LA TERRAZA. Convierte la petición del propietario en un plan de edición. ' +
    'Responde SOLO con un objeto JSON con estas claves (omite las que no cambien): ' +
    'quitarSilencios (boolean), formato ("original" | "vertical" | "vertical-fondo" | "cuadrado" | "horizontal"), ' +
    'duracionMaxima (segundos, 0 = sin límite), inicio y fin (segundos del original, 0 = sin recorte), velocidad (0.5–2), ' +
    'normalizarAudio (boolean), subtitulos (boolean), umbralSilencio (dB, -60 a -20), silencioMinimo (segundos), resumen (frase corta en español). ' +
    '«vertical» recorta al centro para reels/TikTok/Shorts; «vertical-fondo» encaja el vídeo completo sobre un fondo desenfocado. ' +
    'Vídeo: ' + JSON.stringify(info) + '. Petición: ' + JSON.stringify(String(instruction).slice(0, 1500));
}

export function parsePlan(text) {
  const match = /\{[\s\S]*\}/.exec(String(text || ''));
  if (!match) throw new VideoEditorError(502, 'El agente no devolvió un plan de edición válido.');
  let plan;
  try { plan = JSON.parse(match[0]); } catch { throw new VideoEditorError(502, 'El agente no devolvió un plan de edición válido.'); }
  return { options: normalizeOptions(plan), resumen: typeof plan.resumen === 'string' ? plan.resumen.slice(0, 300) : '' };
}

export function findFfmpeg({ env = process.env, exists = existsSync, list = readdirSync } = {}) {
  if (env.EDUCAME_FFMPEG && exists(env.EDUCAME_FFMPEG)) return env.EDUCAME_FFMPEG;
  if (process.platform !== 'win32') return 'ffmpeg';
  const candidates = (env.PATH || '').split(';').filter(Boolean).map(path => join(path, 'ffmpeg.exe'));
  const packages = join(env.LOCALAPPDATA || '', 'Microsoft/WinGet/Packages');
  try {
    for (const dir of list(packages).filter(name => /^Gyan\.FFmpeg/.test(name))) {
      for (const build of list(join(packages, dir))) candidates.push(join(packages, dir, build, 'bin', 'ffmpeg.exe'));
    }
  } catch { /* Sin carpeta de paquetes: queda el PATH. */ }
  return candidates.find(path => exists(path)) || null;
}

function run(binary, args, cwd, onLine) {
  return new Promise(resolve => {
    const child = spawn(binary, args, { cwd, windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
    let log = '';
    child.stderr.on('data', chunk => { log += chunk; if (log.length > 4_000_000) log = log.slice(-2_000_000); onLine?.(String(chunk)); });
    child.on('error', error => resolve({ code: -1, log: log + String(error) }));
    child.on('close', code => resolve({ code, log }));
  });
}

const extensions = /\.(mp4|mov|m4v|mkv|webm|avi)$/i;

export function createVideoEditor({ directory, ffmpeg = () => findFfmpeg(), plan, transcribe, canPlan = () => Boolean(plan),
  canTranscribe = () => Boolean(transcribe), runProcess = run, maxBytes = 4 * 1024 ** 3 }) {
  const folder = join(directory, 'video-editor');
  const jobs = new Map();
  let active = Promise.resolve();
  const loaded = (async () => {
    await mkdir(folder, { recursive: true });
    for (const id of await readdir(folder)) {
      try {
        const job = JSON.parse(await readFile(join(folder, id, 'job.json'), 'utf8'));
        if (['editando', 'en-cola'].includes(job.state)) Object.assign(job, { state: 'interrumpido', message: 'Se cerró LA TERRAZA durante la edición. Vuelve a editarlo.' });
        jobs.set(job.id, job);
      } catch { /* Carpeta incompleta: se ignora. */ }
    }
  })();
  const save = job => writeFile(join(folder, job.id, 'job.json'), JSON.stringify(job, null, 2));
  const update = async (job, patch) => { Object.assign(job, patch, { updatedAt: new Date().toISOString() }); await save(job); };
  const publicJob = job => ({ id: job.id, name: job.name, state: job.state, message: job.message, resumen: job.resumen,
    options: job.options, createdAt: job.createdAt, updatedAt: job.updatedAt, size: job.size, outputSize: job.outputSize,
    duration: job.duration, outputDuration: job.outputDuration, log: (job.log || []).slice(-8), ready: job.state === 'listo' });

  async function upload(request, name) {
    await loaded;
    const clean = String(name || 'video.mp4').replace(/[^\w.\- ]+/g, '_').slice(0, 80);
    if (!extensions.test(clean)) throw new VideoEditorError(415, 'Sube un vídeo MP4, MOV, M4V, MKV, WEBM o AVI.');
    const length = Number(request.headers['content-length'] || 0);
    if (length > maxBytes) throw new VideoEditorError(413, 'El vídeo supera 4 GB.');
    const id = randomUUID(), dir = join(folder, id);
    await mkdir(dir, { recursive: true });
    const input = join(dir, 'original' + clean.match(extensions)[0].toLowerCase());
    let size = 0;
    request.on('data', chunk => { size += chunk.length; if (size > maxBytes) request.destroy(new VideoEditorError(413, 'El vídeo supera 4 GB.')); });
    try { await pipeline(request, createWriteStream(input)); } catch (error) {
      await rm(dir, { recursive: true, force: true });
      throw error instanceof VideoEditorError ? error : new VideoEditorError(400, 'La subida se interrumpió. Vuelve a intentarlo.');
    }
    if (!size) { await rm(dir, { recursive: true, force: true }); throw new VideoEditorError(400, 'El archivo está vacío.'); }
    const job = { id, name: clean, input, size, state: 'subido', message: 'Vídeo subido. Describe la edición.', createdAt: new Date().toISOString(), log: [] };
    jobs.set(id, job);
    await save(job);
    return publicJob(job);
  }

  async function probe(binary, input) {
    const result = await runProcess(binary, ['-hide_banner', '-i', input], undefined);
    return { duration: parseDuration(result.log), hasAudio: /Stream #\S+.*Audio:/.test(result.log) };
  }

  async function runJob(job, request) {
    const binary = ffmpeg();
    if (!binary) return update(job, { state: 'error', message: 'Falta ffmpeg. Instálalo con: winget install --id Gyan.FFmpeg' });
    const dir = join(folder, job.id);
    const log = line => { job.log = [...(job.log || []), line].slice(-30); };
    try {
      await update(job, { state: 'editando', message: 'Analizando el vídeo…' });
      const info = await probe(binary, job.input);
      if (!info.duration) throw new VideoEditorError(422, 'ffmpeg no reconoce el vídeo. Prueba con otro formato.');
      job.duration = info.duration;
      let options = normalizeOptions(request.options), resumen = '';
      if (request.instruction?.trim()) {
        if (!plan || !(await canPlan())) throw new VideoEditorError(503, 'No hay ningún motor de IA listo para interpretar la petición. Usa las opciones del formulario.');
        log('El agente prepara el plan de edición…');
        await update(job, { message: 'El agente interpreta tu petición…' });
        ({ options, resumen } = parsePlan(await plan(planPrompt(request.instruction, { duracionSegundos: Math.round(info.duration), audio: info.hasAudio, opcionesDelFormulario: options }))));
      }
      await update(job, { options, resumen });
      let silences = [];
      if (options.quitarSilencios && info.hasAudio) {
        log('Buscando silencios…');
        const detect = await runProcess(binary, ['-hide_banner', '-i', job.input, '-af',
          `silencedetect=noise=${options.umbralSilencio}dB:d=${options.silencioMinimo}`, '-f', 'null', '-'], dir);
        silences = parseSilences(detect.log);
        log(`${silences.length} silencios detectados.`);
      }
      const segments = keepSegments({ duration: info.duration, silences, inicio: options.inicio, fin: options.fin });
      if (!segments.length) throw new VideoEditorError(422, 'No queda ningún tramo con sonido. Baja el umbral de silencio.');
      const needCut = options.quitarSilencios || options.inicio > 0 || options.fin > 0;
      await update(job, { message: 'Montando el clip…' });
      const staged = join(dir, options.subtitulos ? 'montaje.mp4' : 'editado.mp4');
      const render = await runProcess(binary, renderArgs({ input: job.input, output: staged, options,
        segments: needCut ? segments : null, hasAudio: info.hasAudio }), dir);
      if (render.code !== 0) throw new VideoEditorError(500, 'ffmpeg no pudo montar el clip: ' + render.log.trim().split(/\r?\n/).slice(-2).join(' '));
      let output = staged, warning = '';
      if (options.subtitulos) {
        if (!transcribe || !canTranscribe() || !info.hasAudio) {
          await rename(staged, join(dir, 'editado.mp4')); output = join(dir, 'editado.mp4');
          warning = ' Sin subtítulos: configura OpenAI API en Conexiones para transcribir.';
        } else {
          await update(job, { message: 'Transcribiendo para los subtítulos…' });
          const audio = join(dir, 'audio.mp3');
          await runProcess(binary, ['-y', '-hide_banner', '-i', staged, '-vn', '-ac', '1', '-ar', '16000', '-b:a', '48k', audio], dir);
          await writeFile(join(dir, 'subtitulos.srt'), await transcribe(audio));
          const style = "subtitles=subtitulos.srt:force_style='FontName=Arial,FontSize=13,Bold=1,Outline=2,Shadow=0,MarginV=60,Alignment=2'";
          const burn = await runProcess(binary, ['-y', '-hide_banner', '-i', 'montaje.mp4', '-vf', style, '-c:a', 'copy', '-c:v', 'libx264',
            '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', 'editado.mp4'], dir);
          if (burn.code !== 0) throw new VideoEditorError(500, 'No se pudieron incrustar los subtítulos.');
          output = join(dir, 'editado.mp4');
          await rm(staged, { force: true });
        }
      }
      const result = await probe(binary, output);
      await update(job, { state: 'listo', output, outputSize: (await stat(output)).size, outputDuration: result.duration,
        message: `Listo: ${Math.round(info.duration)} s → ${Math.round(result.duration || 0)} s.${warning}` });
    } catch (error) {
      await update(job, { state: 'error', message: error.message || 'La edición falló.' });
    }
  }

  async function edit(body) {
    await loaded;
    const job = jobs.get(body?.id);
    if (!job) throw new VideoEditorError(404, 'No encuentro ese vídeo. Súbelo de nuevo.');
    if (['editando', 'en-cola'].includes(job.state)) throw new VideoEditorError(409, 'Ese vídeo ya se está editando.');
    const instruction = typeof body.instruction === 'string' ? body.instruction.slice(0, 1500) : '';
    await update(job, { state: 'en-cola', message: 'En cola…', log: [], instruction });
    active = active.then(() => runJob(job, { instruction, options: body.options || {} }));
    return publicJob(job);
  }

  async function list() {
    await loaded;
    return { ffmpeg: Boolean(ffmpeg()), ai: Boolean(plan) && Boolean(await canPlan()), subtitles: Boolean(transcribe) && canTranscribe(),
      jobs: [...jobs.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 20).map(publicJob) };
  }

  async function download(id, response) {
    await loaded;
    const job = jobs.get(id);
    if (!job?.output || job.state !== 'listo' || !existsSync(job.output)) throw new VideoEditorError(404, 'El vídeo editado no está disponible.');
    response.writeHead(200, { 'Content-Type': 'video/mp4', 'Content-Length': (await stat(job.output)).size,
      'Content-Disposition': `attachment; filename="${job.name.replace(/\.[^.]+$/, '')}-editado.mp4"`, 'X-Content-Type-Options': 'nosniff' });
    await pipeline(createReadStream(job.output), response);
  }

  async function remove(id) {
    await loaded;
    const job = jobs.get(id);
    if (!job) return { removed: false };
    if (['editando', 'en-cola'].includes(job.state)) throw new VideoEditorError(409, 'Espera a que termine la edición.');
    jobs.delete(id);
    await rm(join(folder, id), { recursive: true, force: true });
    return { removed: true };
  }

  return { upload, edit, list, download, remove, ready: loaded };
}

// Transcripción con la API de OpenAI (solo si el propietario guardó su clave en Conexiones).
export function openaiTranscriber(key, fetchImpl = fetch) {
  return async path => {
    const form = new FormData();
    form.append('model', 'whisper-1');
    form.append('response_format', 'srt');
    form.append('file', new Blob([await readFile(path)], { type: 'audio/mpeg' }), 'audio.mp3');
    const response = await fetchImpl('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST', headers: { Authorization: 'Bearer ' + key }, body: form, signal: AbortSignal.timeout(300_000) });
    if (!response.ok) throw new VideoEditorError(502, 'OpenAI no pudo transcribir el audio (' + response.status + ').');
    return response.text();
  };
}
