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
