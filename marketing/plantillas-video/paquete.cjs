#!/usr/bin/env node
'use strict';
// Prepara el paquete de programación de una o varias campañas aprobadas: un envío por red,
// con su archivo, fecha en horario de Madrid, texto y enlace con el utm_source de esa red.
// No programa nada: deja el paquete para LA TERRAZA → Publicar o para publicar a mano.
// Uso: node marketing/plantillas-video/paquete.cjs <salida.json> docs/marketing/<campaña>.md [...]
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const raiz = path.resolve(__dirname, '..', '..');

const REDES = [
  [/^instagram \(story\)$/i, { red: 'instagram', superficie: 'story' }],
  [/^instagram reels$/i, { red: 'instagram', superficie: 'reel' }],
  [/^instagram$/i, { red: 'instagram', superficie: 'feed' }],
  [/^facebook$/i, { red: 'facebook', superficie: 'feed' }],
  [/^youtube shorts$/i, { red: 'youtube', superficie: 'short' }],
  [/^youtube$/i, { red: 'youtube', superficie: 'video' }],
  [/^tiktok$/i, { red: 'tiktok', superficie: 'bandeja' }],
  [/^linkedin \(a mano\)$/i, { red: 'linkedin', superficie: 'feed', aMano: true }],
];

function redesDe(texto) {
  return texto.split(/\s+(?:y|e)\s+/).map(parte => {
    const regla = REDES.find(([patron]) => patron.test(parte.trim()));
    if (!regla) throw new Error(`Red desconocida: «${parte}»`);
    return { ...regla[1] };
  });
}

// «lun 11-01-2027 20:30» en horario de Madrid → ISO con su desfase.
function fechaMadrid(texto, minutosDespues = 0) {
  const m = /(\d{2})-(\d{2})-(\d{4}) (\d{2}):(\d{2})/.exec(texto);
  if (!m) throw new Error(`Fecha sin formato dd-mm-aaaa hh:mm: «${texto}»`);
  const [, d, mes, a, h, min] = m.map(Number);
  const utc = Date.UTC(a, mes - 1, d, h, min);
  const partes = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(utc));
  const v = Object.fromEntries(partes.map(p => [p.type, p.value]));
  const desfase = (Date.UTC(+v.year, +v.month - 1, +v.day, +v.hour, +v.minute) - utc) / 60000;
  // Sumar al instante permite que una serie continúe después de medianoche.
  const instante = new Date(utc + (minutosDespues - desfase) * 60000);
  const local = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    timeZoneName: 'longOffset' }).formatToParts(instante);
  const f = Object.fromEntries(local.map(p => [p.type, p.value]));
  return { iso: `${f.year}-${f.month}-${f.day}T${f.hour}:${f.minute}:00${f.timeZoneName.replace('GMT', '')}`, instante };
}

function filasDe(archivo) {
  const md = fs.readFileSync(archivo, 'utf8');
  const campana = path.basename(archivo, '.md');
  return md.split(/\r?\n/).filter(l => /^\| `[a-z0-9-]+` \|/.test(l)).map(l => {
    const c = l.split('|').slice(1, -1).map(s => s.trim());
    const [, relacion] = /(\d+:\d+)/.exec(c[1]) || [];
    return { campana, id: c[0].replace(/`/g, ''), formato: c[1], relacion, redes: c[2], fecha: c[3], md };
  });
}

function duracion(video) {
  try {
    return Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim());
  } catch { return null; }
}

function construir(archivos, { titulos = {}, sinteticos = {}, ahora = Date.now(), medir = duracion } = {}) {
  const envios = [], avisos = [];
  for (const archivo of archivos) {
    for (const fila of filasDe(archivo)) {
      const app = fila.campana.replace(/-\d{4}-\d{2}$/, '');
      const rel = (fila.relacion || '').replace(':', 'x');
      const carpeta = path.join(raiz, 'marketing', 'renders', app, fila.campana, `${fila.id}-${rel}`);
      const pj = path.join(carpeta, 'pieza.json');
      if (!fs.existsSync(pj)) { avisos.push(`${fila.campana}/${fila.id}-${rel}: falta el render (genera el guion).`); continue; }
      const pieza = JSON.parse(fs.readFileSync(pj, 'utf8'));
      const clave = `${fila.campana}/${fila.id}-${rel}`;
      if (pieza.estado !== 'aprobada') avisos.push(`${clave}: la pieza no está aprobada (${pieza.estado}).`);
      if (!fila.md.includes(pieza.texto)) avisos.push(`${clave}: el texto de pieza.json no coincide con la ficha de campaña.`);
      const { iso, instante } = fechaMadrid(fila.fecha);
      if (instante.getTime() <= ahora) avisos.push(`${clave}: la fecha ${iso} ya ha pasado.`);
      const archivosPieza = pieza.video ? [pieza.video] : pieza.imagenes;
      const rutas = archivosPieza.map(n => path.relative(raiz, path.join(carpeta, n)).split(path.sep).join('/'));
      for (const r of rutas) if (!fs.existsSync(path.join(raiz, r))) avisos.push(`${clave}: falta ${r}.`);
      if (pieza.video) {
        const s = medir(path.join(raiz, rutas[0]));
        if (s !== null && Math.abs(s - pieza.segundos) > 0.5) avisos.push(`${clave}: el vídeo dura ${s.toFixed(1)} s y la pieza dice ${pieza.segundos} s.`);
      }
      for (const destino of redesDe(fila.redes)) {
        const enlace = new URL(pieza.enlace);
        enlace.searchParams.set('utm_source', destino.red);
        const envio = {
          id: `${clave}/${destino.red}-${destino.superficie}`, app, campana: fila.campana, pieza: pieza.id, relacion: pieza.relacion,
          red: destino.red, superficie: destino.superficie, aMano: Boolean(destino.aMano), fecha: iso,
          tipo: pieza.video ? 'video' : 'imagenes', archivos: rutas, texto: pieza.texto, enlace: enlace.toString(),
        };
        if (destino.red === 'youtube') {
          envio.titulo = titulos[`${pieza.id}-${rel}`] || null;
          envio.visibilidad = 'public'; envio.paraNinos = 'no';
          if (!envio.titulo) avisos.push(`${envio.id}: YouTube necesita un título.`);
        }
        if (['youtube', 'tiktok'].includes(destino.red)) {
          envio.contenidoSintetico = Boolean(pieza.hechoConIA || sinteticos[pieza.id]);
          if (destino.red === 'tiktok') envio.nota = 'Llega a la bandeja de TikTok como privado: termina la publicación en la app.';
        }
        // LA TERRAZA → Publicar manda carruseles (2 a 10 imágenes) a Instagram y Facebook, y stories a Instagram, mediante Postiz.
        if (!destino.aMano && envio.tipo === 'imagenes') {
          if (destino.superficie === 'story') {
            // Cada story lleva una imagen: la secuencia sale como stories seguidas, un minuto entre cada una.
            rutas.forEach((ruta, i) => envios.push({ ...envio, id: `${envio.id}-${i + 1}`, archivos: [ruta], tipo: 'imagen',
              fecha: fechaMadrid(fila.fecha, i).iso, formatoPanel: 'story', orden: `${i + 1} de ${rutas.length}` }));
            continue;
          } else if (rutas.length === 1) {
            envio.tipo = 'imagen';
            envio.formatoPanel = 'image';
          } else if (!['instagram', 'facebook'].includes(destino.red)) envio.bloqueo = 'El panel solo publica carruseles en Instagram y Facebook.';
          else if (rutas.length < 2 || rutas.length > 10) envio.bloqueo = `Un carrusel lleva de 2 a 10 imágenes y este tiene ${rutas.length}.`;
          else envio.formatoPanel = 'carousel';
        } else if (!destino.aMano) envio.formatoPanel = destino.superficie === 'story' ? 'story' : envio.tipo === 'video' ? 'video' : 'image';
        envios.push(envio);
      }
    }
  }
  envios.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id.localeCompare(b.id));
  const porDia = new Map();
  for (const e of envios) {
    const k = `${e.app} ${e.fecha.slice(0, 10)}`;
    const piezas = porDia.get(k) || new Set(); piezas.add(`${e.pieza}-${e.relacion}`); porDia.set(k, piezas);
  }
  for (const [k, piezas] of porDia) if (piezas.size > 1) avisos.push(`${k}: dos piezas de la misma app el mismo día (${[...piezas].join(', ')}).`);
  return { envios, avisos };
}

module.exports = { construir, redesDe, fechaMadrid, filasDe };

if (require.main === module) {
  const [salida, ...campanas] = process.argv.slice(2);
  if (!salida || !campanas.length) { console.error('Uso: node marketing/plantillas-video/paquete.cjs <salida.json> <campaña.md> [...]'); process.exit(2); }
  const previo = fs.existsSync(salida) ? JSON.parse(fs.readFileSync(salida, 'utf8')) : {};
  const { envios, avisos } = construir(campanas, { titulos: previo.titulos || {}, sinteticos: previo.sinteticos || {} });
  const paquete = { ...previo, generado: new Date().toISOString().slice(0, 10), campanas: campanas.map(c => path.basename(c, '.md')), envios, avisos };
  fs.writeFileSync(salida, JSON.stringify(paquete, null, 2) + '\n');
  console.log(`${envios.length} envíos · ${envios.filter(e => e.bloqueo).length} bloqueados en el panel · ${envios.filter(e => e.aMano).length} a mano`);
  for (const a of avisos) console.log('AVISO ' + a);
  for (const e of envios.filter(x => x.bloqueo)) console.log('BLOQUEO ' + e.id + ': ' + e.bloqueo);
}
