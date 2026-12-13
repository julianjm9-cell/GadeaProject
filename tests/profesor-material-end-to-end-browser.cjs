const { test } = require('node:test');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const { chromium, webkit } = require('./browser-runtime.cjs');

for (const [engine, name, viewport] of [
  [chromium, 'Chromium', { width: 1440, height: 900 }],
  [webkit, 'WebKit', { width: 390, height: 844 }],
]) test('Profesor crea, guarda y juega dos materiales manuales en ' + name, { timeout: 120000 }, async t => {
  const browser = await engine.launch(name === 'Chromium' ? { channel: 'msedge' } : {});
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport, hasTouch: name === 'WebKit', reducedMotion: 'reduce' });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.stack || error.message));
  const button = name => page.getByRole('button', { name, exact: true });
  const dialog = page.getByRole('dialog');
  async function create(topic, family, type) {
    await button('Crear material').click();
    await page.locator('#workshopCourse').selectOption('4.º Primaria');
    await dialog.getByLabel('Asignatura', { exact: true }).selectOption({ label: 'Inglés' });
    await page.locator('#workshopTopic').fill(topic);
    await dialog.locator('.' + family + '-family summary').click();
    const tile = dialog.locator('[data-exercise="' + type + '"]');
    await tile.click();
    for (let i = 0; i < 3; i++) await tile.locator('[data-step="-1"]').click();
    // Reproduce a pending size refresh after the dialog has switched to the
    // editor, before the original workshop's close handlers have run.
    await page.evaluate(() => {
      document.addEventListener('close', event => {
        event.stopImmediatePropagation();
        window.finishWorkshopClose = () => event.target.dispatchEvent(new Event('close'));
      }, { capture: true, once: true });
    });
    await button('Generar manual').click();
    await page.locator('#q-0').waitFor({state:'attached'});
    await page.waitForFunction(() => !!window.finishWorkshopClose);
    await page.evaluate(() => {
      document.getElementById('form').dispatchEvent(new Event('workshop:refresh'));
      window.finishWorkshopClose();
      delete window.finishWorkshopClose;
    });
  }
  async function finish(score) {
    await button('Terminar').click();
    await button('Terminar material').click();
    await dialog.locator('.practice-result').getByText(score, { exact: false }).waitFor();
    await dialog.getByText('Cerrar', { exact: true }).click();
  }
  await page.goto(pathToFileURL(path.resolve('apps/profesor/index.html')).href);
  await button('Juegos').click();
  await create('Presente de to be', 'basic', 'gaps');
  const gaps = [['She ___ a student.', 'is'], ['We ___ friends.', 'are'], ['I ___ happy.', 'am']];
  for (const [i, [prompt, answer]] of gaps.entries()) {
    await page.locator('#q-' + i).fill(prompt);
    await page.locator('#a-' + i).fill(answer);
    if (i < gaps.length - 1) await dialog.getByRole('button', { name: /Siguiente ejercicio/ }).click();
  }
  await button('Guardar y usar ahora').click();
  for (const [i, [, answer]] of gaps.entries()) {
    const input = dialog.getByRole('textbox', { name: /Respuesta del hueco/ });
    if (i === 0) {
      await input.fill('are');
      await button('Comprobar').click();
      await dialog.locator('#feedback-0.is-incorrect').waitFor();
    }
    await input.fill(answer);
    await button('Comprobar').click();
    await dialog.locator('#feedback-' + i).getByText(/¡Correcto!/).waitFor();
    if (i < gaps.length - 1) await button('Actividad siguiente').click();
  }
  await finish('3/3 correctas');
  await create('Animales en inglés', 'advanced', 'dragdrop');
  await page.locator('#q-0').fill('Relaciona cada animal con su traducción');
  const pairs = [['Cat', 'Gato'], ['Dog', 'Perro'], ['Bird', 'Pájaro']];
  for (const [i, [piece, target]] of pairs.entries()) {
    await dialog.getByLabel('Elemento ' + (i + 1), { exact: true }).fill(piece);
    await dialog.getByLabel('Destino ' + (i + 1), { exact: true }).fill(target);
  }
  await button('Guardar y usar ahora').click();
  for (const [piece, target] of pairs) {
    await dialog.getByRole('button', { name: new RegExp('^' + piece + ' ') }).click();
    await dialog.getByRole('button', { name: new RegExp('^' + target + ' ') }).click();
  }
  await button('Comprobar').click();
  await dialog.getByText(/3 aciertos · 0 por revisar/).waitFor();
  await finish('1/1 correctas');
  await page.reload();
  await button('Juegos').click();
  for (const name of ['Presente de to be', 'Animales en inglés']) {
    await page.getByRole('heading', { name, exact: true }).waitFor();
  }
  assert.deepEqual(errors, []);
});
