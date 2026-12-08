const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { test } = require('node:test');
const { chromium, webkit } = require('./browser-runtime.cjs');

const original = readFileSync(resolve(__dirname, '../marketing/app_landings_demo/hazlatu.html'), 'utf8');
const calendar = readFileSync(resolve(__dirname, '../backend/app/static/hazlotu-v2.html'), 'utf8')
  .replace('{{first}}', '2026-12-07').replace('{{last}}', '2027-01-05')
  .replace('{{hours}}', '<option value="16:00">16:00</option>');

for (const [label, engine, viewport, options] of [
  ['Chromium escritorio', chromium, { width: 1440, height: 900 }, { channel: 'msedge' }],
  ['WebKit móvil', webkit, { width: 375, height: 812 }, {}],
]) {
  test(`HazloTú alterna versiones y recupera un envío en ${label}`, async t => {
    const browser = await engine.launch(options);
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce', hasTouch: viewport.width === 375 });
    const submissions = [];
    await page.route('https://hazlotu.example/**', async route => {
      const {pathname} = new URL(route.request().url());
      if (pathname === '/hazlo-tu/citas') {
        submissions.push(route.request().postDataJSON());
        if (submissions.length === 1) return route.abort('failed');
        return route.fulfill({ status: 202, json: { status: 'pending' } });
      }
      if (pathname === '/hazlo-tu' || pathname === '/hazlo-tu/v2') {
        return route.fulfill({ contentType: 'text/html; charset=utf-8', body: pathname.endsWith('/v2') ? calendar : original });
      }
      return route.fulfill({ status: 404 });
    });
    await page.goto('https://hazlotu.example/hazlo-tu');
    await page.getByRole('link', {name: /cambiar a la versión 2/i}).first().click();
    await page.waitForURL('**/v2');
    await page.keyboard.press('Tab');
    assert.equal(await page.locator(':focus-visible').count(), 1);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);

    await page.getByLabel('Fecha').fill('2026-12-08');
    await page.getByLabel('Hora', {exact: true}).selectOption('16:00');
    await page.getByLabel('Modalidad').selectOption('video');
    await page.getByLabel('Correo de contacto').fill('demo@example.invalid');
    const submit = page.getByRole('button', {name: 'Enviar solicitud'});
    await submit.click();
    await page.getByText('No se pudo conectar. Inténtalo de nuevo.').waitFor();
    await submit.click();
    await page.getByText('Solicitud recibida. Tu cita queda pendiente de confirmación.').waitFor();
    assert.equal(submissions.length, 2);
    assert.deepEqual(submissions[0], submissions[1]);
    assert.equal(submissions[0].contact, 'demo@example.invalid');
    await page.getByRole('link', {name: /cambiar a la versión original/i}).click();
    await page.waitForURL('**/hazlo-tu');
  });
}
