#!/usr/bin/env node
// Carpeta de marca de Educame: logos, títulos, cierres y frases que se reutilizan en cada pieza.
//   node marketing/marca/marca.cjs kit [app]                      regenera logos, títulos, cierres y muestra.png
//   node marketing/marca/marca.cjs titulo <app> "<texto>" <png>   crea un título suelto con la letra de la marca
//   node marketing/marca/marca.cjs guion <app> <formato> <relación> <id> <campaña> [--gancho <id>] [--cierre <id>]
// No publica nada. GADEOS es privada y no tiene carpeta.
const fs = require('node:fs');
const path = require('node:path');
const { tarjeta, tamanos, formatos, marcas, letraMarca, esc } = require('../plantillas-video/generar.cjs');

const root = path.resolve(__dirname, '..', '..');
const origen = path.join(root, 'marketing', 'app_landings_demo', 'assets', 'brand');
// «blanco»: la silueta se entiende en un solo color. «alto»: descarta restos por debajo del dibujo.
const logos = {
  profesor: { simbolo: 'profesor-simple-v2.png', completo: 'profesor-full-v2.png', blanco: true },
  eso: { simbolo: 'eso-simple-v2.png', completo: 'eso-full-v2.png', blanco: true },
  ingles: { simbolo: 'ingles-simple.png', completo: 'ingles-full.png', alto: 265 },
  diplomator: { simbolo: 'diplomator-simple-v2.png', completo: 'diplomator-full-v2.png', blanco: true },
  universidad: { simbolo: 'u25-simple.png', completo: 'u25-full.png' },
  facturas: { simbolo: 'facturas.svg' },
  hazlotu: { completo: 'hazlotu-logo.png' },
};
const leer = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const textosDe = app => { const f = path.join(__dirname, app, 'textos.json'); return fs.existsSync(f) ? leer(f) : null; };
const fallo = mensaje => { throw new Error(mensaje); };
const dato = file => `data:image/${path.extname(file) === '.svg' ? 'svg+xml' : 'png'};base64,${fs.readFileSync(file).toString('base64')}`;
const slug = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);

async function conPagina(tarea) {
  const { chromium } = require(path.join(root, 'tests', 'browser-runtime.cjs'));
  const browser = await chromium.launch({ channel: process.env.EDUCAME_BROWSER_CHANNEL || 'msedge' });
  try { return await tarea(await browser.newPage()); } finally { await browser.close(); }
}

// Recorta el margen transparente y limita el lado mayor a 1024 px, sin ampliar nunca un logo pequeño.
async function recortar(page, archivo, { alto, blanco } = {}) {
  const url = await page.evaluate(async ({ src, alto, blanco, vector }) => {
    const img = new Image(); img.src = src; await img.decode();
    const w = vector ? 1024 : img.naturalWidth, h = vector ? Math.round(1024 * img.naturalHeight / img.naturalWidth) : Math.min(alto || Infinity, img.naturalHeight);
    const lienzo = (x, y) => Object.assign(document.createElement('canvas'), { width: x, height: y });
    const a = lienzo(w, h), ca = a.getContext('2d');
    if (vector) ca.drawImage(img, 0, 0, w, h); else ca.drawImage(img, 0, 0);
    const d = ca.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1, k = Math.min(1, 1024 / Math.max(cw, ch));
    const b = lienzo(Math.round(cw * k), Math.round(ch * k)), cb = b.getContext('2d');
    cb.imageSmoothingQuality = 'high'; cb.drawImage(a, x0, y0, cw, ch, 0, 0, b.width, b.height);
    if (blanco) { cb.globalCompositeOperation = 'source-in'; cb.fillStyle = '#fff'; cb.fillRect(0, 0, b.width, b.height); }
    return b.toDataURL('image/png');
  }, { src: dato(archivo), alto, blanco, vector: archivo.endsWith('.svg') });
  return Buffer.from(url.split(',')[1], 'base64');
}

async function captura(page, html, ancho, alto, salida, transparente = false) {
  await page.setViewportSize({ width: ancho, height: alto });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const caja = transparente ? page.locator('#titulo') : page;
  await caja.screenshot({ path: salida, omitBackground: transparente });
}

// Título con fondo transparente para ponerlo encima de una grabación o de una imagen.
function htmlTitulo(app, texto) {
  const marca = marcas[app];
  return `<!doctype html><meta charset="utf-8"><style>${letraMarca()}*{margin:0;box-sizing:border-box}body{background:transparent;font-family:"DM Sans",sans-serif}
#titulo{display:inline-block;max-width:960px;padding:12px;text-wrap:balance}
span{background:${marca.fondo};color:#fff;font-weight:800;font-size:76px;line-height:1.42;letter-spacing:-1.5px;padding:8px 26px;border-radius:18px;-webkit-box-decoration-break:clone;box-decoration-break:clone}
i{display:block;width:120px;height:12px;border-radius:9px;background:${marca.acento};margin:22px 0 0 4px}</style><div id="titulo"><span>${esc(texto)}</span><i></i></div>`;
}

async function kit(solo) {
  if (solo && !logos[solo]) fallo(`No hay marca para «${solo}». Usa una de ${Object.keys(logos).join(', ')}.`);
  await conPagina(async page => {
    for (const [app, fuente] of Object.entries(logos)) {
      if (solo && app !== solo) continue;
      const base = path.join(__dirname, app), carpeta = n => { const c = path.join(base, n); fs.mkdirSync(c, { recursive: true }); return c; };
      for (const tipo of ['simbolo', 'completo']) {
        if (fuente[tipo]) fs.writeFileSync(path.join(carpeta('logos'), `${tipo}.png`), await recortar(page, path.join(origen, fuente[tipo]), tipo === 'simbolo' ? { alto: fuente.alto } : {}));
      }
      if (fuente.blanco) fs.writeFileSync(path.join(base, 'logos', 'simbolo-blanco.png'), await recortar(page, path.join(origen, fuente.simbolo), { blanco: true }));
      const textos = textosDe(app);
      if (!textos) continue;
      // Solo lo aprobado se convierte en imagen; una propuesta se genera cuando se aprueba.
      for (const gancho of textos.ganchos.filter(g => g.estado === 'aprobado')) {
        await captura(page, htmlTitulo(app, gancho.titulo), 1080, 900, path.join(carpeta('titulos'), `${slug(gancho.titulo)}.png`), true);
      }
      const cierre = textos.cierres[0];
      for (const [relacion, [ancho, alto]] of Object.entries(tamanos)) {
        const guion = { kit: true, app, relacion, escenas: [{ papel: 'cta', tipo: 'cierre', titulo: cierre.titulo, texto: cierre.texto }] };
        await captura(page, tarjeta(guion.escenas[0], 0, guion, marcas[app], ancho, alto), ancho, alto, path.join(carpeta('cierres'), `cierre-${relacion.replace(':', 'x')}.png`));
      }
    }
    await muestra(page);
  });
}

async function muestra(page) {
  const ver = (app, f) => { const p = path.join(__dirname, app, f); return fs.existsSync(p) ? dato(p) : null; };
  const filas = Object.keys(logos).map(app => {
    const m = marcas[app], titulos = path.join(__dirname, app, 'titulos'), t = fs.existsSync(titulos) ? fs.readdirSync(titulos).sort()[0] : null;
    const caja = (src, fondo) => `<div style="background:${fondo}">${src ? `<img src="${src}">` : '<em>—</em>'}</div>`;
    return `<section><h2>${esc(m.nombre)}${m.pausada ? '<small>en pausa</small>' : m.privada ? '<small>privada</small>' : ''}</h2>
<p>${['fondo', 'principal', 'acento'].map(c => `<b style="background:${m[c]}"></b>${m[c]}`).join(' ')}</p>
${caja(ver(app, 'logos/simbolo.png'), '#fff')}${caja(ver(app, 'logos/completo.png'), '#fff')}${caja(ver(app, 'logos/simbolo-blanco.png'), m.fondo)}${caja(t && ver(app, `titulos/${t}`), '#b9c6d3')}${caja(ver(app, 'cierres/cierre-1x1.png'), '#fff')}</section>`;
  });
  const html = `<!doctype html><meta charset="utf-8"><style>${letraMarca()}*{box-sizing:border-box;margin:0}body{font:18px "DM Sans";background:#eef3f8;padding:30px;color:#10234a}
section,header{display:grid;grid-template-columns:200px 210px 250px 210px 380px 210px;gap:14px;align-items:center;margin-bottom:14px}section h2{grid-column:1;font-size:23px;align-self:end}section p{grid-column:1;grid-row:2;font-size:14px;align-self:start;line-height:1.7}
section div{grid-row:1/3;height:190px;border-radius:14px;display:grid;place-items:center;padding:12px;overflow:hidden}img{max-width:100%;max-height:166px;display:block}b{display:inline-block;width:14px;height:14px;border-radius:4px;margin-right:5px;vertical-align:-2px}small{display:block;font-size:14px;font-weight:400}em{color:#8795a5}header{font-weight:700}</style>
<header><span>App</span><span>Símbolo</span><span>Logo completo</span><span>Símbolo blanco</span><span>Título</span><span>Cierre</span></header>${filas.join('')}`;
  await page.setViewportSize({ width: 1590, height: 900 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(__dirname, 'muestra.png'), fullPage: true });
}

// Borrador de guion con lo repetido ya resuelto. Lo que falta queda como «RELLENAR» y el generador no lo acepta.
function crearGuion(app, formato, relacion, id, campana, opciones = {}) {
  const f = formatos[formato]?.papeles && formatos[formato] || fallo(`Formato desconocido: ${formato}.`);
  const textos = textosDe(app) || fallo(`«${app}» no tiene banco de textos: solo lo tienen las apps que se promocionan.`);
  if (!f.relaciones.includes(relacion)) fallo(`${f.nombre} admite ${f.relaciones.join(', ')}.`);
  const elegir = (lista, clave, nombre) => clave ? lista.find(x => x.id === clave) || fallo(`No existe el ${nombre} «${clave}». Hay: ${lista.map(x => x.id).join(', ')}.`) : lista[0];
  const gancho = opciones.gancho ? elegir(textos.ganchos, opciones.gancho, 'gancho') : { titulo: 'RELLENAR gancho', texto: 'RELLENAR apoyo' };
  const cierre = elegir(textos.cierres, opciones.cierre, 'cierre');
  const tipos = { gancho: 'texto', problema: 'texto', demo: 'captura', paso: 'captura', prueba: 'captura', comparacion: 'antes-despues', pregunta: 'pregunta', cita: 'cita', cta: 'cierre' };
  const escenas = f.papeles.filter(p => !p.endsWith('*')).map(p => p.replace(/[+?]$/, '')).map(papel => {
    const e = { papel, tipo: tipos[papel] };
    if (papel === 'gancho') return { ...e, titulo: gancho.titulo, texto: gancho.texto };
    if (papel === 'cta') return { ...e, titulo: cierre.titulo, texto: cierre.texto };
    if (papel === 'cita') return { ...e, texto: 'RELLENAR opinión literal', fuente: 'RELLENAR nombre', permiso: false };
    if (papel === 'pregunta') return { ...e, titulo: 'RELLENAR pregunta', opciones: ['RELLENAR', 'RELLENAR'], correcta: 0, explicacion: 'RELLENAR' };
    if (papel === 'comparacion') return { ...e, titulo: 'RELLENAR', antes: ['RELLENAR'], despues: ['RELLENAR'] };
    return e.tipo === 'captura' ? { ...e, etiqueta: '', titulo: 'RELLENAR', texto: 'RELLENAR', captura: `RELLENAR marketing/piezas/${app}/capturas/…` } : { ...e, titulo: 'RELLENAR', texto: 'RELLENAR' };
  });
  return { kit: true, app, campana, id, formato, relacion, red: 'RELLENAR', destino: marcas[app].destino, aviso: '', demuestra: 'RELLENAR', texto_publicacion: `RELLENAR ${textos.etiquetas.join(' ')}`, escenas };
}

async function main([orden, ...resto]) {
  if (orden === 'kit') { await kit(resto[0]); return console.log(`Listo: ${path.join(__dirname, 'muestra.png')}`); }
  if (orden === 'titulo') {
    const [app, texto, salida] = resto;
    if (!logos[app] || !texto || !salida?.endsWith('.png')) fallo('Uso: marca.cjs titulo <app> "<texto>" <archivo.png>');
    fs.mkdirSync(path.dirname(path.resolve(salida)), { recursive: true });
    await conPagina(page => captura(page, htmlTitulo(app, texto), 1080, 900, path.resolve(salida), true));
    return console.log(`Listo: ${path.resolve(salida)}`);
  }
  if (orden === 'guion') {
    const valor = n => { const i = resto.indexOf('--' + n); return i > 0 ? resto[i + 1] : undefined; };
    const [app, formato, relacion, id, campana] = resto;
    if (!/^[a-z0-9-]+$/.test(id || '') || !new RegExp(`^${app}-\\d{4}-\\d{2}$`).test(campana || '')) fallo('Uso: marca.cjs guion <app> <formato> <relación> <id> <app>-<aaaa-mm> [--gancho <id>] [--cierre <id>]');
    const guion = crearGuion(app, formato, relacion, id, campana, { gancho: valor('gancho'), cierre: valor('cierre') });
    const salida = path.join(root, 'marketing', 'piezas', app, 'guiones', campana, `${id}.json`);
    fs.mkdirSync(path.dirname(salida), { recursive: true });
    fs.writeFileSync(salida, JSON.stringify(guion, null, 2) + '\n', { flag: 'wx' });
    return console.log(`Borrador: ${salida}\nCompleta los campos «RELLENAR» y genera la pieza con marketing/plantillas-video/generar.cjs.`);
  }
  fallo('Órdenes: kit, titulo y guion. Más detalles en marketing/marca/README.md.');
}

module.exports = { crearGuion, logos, textosDe, slug };
if (require.main === module) main(process.argv.slice(2)).catch(error => { console.error(error.code === 'EEXIST' ? 'Ese guion ya existe: elige otro id.' : error.message); process.exit(1); });
