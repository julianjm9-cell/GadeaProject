const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { cumplePapeles, conUtm, validar, srt, formatos, marcas } = require('../marketing/plantillas-video/generar.cjs');

const root = path.resolve(__dirname, '..');
const ejemplos = path.join(root, 'marketing', 'plantillas-video', 'ejemplos');
const leer = name => JSON.parse(fs.readFileSync(path.join(ejemplos, name), 'utf8'));

test('el orden de escenas respeta +, ? y *', () => {
  assert.ok(cumplePapeles(['gancho', 'problema', 'demo+', 'prueba', 'cta'], ['gancho', 'problema', 'demo', 'demo', 'prueba', 'cta']));
  assert.ok(!cumplePapeles(['gancho', 'problema', 'demo+', 'prueba', 'cta'], ['gancho', 'problema', 'prueba', 'cta']));
  assert.ok(cumplePapeles(['gancho?', 'paso+', 'cta'], ['paso', 'cta']));
  assert.ok(cumplePapeles(['cita', 'demo*', 'cta'], ['cita', 'cta']));
  assert.ok(!cumplePapeles(['gancho', 'cta'], ['cta', 'gancho']));
});

test('los ejemplos comprobados pasan la validación y su enlace lleva las UTM de la campaña', () => {
  for (const name of fs.readdirSync(ejemplos).filter(n => n.endsWith('.json') && !n.startsWith('_'))) {
    const guion = leer(name);
    const { total } = validar(guion, ejemplos);
    assert.ok(total > 0, name);
    const url = new URL(conUtm(guion.destino, guion));
    assert.equal(url.searchParams.get('utm_campaign'), guion.campana, name);
    assert.equal(url.searchParams.get('utm_source'), guion.red, name);
    assert.match(url.searchParams.get('utm_content'), new RegExp(`^${guion.formato}-\\d+x\\d+-${guion.id}$`), name);
  }
});

test('no se inventan testimonios ni se promocionan apps privadas, pausadas o GADEOS', () => {
  assert.throws(() => validar(leer('_plantilla-testimonio.json'), ejemplos), /permiso/);
  const base = leer('eso-reto.json');
  assert.throws(() => validar({ ...base, app: 'gadeos' }, ejemplos), /GADEOS es privada/);
  assert.throws(() => validar({ ...base, app: 'universidad', campana: 'universidad-2027-01' }, ejemplos), /pausada/);
  assert.throws(() => validar({ ...base, app: 'hazlotu', campana: 'hazlotu-2027-01' }, ejemplos), /privada/);
  assert.throws(() => validar({ ...base, campana: 'enero' }, ejemplos), /<app>-<aaaa-mm>/);
  assert.throws(() => validar({ ...base, relacion: '16:9' }, ejemplos), /admite/);
});

test('cada marca apunta a un logotipo existente y cada formato declara su duración', () => {
  for (const [id, marca] of Object.entries(marcas).filter(([k]) => !k.startsWith('_'))) {
    if (marca.logo) assert.ok(fs.existsSync(path.join(root, marca.logo)), id);
    assert.match(marca.fondo, /^#[0-9a-f]{6}$/i, id);
  }
  for (const [id, formato] of Object.entries(formatos).filter(([k]) => !k.startsWith('_'))) {
    assert.equal(formato.segundos.length, 2, id);
    assert.ok(formato.papeles.length > 0, id);
  }
});

test('los subtítulos encadenan las escenas sin huecos', () => {
  const texto = srt([{ titulo: 'Uno', texto: 'a', segundos: 2.5 }, { tipo: 'cita', texto: 'Hola', fuente: 'Ana', segundos: 3 }]);
  assert.match(texto, /00:00:00,000 --> 00:00:02,500\nUno\na/);
  assert.match(texto, /00:00:02,500 --> 00:00:05,500\n«Hola» — Ana/);
});

test('los guiones de campaña pasan la validación, citan capturas y audio existentes y no prometen sesiones gratis', () => {
  const piezas = path.join(root, 'marketing', 'piezas');
  const guiones = fs.readdirSync(piezas, { withFileTypes: true }).filter(d => d.isDirectory())
    .flatMap(app => { const dir = path.join(piezas, app.name, 'guiones'); return fs.existsSync(dir) ? fs.readdirSync(dir).map(c => path.join(dir, c)) : []; })
    .flatMap(dir => fs.readdirSync(dir).filter(n => n.endsWith('.json')).map(n => path.join(dir, n)));
  assert.ok(guiones.length >= 18);
  for (const archivo of guiones) {
    const guion = JSON.parse(fs.readFileSync(archivo, 'utf8'));
    assert.ok(validar(guion, path.dirname(archivo)).total > 0, archivo);
    assert.equal(path.basename(path.dirname(archivo)), guion.campana, archivo);
    if (guion.musica) assert.ok(fs.existsSync(path.resolve(path.dirname(archivo), guion.musica)), archivo);
    for (const escena of guion.escenas.filter(e => Array.isArray(e.recorte))) assert.equal(escena.recorte.length, 4, archivo);
    // Las sesiones con código de Profesor son Premium: si se mencionan, se dice.
    const texto = JSON.stringify(guion);
    if (guion.app === 'profesor' && /código/i.test(texto) && /sin cuenta/i.test(texto)) assert.match(texto, /Premium/, archivo);
  }
});

test('las recetas de capturas apuntan a páginas y recursos que existen', () => {
  const { archivoDe, perfilEscritorio } = require('../marketing/plantillas-video/capturar.cjs');
  for (const ruta of ['/eso-adultos', '/cambridge', '/app', '/assets/landing/eso-study-desk.png', '/assets/desk/desk-light.png', '/app-session.js'])
    assert.ok(archivoDe(ruta) && fs.existsSync(archivoDe(ruta)), ruta);
  const perfil = perfilEscritorio();
  assert.ok(perfil.owned_items.every(id => perfil.catalog.find(i => i.id === id).owned));
  const recetas = path.join(root, 'marketing', 'plantillas-video', 'capturas');
  for (const nombre of fs.readdirSync(recetas)) {
    const receta = JSON.parse(fs.readFileSync(path.join(recetas, nombre), 'utf8'));
    assert.ok(archivoDe(receta.ruta), nombre);
    assert.ok(receta.tomas.length > 0 && receta.tomas.every(t => /^(movil|escritorio)-\d\d-[a-z0-9-]+$/.test(t.nombre)), nombre);
  }
});

test('el paquete de programación separa redes y fija la hora de Madrid', () => {
  const { redesDe, fechaMadrid } = require('../marketing/plantillas-video/paquete.cjs');
  assert.deepEqual(redesDe('Instagram Reels y YouTube Shorts').map(r => r.red + ':' + r.superficie), ['instagram:reel', 'youtube:short']);
  assert.deepEqual(redesDe('Facebook e Instagram').map(r => r.red), ['facebook', 'instagram']);
  assert.equal(redesDe('YouTube y LinkedIn (a mano)')[1].aMano, true);
  assert.throws(() => redesDe('Pinterest'), /Red desconocida/);
  assert.equal(fechaMadrid('lun 11-01-2027 20:30').iso, '2027-01-11T20:30:00+01:00');
  assert.equal(fechaMadrid('dom 31-01-2027 23:59', 2).iso, '2027-02-01T00:01:00+01:00');
  assert.equal(fechaMadrid('jue 15-07-2027 21:00').instante.toISOString(), '2027-07-15T19:00:00.000Z');
});

test('los paquetes de programación guardados llevan el utm_source de su red', () => {
  const carpeta = path.join(root, 'marketing', 'piezas', 'programacion');
  for (const nombre of fs.readdirSync(carpeta).filter(n => n.endsWith('.json'))) {
    const paquete = JSON.parse(fs.readFileSync(path.join(carpeta, nombre), 'utf8'));
    assert.ok(paquete.envios.length > 0, nombre);
    assert.equal(new Set(paquete.envios.map(e=>e.id)).size, paquete.envios.length, nombre);
    for (const envio of paquete.envios) {
      if (envio.formatoPanel === 'story') assert.equal(envio.archivos.length, 1, envio.id);
      if (envio.formatoPanel === 'carousel') assert.ok(envio.archivos.length >= 2 && envio.archivos.length <= 10, envio.id);
      assert.equal(new URL(envio.enlace).searchParams.get('utm_source'), envio.red, envio.id);
      assert.match(envio.fecha, /^\d{4}-\d\d-\d\dT\d\d:\d\d:00[+-]\d\d:\d\d$/, envio.id);
      if (envio.red === 'youtube') assert.ok(envio.titulo && envio.titulo.length <= 100, envio.id);
    }
  }
});

test('la carpeta de marca está completa y solo llama aprobado a lo que sale en un guion de campaña', () => {
  const { logos, textosDe, slug } = require('../marketing/marca/marca.cjs');
  const marca = path.join(root, 'marketing', 'marca'), existe = (...p) => assert.ok(fs.existsSync(path.join(marca, ...p)), p.join('/'));
  assert.equal(logos.gadeos, undefined);
  assert.ok(!fs.existsSync(path.join(marca, 'gadeos')));
  for (const peso of [400, 700, 800]) existe('letras', `dm-sans-latin-${peso}.woff2`);
  for (const [app, fuente] of Object.entries(logos)) {
    assert.ok(marcas[app], app);
    for (const tipo of ['simbolo', 'completo']) if (fuente[tipo]) existe(app, 'logos', `${tipo}.png`);
    const textos = textosDe(app);
    assert.equal(Boolean(textos), !marcas[app].pausada && !marcas[app].privada, app);
    if (!textos) continue;
    for (const relacion of ['9x16', '4x5', '1x1', '16x9']) existe(app, 'cierres', `cierre-${relacion}.png`);
    const guiones = path.join(root, 'marketing', 'piezas', app, 'guiones');
    const escenas = fs.readdirSync(guiones, { recursive: true }).filter(n => n.endsWith('.json'))
      .map(n => JSON.parse(fs.readFileSync(path.join(guiones, n), 'utf8'))).flatMap(g => g.escenas);
    for (const [papel, frases] of [['gancho', textos.ganchos], ['cta', textos.cierres]]) {
      assert.equal(new Set(frases.map(f => f.id)).size, frases.length, app);
      for (const f of frases) {
        assert.match(f.estado, /^(aprobado|propuesto)$/, f.id);
        if (f.estado !== 'aprobado') continue;
        assert.ok(escenas.some(e => e.papel === papel && e.titulo === f.titulo && (e.texto || '') === f.texto), `${app}: ${f.titulo}`);
        if (papel === 'gancho') existe(app, 'titulos', `${slug(f.titulo)}.png`);
      }
    }
  }
});

test('el borrador de marca trae lo repetido y no se genera hasta completarlo', () => {
  const { crearGuion } = require('../marketing/marca/marca.cjs');
  for (const [id, formato] of Object.entries(formatos).filter(([k]) => !k.startsWith('_'))) {
    const guion = crearGuion('eso', id, formato.relaciones[0], 'prueba', 'eso-2027-03');
    assert.ok(cumplePapeles(formato.papeles, guion.escenas.map(e => e.papel)), id);
    assert.throws(() => validar(guion, root), /RELLENAR/, id);
  }
  const reto = crearGuion('profesor', 'reto', '1:1', 'prueba', 'profesor-2027-03', { gancho: 'reto-to-be', cierre: 'crea-retos-asi' });
  assert.equal(reto.escenas[0].titulo, '¿Lo detectaría tu alumno?');
  assert.equal(reto.escenas.at(-1).titulo, 'Crea retos así');
  assert.throws(() => crearGuion('profesor', 'reto', '1:1', 'x', 'profesor-2027-03', { gancho: 'no-existe' }), /No existe el gancho/);
  assert.throws(() => crearGuion('universidad', 'reto', '1:1', 'x', 'universidad-2027-03'), /no tiene banco de textos/);
  assert.throws(() => crearGuion('gadeos', 'reto', '1:1', 'x', 'gadeos-2027-03'), /no tiene banco de textos/);
});
