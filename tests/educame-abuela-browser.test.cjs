const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, mkdir, readFile, rm, writeFile } = require('node:fs/promises');
const { existsSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { once } = require('node:events');
const { chromium, webkit } = require('./browser-runtime.cjs');

// Carpeta ficticia con un vídeo transcrito y dos clips; el «runner» de Python se sustituye.
async function fixture(root) {
  const datos = join(root, 'EDITADOS', 'datos'), video = join(root, 'EDITADOS', 'VID_PRUEBA');
  await mkdir(datos, { recursive: true }); await mkdir(video, { recursive: true });
  const segments = ['¿Cómo te llamas?', 'Me llamo Juana.', 'Eso no se oye bien.', '¿Y los Reyes?', 'Una naranja y una onza de chocolate.', 'Qué tiempos.']
    .map((text, id) => ({ id, start: id * 3, end: id * 3 + 2, text, words: [] }));
  await writeFile(join(video, 'transcripcion.json'), JSON.stringify({ video: join(root, 'VID_PRUEBA.mp4'), duration: 20, segments }));
  await writeFile(join(video, 'edicion.txt'), segments.map(s => `[${String(s.id).padStart(3, '0')}] 00:0${s.start}.00 - 00:0${s.end}.00  ${s.text}`).join('\n') + '\n');
  const w = (name, value) => writeFile(join(datos, name), JSON.stringify(value));
  await w('videos.json', { A: 'VID_PRUEBA' });
  await w('temas.json', ['Datos personales', 'Los Reyes Magos']);
  await w('clips.json', [{ video: 'A', id: 0, titulo: 'Su nombre', ini: 0, fin: 2, quitar: [] }, { video: 'A', id: 3, titulo: 'La naranja', ini: 3, fin: 5, quitar: [] }]);
  await w('preguntas.json', [{ tema: 'Datos personales', video: 'A', id: 0, pregunta: '¿Cómo te llamas?', respuesta: 'Juana.', estado: 'Respondida', notas: '' },
    { tema: 'Los Reyes Magos', video: 'A', id: 3, pregunta: '¿Qué traían los Reyes?', respuesta: 'Una naranja.', estado: 'Respondida', notas: '' }]);
  await w('correcciones.json', {});
}
async function library(root) {
  const read = async name => JSON.parse(await readFile(join(root, 'EDITADOS', 'datos', name), 'utf8'));
  const [temas, clips, preguntas] = await Promise.all(['temas.json', 'clips.json', 'preguntas.json'].map(read));
  let n = 0;
  return { estados: ['Respondida', 'Respondida en parte', 'Sin respuesta', 'Transcripción dudosa'],
    temas: temas.map((nombre, i) => ({ numero: i + 1, nombre, clips: preguntas.filter(p => p.tema === nombre).map(p => {
      const c = clips.find(x => x.video === p.video && x.id === p.id);
      return { clave: `${p.video}:${p.id}`, numero: ++n, video: p.video, id: p.id, titulo: c.titulo, tema: p.tema, pregunta: p.pregunta, respuesta: p.respuesta,
        estado: p.estado, notas: p.notas, ini: c.ini, fin: c.fin, quitar: c.quitar, ruta: null, srt: null, duracion: null };
    }) })),
    videos: [{ clave: 'A', nombre: 'VID_PRUEBA', duracion: 20, temas, clips: 2, editado: null, srt: null, duracionEditado: null }],
    resumenes: [], nuevos: [{ nombre: 'NUEVO.mp4', ruta: 'NUEVO.mp4', tamano: 2e7 }] };
}

for (const [name, engine, viewport] of [['escritorio', chromium, { width: 1440, height: 950 }], ['móvil', webkit, { width: 390, height: 844 }]]) {
  test(`Vídeos de la abuela: biblioteca, subtítulos, cortes y regeneración en ${name}`, { timeout: 60000 }, async () => {
    const { createDashboard } = await import('../scripts/educame-dashboard.mjs');
    const { createAbuela } = await import('../scripts/educame-dashboard/abuela.mjs');
    const dir = await mkdtemp(join(tmpdir(), 'educame-abuela-'));
    const root = join(dir, 'VIDEOS ABUELA');
    await fixture(root);
    const calls = [];
    const run = async (args, onLine = () => {}) => {
      calls.push(args);
      if (args[0] === 'biblioteca') return { code: 0, out: JSON.stringify(await library(root)) };
      onLine('Trabajando…'); return { code: 0, out: '' };
    };
    let browser, server;
    try {
      server = await createDashboard({ directory: join(dir, 'panel'), apiKey: '', codex: { status: async () => ({ ready: false }) }, abuela: createAbuela({ root, run, previewDir: join(dir, 'previa') }) });
      server.listen(0, '127.0.0.1'); await once(server, 'listening');
      const base = `http://127.0.0.1:${server.address().port}`;
      assert.equal((await fetch(base + '/api/abuela/archivo?ruta=' + encodeURIComponent('../secreto.mp4'))).status, 403);
      assert.equal((await fetch(base + '/api/abuela/clip', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status, 403);
      browser = await engine.launch(name === 'escritorio' ? { channel: 'msedge' } : {});
      const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
      await page.goto(base + '/#abuela');
      await page.locator('.abuela-stat').filter({ hasText: 'clips' }).getByText('2', { exact: true }).waitFor();

      // Biblioteca por temática.
      await page.getByRole('button', { name: /Los Reyes Magos/ }).click();
      await page.locator('.abuela-clip').filter({ hasText: 'La naranja' }).click();
      await page.getByRole('heading', { name: 'La naranja' }).waitFor();

      // Editar texto, dejar una frase sin subtítulo y quitar otra del clip.
      await page.getByLabel('Subtítulo de la frase 4', { exact: true }).fill('Una naranja y una onza de chocolate, nada más.');
      await page.locator('.abuela-phrase[data-id="4"]').getByText('corregido', { exact: true }).waitFor();
      await page.locator('.abuela-phrase[data-id="2"]').getByRole('button', { name: 'Sin subtítulo' }).click();
      await page.getByLabel('Incluir en el clip: frase 4', { exact: true }).uncheck();
      // Línea de tiempo: una pieza por frase y la cortada se ve cortada.
      assert.equal(await page.locator('.abuela-block').count(), 6);
      await page.locator('.abuela-block[data-id="4"].cut').waitFor();
      // La pregunta la hace otra persona: se marca su voz para la versión «solo la abuela».
      await page.getByRole('button', { name: 'Voz de la frase 3: la abuela' }).click();
      await page.getByRole('button', { name: 'Voz de la frase 3: otra persona' }).waitFor();
      await page.locator('.abuela-block[data-id="3"].other').waitFor();
      await page.locator('#abuela-detail').getByLabel('Título', { exact: true }).fill('La naranja de Reyes');
      await page.getByRole('button', { name: 'Guardar y volver a generar el clip' }).click();
      await page.locator('#abuela-job').getByText('Terminado', { exact: true }).waitFor();
      const datos = join(root, 'EDITADOS', 'datos');
      const clips = JSON.parse(await readFile(join(datos, 'clips.json'), 'utf8'));
      assert.deepEqual(clips.find(c => c.id === 3), { video: 'A', id: 3, titulo: 'La naranja de Reyes', ini: 3, fin: 5, quitar: [4], otras: [3] });
      assert.deepEqual(JSON.parse(await readFile(join(datos, 'correcciones.json'), 'utf8')), { A: { 2: '', 4: 'Una naranja y una onza de chocolate, nada más.' } });
      assert.deepEqual(calls.find(c => c[0] === 'clip'), ['clip', 'A:3']);
      await page.getByRole('heading', { name: 'La naranja de Reyes' }).waitFor();
      await page.getByRole('button', { name: 'Generar solo la abuela' }).click();
      await page.locator('#abuela-detail .abuela-message').getByText('Guardado. Generando la versión solo la abuela…', { exact: true }).waitFor();
      await page.waitForFunction(() => document.querySelector('#abuela-job')?.dataset.state === 'hecho');
      assert.deepEqual(calls.find(c => c[0] === 'solo'), ['solo', 'A:3']);
      await page.getByRole('heading', { name: 'La naranja de Reyes' }).waitFor();
      await page.getByRole('button', { name: 'Preparar la vista previa' }).click();
      await page.waitForFunction(() => document.querySelector('#abuela-job')?.dataset.state === 'hecho');
      assert.deepEqual(calls.find(c => c[0] === 'previa'), ['previa', 'A']);

      // Vídeo original: cortar una frase del vídeo editado.
      await page.getByRole('button', { name: '← Volver a la biblioteca' }).click();
      await page.getByRole('tab', { name: 'Vídeos originales' }).click();
      await page.locator('.abuela-video').first().click();
      await page.getByLabel('Incluir en el vídeo editado: frase 5', { exact: true }).uncheck();
      await page.getByRole('button', { name: 'Guardar cambios' }).click();
      await page.locator('#abuela-detail .abuela-message').getByText('Guardado. Actualizando el Excel…', { exact: true }).waitFor();
      await page.waitForFunction(() => document.querySelector('#abuela-job')?.dataset.state === 'hecho');
      const edition = await readFile(join(root, 'EDITADOS', 'VID_PRUEBA', 'edicion.txt'), 'utf8');
      assert.doesNotMatch(edition, /^\[005\]/m);
      assert.match(edition, /^\[002\] 00:06\.00 - 00:08\.00  $/m, 'la frase sin subtítulo se conserva vacía');
      assert.match(edition, /^\[004\] 00:12\.00 - 00:14\.00  Una naranja y una onza de chocolate, nada más\.$/m);
      assert.ok(existsSync(join(root, 'EDITADOS', 'VID_PRUEBA', 'edicion.antes-terraza.txt')), 'guarda una copia de la edición anterior');

      // Buscar en lo que se dice.
      await page.getByRole('button', { name: '← Volver a la biblioteca' }).click();
      await page.getByLabel('Buscar en lo que se dice').fill('chocolate');
      await page.locator('.abuela-result').filter({ hasText: 'Clip 002' }).waitFor();
      await page.getByRole('tab', { name: 'Vídeos nuevos' }).click();
      await page.getByText('NUEVO.mp4', { exact: true }).waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      // La vista previa vive fuera de OneDrive y se sirve por la letra del vídeo, con rangos para poder saltar.
      await mkdir(join(dir, 'previa'), { recursive: true }); await writeFile(join(dir, 'previa', 'A.mp4'), 'vista-previa');
      const { previa } = await (await fetch(base + '/api/abuela/frases?video=A')).json();
      assert.match(previa, /^\/api\/abuela\/previa\?video=A&v=\d+$/);
      const partial = await fetch(base + previa, { headers: { Range: 'bytes=0-3' } });
      assert.equal(partial.status, 206); assert.equal(await partial.text(), 'vist');
      assert.equal((await fetch(base + '/api/abuela/previa?video=..%2F..%2Fx')).status, 404);
      assert.equal((await fetch(base + previa, { headers: { 'Sec-Fetch-Site': 'cross-site' } })).status, 403);
      if (process.env.EDUCAME_SCREENSHOT_DIR) await page.screenshot({ path: join(process.env.EDUCAME_SCREENSHOT_DIR, `abuela-${name}.png`), fullPage: true });
    } finally {
      await browser?.close();
      if (server) await new Promise(resolve => { server.close(resolve); server.closeAllConnections(); });
      await rm(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    }
  });
}
