#!/usr/bin/env node
// Genera una pieza de Educame (vídeo MP4 o imágenes) a partir de un guion JSON.
// Uso: node marketing/plantillas-video/generar.cjs <guion.json> [--solo-imagenes] [--salida <carpeta>]
// Cada escena se dibuja como tarjeta HTML con Playwright y ffmpeg las une. No publica nada.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..', '..');
const tamanos = { '9:16': [1080, 1920], '4:5': [1080, 1350], '1:1': [1080, 1080], '16:9': [1920, 1080] };
// Márgenes que tapan los botones y el texto de Reels, TikTok y Shorts.
const seguro = { '9:16': [210, 330], '4:5': [70, 70], '1:1': [70, 70], '16:9': [60, 60] };
const leer = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const marcas = leer(path.join(__dirname, 'marcas.json'));
const formatos = leer(path.join(__dirname, 'formatos.json'));
const fallo = mensaje => { throw new Error(mensaje); };
const esc = value => String(value ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const papelBase = papel => String(papel || '').replace(/[+?*]$/, '');

function cumplePapeles(patron, papeles) {
  // Comprueba el orden con un autómata sencillo: «+» una o más, «?» opcional, «*» cero o más.
  const encaja = (p, i) => {
    if (p === patron.length) return i === papeles.length;
    const token = patron[p], base = papelBase(token), mod = token.at(-1);
    if (mod === '?') return encaja(p + 1, i) || (papeles[i] === base && encaja(p + 1, i + 1));
    if (mod === '*' || mod === '+') {
      if (mod === '*' && encaja(p + 1, i)) return true;
      let j = i;
      while (papeles[j] === base) { j += 1; if (encaja(p + 1, j)) return true; }
      return false;
    }
    return papeles[i] === base && encaja(p + 1, i + 1);
  };
  return encaja(0, 0);
}

function conUtm(destino, guion) {
  const url = new URL(destino);
  const red = guion.red || 'organico';
  url.searchParams.set('utm_source', red);
  url.searchParams.set('utm_medium', ['youtube', 'tiktok'].includes(red) || !guion.soloImagenes ? 'video' : 'social');
  url.searchParams.set('utm_campaign', guion.campana);
  url.searchParams.set('utm_content', `${guion.formato}-${guion.relacion.replace(':', 'x')}-${guion.id}`);
  return url.toString();
}

function validar(guion, base) {
  const formato = formatos[guion.formato] || fallo(`Formato desconocido: ${guion.formato}. Usa uno de ${Object.keys(formatos).filter(k => !k.startsWith('_')).join(', ')}.`);
  const marca = marcas[guion.app] || fallo(`App sin marca: ${guion.app}. GADEOS es privada y no entra en campañas.`);
  if (marca.privada && !guion.permisoPrivada) fallo(`${marca.nombre} es privada: añade "permisoPrivada": true solo si el propietario lo ha aprobado.`);
  if (marca.pausada && !guion.permisoPausada) fallo(`${marca.nombre} está pausada: no se promociona hasta reabrirla.`);
  if (!formato.relaciones.includes(guion.relacion)) fallo(`${formato.nombre} admite ${formato.relaciones.join(', ')}.`);
  if (!/^[a-z0-9]+-\d{4}-\d{2}$/.test(guion.campana || '')) fallo('La campaña sigue el patrón <app>-<aaaa-mm>, por ejemplo profesor-2027-01.');
  if (!/^[a-z0-9-]+$/.test(guion.id || '')) fallo('Añade un "id" corto en minúsculas para la pieza, por ejemplo crear-juego.');
  if (/"RELLENAR/.test(JSON.stringify(guion))) fallo('El guion tiene campos «RELLENAR» sin completar.');
  const escenas = guion.escenas || [];
  if (!cumplePapeles(formato.papeles, escenas.map(e => e.papel))) {
    fallo(`Orden de escenas no válido para ${formato.nombre}: ${escenas.map(e => e.papel).join(' → ')}. Esperado: ${formato.papeles.join(' → ')}.`);
  }
  escenas.forEach((escena, i) => {
    escena.segundos ??= formato.segundosPorPapel[escena.papel] ?? 4;
    if (escena.captura) {
      escena.archivo = path.resolve(base, escena.captura);
      if (!fs.existsSync(escena.archivo)) escena.archivo = path.resolve(root, escena.captura);
      if (!fs.existsSync(escena.archivo)) fallo(`Escena ${i + 1}: no encuentro la captura ${escena.captura}.`);
    }
    if (escena.tipo === 'cita' && !(escena.fuente && escena.permiso === true)) {
      fallo(`Escena ${i + 1}: un testimonio necesita "fuente" real y "permiso": true. No se inventan opiniones.`);
    }
    if (escena.tipo === 'pregunta' && !(escena.opciones?.length >= 2 && Number.isInteger(escena.correcta) && escena.opciones[escena.correcta])) {
      fallo(`Escena ${i + 1}: la pregunta necesita "opciones" y el índice "correcta".`);
    }
  });
  const total = escenas.reduce((sum, e) => sum + e.segundos, 0);
  const [min, max] = formato.segundos;
  if (!guion.soloImagenes && (total < min || total > max)) fallo(`Dura ${total} s y ${formato.nombre} pide entre ${min} y ${max} s.`);
  return { formato, marca, total };
}

const imagen = file => {
  const ext = path.extname(file).slice(1).toLowerCase();
  const tipo = ext === 'svg' ? 'svg+xml' : ext === 'jpg' ? 'jpeg' : ext;
  return `data:image/${tipo};base64,${fs.readFileSync(file).toString('base64')}`;
};

// Letra propia de la marca. Solo la usan los guiones con "kit": true; los anteriores conservan su aspecto.
const letraMarca = () => [400, 700, 800].map(peso => `@font-face{font-family:"DM Sans";font-weight:${peso};src:url(data:font/woff2;base64,` +
  `${fs.readFileSync(path.join(root, 'marketing', 'marca', 'letras', `dm-sans-latin-${peso}.woff2`)).toString('base64')})}`).join('');

function tarjeta(escena, n, guion, marca, ancho, alto) {
  const [arriba, abajo] = seguro[guion.relacion];
  const horizontal = guion.relacion === '16:9';
  const pasos = guion.escenas.length;
  const logoKit = guion.kit && ['simbolo', 'completo'].map(n => `marketing/marca/${guion.app}/logos/${n}.png`).find(f => fs.existsSync(path.join(root, f)));
  if (logoKit) marca = { ...marca, logo: logoKit };
  const logo = marca.logo ? `<img class="logo" src="${imagen(path.join(root, marca.logo))}" alt="">` : '';
  const cabecera = `<header>${logo}<span>${esc(marca.nombre)}</span><b>${esc(escena.etiqueta || '')}</b></header>`;
  const barra = `<nav>${guion.escenas.map((_, j) => `<i class="${j <= n ? 'on' : ''}"></i>`).join('')}</nav>`;
  const pie = `<footer><span>${esc(marca.url)}</span><span>${esc(guion.aviso || '')}</span></footer>`;
  // «recorte»: [x, y, ancho, alto] en píxeles de la captura. Amplía esa zona (útil para capturas de escritorio).
  const captura = archivo => {
    if (Array.isArray(escena.recorte)) {
      const [x, y, w, h] = escena.recorte;
      const png = fs.readFileSync(archivo), W = png.readUInt32BE(16), H = png.readUInt32BE(20);
      const pos = (v, total, parte) => (total === parte ? 0 : (v / (total - parte)) * 100);
      return `<figure class="recortada ${horizontal ? 'ancha' : ''}"><div class="zona" style="aspect-ratio:${w}/${h};background-image:url('${imagen(archivo)}');` +
        `background-size:${(W / w) * 100}% auto;background-position:${pos(x, W, w)}% ${pos(y, H, h)}%"></div></figure>`;
    }
    return `<figure class="${horizontal ? 'ancha' : ''}"><img class="shot" data-offset="${escena.desplazamiento || 0}" src="${imagen(archivo)}" alt=""></figure>`;
  };
  let cuerpo = '';
  if (escena.tipo === 'captura') {
    cuerpo = `<div class="texto fit"><h1>${esc(escena.titulo)}</h1><p>${esc(escena.texto)}</p></div>${captura(escena.archivo)}`;
  } else if (escena.tipo === 'antes-despues') {
    cuerpo = `<div class="texto fit"><h1>${esc(escena.titulo)}</h1></div><div class="duo"><section class="antes"><h2>Antes</h2><ul>${(escena.antes || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>` +
      `<section class="despues"><h2>Con ${esc(marca.nombre)}</h2>${escena.archivo ? captura(escena.archivo) : `<ul>${(escena.despues || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul>`}</section></div>`;
  } else if (escena.tipo === 'pregunta') {
    const letras = 'ABCDEF';
    cuerpo = `<div class="texto fit"><h1>${esc(escena.titulo)}</h1>${escena.revelar ? `<p>${esc(escena.explicacion || '')}</p>` : '<p>Piensa tu respuesta…</p>'}</div>` +
      `<ol class="opciones">${escena.opciones.map((o, j) => `<li class="${escena.revelar ? (j === escena.correcta ? 'ok' : 'no') : ''}"><b>${letras[j]}</b>${esc(o)}</li>`).join('')}</ol>`;
  } else if (escena.tipo === 'cita') {
    cuerpo = `<blockquote class="fit">«${esc(escena.texto)}»<cite>${esc(escena.fuente)}</cite></blockquote>`;
  } else if (escena.tipo === 'cierre') {
    cuerpo = `<div class="cierre">${marca.logo ? `<img class="logo-grande" src="${imagen(path.join(root, marca.logo))}" alt="">` : `<strong class="marca">${esc(marca.nombre)}</strong>`}` +
      `<h1>${esc(escena.titulo)}</h1><p>${esc(escena.texto || '')}</p><span class="boton">${esc(escena.url || marca.url)}</span></div>`;
  } else {
    cuerpo = `<div class="grande fit"><h1>${esc(escena.titulo)}</h1><p>${esc(escena.texto || '')}</p></div>`;
  }
  const escala = Math.min(ancho, alto) / 1080;
  return `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}html,body{width:${ancho}px;height:${alto}px;overflow:hidden}
body{background:${marca.fondo};color:#fff;font:${42 * escala}px "Segoe UI",system-ui,sans-serif;padding:${arriba}px ${78 * escala}px ${abajo}px;display:flex;flex-direction:column;gap:${28 * escala}px}
header{display:flex;align-items:center;gap:${16 * escala}px;font-size:${30 * escala}px;font-weight:650}
header b{margin-left:auto;color:${marca.acento};letter-spacing:2px;text-transform:uppercase}
.logo{height:${54 * escala}px;width:auto;background:#fff;border-radius:12px;padding:4px}
h1{font-size:${64 * escala}px;line-height:1.1;letter-spacing:-1.5px}.fit{padding-bottom:0.2em}h2{font-size:${34 * escala}px;margin-bottom:12px;color:${marca.acento}}
p{margin-top:${18 * escala}px;line-height:1.25;color:#e3edff}
.texto{max-height:${(horizontal ? 520 : 340) * escala}px;overflow:hidden;flex:none}
.grande{flex:1;display:flex;flex-direction:column;justify-content:center;overflow:hidden}.grande h1{font-size:${96 * escala}px}.grande p{font-size:${50 * escala}px}
figure{flex:1;min-height:0;border-radius:${40 * escala}px;background:#fff;overflow:hidden;box-shadow:0 12px 36px #00163050}
.shot{width:100%;display:block}figure.recortada{flex:none;align-self:center;width:100%}.zona{width:100%;background-repeat:no-repeat}
.duo{flex:1;display:grid;grid-template-columns:1fr 1fr;gap:${24 * escala}px;min-height:0}
.duo section{border-radius:${32 * escala}px;padding:${28 * escala}px;display:flex;flex-direction:column;min-height:0}
.antes{background:#ffffff14}.despues{background:#ffffff26}.duo li{margin:0 0 14px 1em;line-height:1.2}.duo figure{border-radius:20px}
.opciones{list-style:none;padding:0;display:grid;gap:${22 * escala}px;margin-top:auto;margin-bottom:auto}
.opciones li{background:#ffffff1f;border-radius:${26 * escala}px;padding:${28 * escala}px;display:flex;gap:${22 * escala}px;font-size:${46 * escala}px}
.opciones b{color:${marca.acento}}.opciones .ok{background:${marca.acento};color:${marca.fondo}}.opciones .ok b{color:${marca.fondo}}.opciones .no{opacity:.45}
blockquote{flex:1;display:flex;flex-direction:column;justify-content:center;font-size:${62 * escala}px;line-height:1.2;overflow:hidden}
cite{display:block;margin-top:30px;font-size:${34 * escala}px;font-style:normal;color:${marca.acento}}
.cierre{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:${24 * escala}px}
.logo-grande{width:${260 * escala}px;height:auto;background:#fff;border-radius:40px;padding:18px}.marca{font-size:${90 * escala}px}
.boton{margin-top:${20 * escala}px;background:${marca.acento};color:${marca.fondo};font-weight:700;border-radius:999px;padding:${22 * escala}px ${46 * escala}px}
nav{display:flex;gap:10px;flex:none}nav i{flex:1;height:10px;border-radius:8px;background:#ffffff36}nav i.on{background:${marca.acento}}
footer{display:flex;justify-content:space-between;color:#c8dcec;font-size:${28 * escala}px;flex:none}
${horizontal ? `body{display:grid;grid-template-columns:1fr 1.15fr;grid-template-rows:auto 1fr auto auto;column-gap:60px}header,nav,footer{grid-column:1/-1}.texto{grid-column:1;grid-row:2;align-self:center;max-height:none}.grande,.cierre,blockquote,.opciones,.duo{grid-column:1/-1;grid-row:2}figure.ancha{grid-column:2;grid-row:2}figure.ancha.movil{justify-self:center;height:100%;width:auto;aspect-ratio:9/16}` : ''}
${pasos > 14 ? 'nav{display:none}' : ''}
${guion.kit ? `${letraMarca()}body{font-family:"DM Sans","Segoe UI",sans-serif}h1,.marca{font-weight:800}` : ''}
</style>${cabecera}${cuerpo}${escena.tipo === 'cierre' ? '' : barra}${pie}`;
}

function srt(escenas) {
  const hora = s => { const ms = Math.round(s * 1000); const p = (v, n = 2) => String(v).padStart(n, '0');
    return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
  let t = 0;
  return escenas.map((e, i) => {
    const linea = [e.titulo, e.texto && e.tipo !== 'cita' ? e.texto : e.tipo === 'cita' ? `«${e.texto}» — ${e.fuente}` : ''].filter(Boolean).join('\n');
    const bloque = `${i + 1}\n${hora(t)} --> ${hora(t + e.segundos)}\n${linea}\n`;
    t += e.segundos;
    return bloque;
  }).join('\n');
}

function ffmpeg(args) {
  const run = spawnSync(process.env.FFMPEG || 'ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { encoding: 'utf8' });
  if (run.status !== 0) fallo('ffmpeg falló: ' + (run.stderr || run.error?.message || 'sin detalle'));
}

async function main() {
  const args = process.argv.slice(2);
  const archivo = args.find(a => !a.startsWith('--')) || fallo('Indica el guion: node marketing/plantillas-video/generar.cjs <guion.json>');
  const guion = leer(archivo);
  guion.soloImagenes = args.includes('--solo-imagenes') || formatos[guion.formato]?.soloImagenes === true;
  const { marca, total } = validar(guion, path.dirname(path.resolve(archivo)));
  const salidaArg = args.indexOf('--salida');
  const salida = salidaArg > 0 ? path.resolve(args[salidaArg + 1]) : path.join(root, 'marketing', 'renders', guion.app, guion.campana, `${guion.id}-${guion.relacion.replace(':', 'x')}`);
  fs.mkdirSync(salida, { recursive: true });
  const [ancho, alto] = tamanos[guion.relacion];

  // Una pregunta se divide en dos fotogramas: primero las opciones y luego la solución.
  const fotogramas = [];
  guion.escenas.forEach((escena, n) => {
    if (escena.tipo === 'pregunta') {
      fotogramas.push({ ...escena, n, segundos: +(escena.segundos * 0.6).toFixed(2) });
      fotogramas.push({ ...escena, n, revelar: true, segundos: +(escena.segundos * 0.4).toFixed(2) });
    } else fotogramas.push({ ...escena, n });
  });

  const { chromium } = require(path.join(root, 'tests', 'browser-runtime.cjs'));
  const browser = await chromium.launch({ channel: process.env.EDUCAME_BROWSER_CHANNEL || 'msedge' });
  const pngs = [];
  try {
    const page = await browser.newPage({ viewport: { width: ancho, height: alto } });
    for (const [i, escena] of fotogramas.entries()) {
      await page.setContent(tarjeta(escena, escena.n, guion, marca, ancho, alto), { waitUntil: 'load' });
      // Encaja cada captura cuando ya está decodificada: las de móvil se ven como teléfono y se desplazan a la zona elegida.
      await page.evaluate(async () => {
        for (const img of document.querySelectorAll('img.shot')) {
          await img.decode();
          if (img.naturalHeight > img.naturalWidth * 1.2) img.parentElement.classList.add('movil');
          img.style.marginTop = (-Number(img.dataset.offset) * img.clientWidth / img.naturalWidth) + 'px';
        }
      });
      await page.evaluate(() => document.fonts.ready);
      const largo = await page.evaluate(() => [...document.querySelectorAll('.fit')].some(el => el.scrollHeight > el.clientHeight + 2));
      if (largo) fallo(`Texto demasiado largo en la escena ${i + 1} («${escena.titulo || escena.texto}»). Acórtalo.`);
      const png = path.join(salida, `escena-${String(i + 1).padStart(2, '0')}.png`);
      await page.screenshot({ path: png });
      pngs.push(png);
    }
  } finally { await browser.close(); }

  const enlace = conUtm(guion.destino || marca.destino, guion);
  const resumen = { id: guion.id, app: guion.app, formato: guion.formato, relacion: guion.relacion, red: guion.red || null,
    campana: guion.campana, enlace, texto: guion.texto_publicacion || '', demuestra: guion.demuestra || '',
    hechoConIA: Boolean(guion.hechoConIA), estado: 'borrador', segundos: guion.soloImagenes ? null : total, imagenes: pngs.map(p => path.basename(p)) };

  if (!guion.soloImagenes) {
    const segmentos = [];
    for (const [i, png] of pngs.entries()) {
      const dur = fotogramas[i].segundos;
      const seg = path.join(salida, `tramo-${String(i + 1).padStart(2, '0')}.mp4`);
      ffmpeg(['-loop', '1', '-framerate', '30', '-t', String(dur), '-i', png, '-f', 'lavfi', '-t', String(dur), '-i', 'anullsrc=r=44100:cl=stereo',
        '-vf', 'fade=t=in:st=0:d=0.25,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-c:a', 'aac', '-shortest', seg]);
      segmentos.push(seg);
    }
    const lista = path.join(salida, 'tramos.txt');
    fs.writeFileSync(lista, segmentos.map(s => `file '${s.replace(/\\/g, '/')}'`).join('\n'));
    const video = path.join(salida, `${guion.id}.mp4`);
    if (guion.musica) {
      const mudo = path.join(salida, 'sin-musica.mp4');
      ffmpeg(['-f', 'concat', '-safe', '0', '-i', lista, '-c', 'copy', mudo]);
      ffmpeg(['-i', mudo, '-i', path.resolve(path.dirname(archivo), guion.musica), '-filter_complex',
        `[1:a]volume=${guion.volumenMusica ?? 0.25},afade=t=out:st=${Math.max(total - 1.5, 0)}:d=1.5[a]`, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-t', String(total), video]);
      fs.rmSync(mudo);
    } else ffmpeg(['-f', 'concat', '-safe', '0', '-i', lista, '-c', 'copy', '-movflags', '+faststart', video]);
    segmentos.forEach(s => fs.rmSync(s)); fs.rmSync(lista);
    fs.writeFileSync(path.join(salida, `${guion.id}.srt`), srt(guion.escenas));
    resumen.video = path.basename(video);
  }
  fs.writeFileSync(path.join(salida, 'pieza.json'), JSON.stringify(resumen, null, 2));
  console.log(`Listo: ${salida}\nEnlace medible: ${enlace}\nEstado: borrador (publicar requiere el sí del propietario).`);
}

module.exports = { cumplePapeles, conUtm, validar, srt, formatos, marcas, tarjeta, tamanos, letraMarca, esc };
if (require.main === module) main().catch(error => { console.error(error.message); process.exit(1); });
