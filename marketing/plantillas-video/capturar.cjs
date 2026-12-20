#!/usr/bin/env node
// Saca capturas reales de una app de Educame con datos ficticios, sin servidor ni cuentas.
// Uso: node marketing/plantillas-video/capturar.cjs <receta.json> [--solo <toma>] [--explorar]
// La receta (marketing/plantillas-video/capturas/<app>.json) indica la ruta, el tamaño y las tomas.
// Cada toma abre la app desde cero, ejecuta sus pasos y guarda un PNG de página completa en
// marketing/piezas/<app>/capturas/<toma>.png. Las peticiones a la API se responden con datos de ensayo.
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..');
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.wav': 'audio/wav', '.woff2': 'font/woff2' };

// Páginas y carpetas tal como las sirve el backend (backend/Dockerfile y app_routes.py).
const paginas = {
  '/profesor-particular': 'apps/profesor/index.html', '/eso-adultos': 'apps/e25/index.html', '/cambridge': 'apps/cambridge/index.html',
  '/app': 'apps/diplomator/index.html', '/cambridge-info': 'marketing/app_landings_demo/cambridge.html',
  '/profesor': 'marketing/app_landings_demo/profesor.html', '/e25': 'marketing/app_landings_demo/eso.html',
};
const carpetas = [
  ['/assets/cambridge-studio/', 'apps/cambridge/assets/studio'], ['/assets/cambridge-games/', 'apps/cambridge/assets/games'],
  ['/assets/listening/', 'apps/cambridge/assets/listening'], ['/assets/brand/', 'backend/app/static/assets/brand'],
  ['/assets/study-appearance/', 'backend/app/static/assets/study-appearance'], ['/assets/lighthouse/', 'backend/app/static/assets/lighthouse'],
  ['/assets/landing/', 'marketing/app_landings_demo/assets/landing'], ['/assets/desk/', 'apps/e25/assets/desk'],
  ['/assets/subjects/', 'apps/e25/assets/subjects'],
];

function archivoDe(p) {
  if (paginas[p]) return path.join(root, paginas[p]);
  const limpio = p.replace(/^\/(eso-adultos|cambridge|profesor-particular|app)\//, '/');
  for (const [prefijo, dir] of carpetas) if (limpio.startsWith(prefijo)) return path.join(root, dir, limpio.slice(prefijo.length));
  const nombre = decodeURIComponent(limpio.replace(/^\/+/, ''));
  for (const dir of ['apps/e25', 'apps/diplomator', 'apps/profesor', 'apps/profesor/assets', 'apps/cambridge', 'marketing/app_landings_demo'])
    for (const f of [path.join(root, dir, nombre), path.join(root, dir, path.basename(nombre))])
      if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  return null;
}

// Perfil de escritorio ficticio de ESO, como en tests/check-eso-desk-final.cjs.
const catalogoEscritorio = [
  ['desk_basic', 'Mesa clara', 'desk', 0, 1, 'desk-light', true], ['chair_basic', 'Silla azul', 'chair', 0, 1, 'chair-blue', true],
  ['lamp_basic', 'Lámpara de estudio', 'lamp', 0, 1, 'lamp-blue', true], ['plant_basic', 'Planta pequeña', 'plant', 0, 1, 'plant-small', true],
  ['rug_blue', 'Alfombra azul', 'rug', 0, 1, 'rug-blue', true], ['books_study', 'Libros de estudio', 'books', 0, 1, 'books-study', true],
  ['lamp_warm', 'Lámpara cálida', 'lamp', 90, 2, 'lamp-warm', false], ['rug_sand', 'Alfombra cálida', 'rug', 130, 3, 'rug-sand', false],
  ['books_reference', 'Biblioteca de consulta', 'books', 160, 4, 'books-reference', false],
].map(([id, name, category, price, minimum_level, visual, owned]) => ({ id, name, category, price, minimum_level, visual, owned, equipped: owned, unlocked: minimum_level <= 3 }));
function perfilEscritorio(nivel) {
  const catalog = structuredClone(catalogoEscritorio);
  return { xp: 620, coins: 320, level: { level: nivel || 3, name: 'Cojo ritmo', min_xp: 500, next_min_xp: 900 }, achievements: [],
    owned_items: catalog.filter(i => i.owned).map(i => i.id), catalog,
    equipped_items: Object.fromEntries(catalog.filter(i => i.equipped).map(i => [i.category, i.id])) };
}

async function prepararPagina(page, receta) {
  let estado = structuredClone(receta.estado || {}), version = 1;
  const usuario = { id: 'cuenta-ensayo', name: receta.nombre || 'Cuenta de prueba', email: 'ensayo@example.com', status: 'active',
    total_credits: 100, available_credits: 100, license_key: receta.licencia || 'ENSAYO-TRIAL' };
  await page.route('**/*', async route => {
    const peticion = route.request(), url = new URL(peticion.url()), p = url.pathname;
    if (url.hostname !== 'educame.test') return route.abort();
    const json = data => route.fulfill({ json: data });
    if (p === '/api/state') {
      if (peticion.method() === 'POST') { estado = peticion.postDataJSON(); version++; }
      return route.fulfill({ headers: { ETag: `"ensayo-${version}"` }, json: peticion.method() === 'POST' ? { ok: true } : estado });
    }
    if (p === '/api/status' || p === '/api/me') return json({ ok: true, user: usuario });
    if (p === '/api/gamification') return json({ profile: perfilEscritorio(receta.nivelEscritorio), config: { achievements: [] } });
    if (p === '/api/study-appearance') return json({ look: receta.aspecto || 'route' });
    if (p === '/auth/google/status') return json({ enabled: true });
    if (p === '/api/public/app-availability') return json({ apps: {} });
    if (p.startsWith('/api/app-notifications/')) return json({ messages: [], next: null, unread: 0 });
    if (receta.api && receta.api[p]) return json(receta.api[p]);
    if (p.startsWith('/api/')) return json({ ok: true });
    const f = archivoDe(p);
    if (f && fs.existsSync(f) && fs.statSync(f).isFile()) return route.fulfill({ body: fs.readFileSync(f), contentType: tipos[path.extname(f)] || 'application/octet-stream' });
    return route.fulfill({ status: 404, body: '' });
  });
}

async function ejecutarPaso(page, paso) {
  if (paso.js) await page.evaluate(paso.js);
  if (paso.clic) await page.locator(paso.clic).first().click({ timeout: 8000 });
  if (paso.texto) await page.getByText(paso.texto, { exact: Boolean(paso.exacto) }).first().click({ timeout: 8000 });
  if (paso.escribir) await page.locator(paso.escribir[0]).first().fill(paso.escribir[1]);
  if (paso.esperarA) await page.locator(paso.esperarA).first().waitFor({ timeout: 10000 });
  if (paso.esperar) await page.waitForTimeout(paso.esperar);
}

async function main() {
  const args = process.argv.slice(2);
  const archivo = args.find(a => !a.startsWith('--'));
  if (!archivo) throw Error('Indica la receta: node marketing/plantillas-video/capturar.cjs marketing/plantillas-video/capturas/<app>.json');
  const receta = JSON.parse(fs.readFileSync(archivo, 'utf8'));
  const solo = args.includes('--solo') ? args[args.indexOf('--solo') + 1] : null;
  const salida = path.join(root, 'marketing', 'piezas', receta.app, 'capturas');
  fs.mkdirSync(salida, { recursive: true });
  const { chromium } = require(path.join(root, 'tests', 'browser-runtime.cjs'));
  const browser = await chromium.launch({ headless: true, channel: process.env.EDUCAME_BROWSER_CHANNEL || 'msedge' });
  try {
    for (const toma of receta.tomas.filter(t => !solo || t.nombre === solo)) {
      const [ancho, alto] = toma.tamano || receta.tamano || [390, 844];
      const page = await browser.newPage({ viewport: { width: ancho, height: alto }, deviceScaleFactor: 2, hasTouch: ancho < 768 });
      const errores = [];
      page.on('pageerror', e => errores.push(e.message));
      page.on('dialog', d => d.accept());
      await prepararPagina(page, { ...receta, ...(toma.receta || {}) });
      await page.goto('http://educame.test' + (toma.ruta || receta.ruta));
      await page.waitForTimeout(receta.espera ?? 1500);
      for (const paso of toma.pasos || []) {
        try { await ejecutarPaso(page, paso); }
        catch (error) {
          const aviso = `Toma «${toma.nombre}», paso ${JSON.stringify(paso)}: ${error.message.split('\n')[0]}`;
          if (!args.includes('--explorar')) throw Error(aviso);
          console.log('FALLO ' + aviso);
        }
      }
      // Deja pasar avisos como «Progreso guardado» y oculta lo que no debe salir en la pieza.
      await page.waitForTimeout(toma.esperaFinal ?? 3500);
      const ocultar = [receta.ocultar, toma.ocultar].filter(Boolean);
      const css = ocultar.map(s => `${s}{visibility:hidden!important}`).concat(['*:focus,*:focus-visible{outline:none!important}']);
      await page.addStyleTag({ content: css.join('\n') });
      await page.evaluate(() => document.activeElement?.blur?.());
      if (args.includes('--explorar')) {
        const controles = await page.$$eval('button,a,[onclick],select,textarea,input', els => els.filter(e => e.offsetParent)
          .map(e => `${e.tagName}${e.id ? '#' + e.id : ''} ${(e.getAttribute('onclick') || '').slice(0, 50)} | ${(e.innerText || e.value || e.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 60)}`));
        console.log(`-- ${toma.nombre}\n` + [...new Set(controles)].slice(0, 60).join('\n'));
      }
      const destino = path.join(salida, toma.nombre + '.png');
      await page.screenshot({ path: destino, fullPage: toma.completa !== false });
      console.log(`${path.relative(root, destino).replace(/\\/g, '/')}${errores.length ? ' · errores de la página: ' + errores.join(' | ') : ''}`);
      await page.close();
    }
  } finally { await browser.close(); }
}

module.exports = { archivoDe, perfilEscritorio };
if (require.main === module) main().catch(error => { console.error(error.message); process.exit(1); });
