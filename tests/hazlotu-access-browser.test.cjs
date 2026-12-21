const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { mkdtemp, mkdir, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join, resolve, relative } = require('node:path');
const { chromium, webkit } = require('./browser-runtime.cjs');

async function checkPortfolio(page) {
  await page.evaluate(() => document.fonts.ready);
  assert.ok(await page.evaluate(() => document.fonts.check('500 48px Newsreader') &&
    document.fonts.check('800 32px "DM Sans"')));
  const showcase = page.getByRole('group', { name: 'Aplicaciones destacadas' });
  const current = showcase.locator('figure:visible');
  for (const [direction, path] of [['anterior', '/profesor'], ['siguiente', '/cambridge-info'],
      ['siguiente', '/e25'], ['anterior', '/cambridge-info']]) {
    await showcase.getByRole('button', { name: 'Proyecto ' + direction }).click();
    assert.equal(await current.locator('.art').getAttribute('href'), path);
    const images = current.locator('img');
    assert.equal(await images.count(), 2);
    await images.evaluateAll(nodes => Promise.all(nodes.map(img => img.decode())));
  }
  const menu = page.getByRole('button', { name: 'Menú' });
  if (await menu.isVisible()) {
    await menu.click();
    await page.keyboard.press('Escape');
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    await menu.click();
  }
  await page.getByRole('link', { name: 'Servicios', exact: true }).click();
  await page.waitForURL('**/v2#servicios');
  await page.getByRole('button', { name: 'Empresas' }).click();
  const training = page.getByRole('button', { name: /detalles de Formación para equipos/ });
  await training.click();
  const dialog = page.getByRole('dialog');
  assert.match(decodeURIComponent(await dialog.getByRole('link', { name: 'Escríbeme' }).getAttribute('href')),
    /Empresas · Formación para equipos/);
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await page.getByRole('button', { name: 'Particulares' }).click();
  await page.getByRole('button', { name: /detalles de Webs y apps/ }).click();
  await dialog.getByRole('link', { name: 'Llamada gratuita' }).click();
  await page.waitForURL('**/v2#citas');
  await dialog.waitFor({ state: 'hidden' });

  const visible = page.locator('#projects article:visible');
  await page.getByRole('button', { name: 'Webs', exact: true }).click();
  assert.equal(await visible.count(), 3);
  assert.equal(await visible.getByRole('link').count(), 2);
  await page.getByRole('button', { name: 'Creativo' }).click();
  assert.equal(await visible.count(), 2);
  const paused = visible.filter({ hasText: 'Juegos del Hambre' });
  assert.match(await paused.innerText(), /en pausa/i);
  assert.equal(await paused.getByRole('link').count(), 0);
  await page.getByRole('button', { name: 'Herramientas' }).click();
  assert.equal(await visible.count(), 7);
  await page.emulateMedia({ media: 'print' });
  assert.equal(await visible.count(), 12);
  await page.emulateMedia({ media: 'screen' });
  await page.getByRole('button', { name: 'Todos' }).click();
  await page.getByRole('button', { name: 'Ver los 12 proyectos' }).click();
  assert.equal(await visible.count(), 12);
  await page.getByRole('button', { name: 'Mostrar menos' }).click();
  assert.equal(await visible.count(), 3);
  await page.getByText('¿Cuánto cuesta y cuánto tarda?').click();
  await page.getByText(/Después te propongo/).waitFor();
}

for (const [name, engine, viewport] of [
  ['Chromium', chromium, { width: 1440, height: 900 }],
  ['WebKit', webkit, { width: 375, height: 844 }],
]) test(`HazloTú entra con una sola contraseña y permite cambiarla en ${name}`, { timeout: 60000 }, async t => {
  const directory = await mkdtemp(join(tmpdir(), 'educame-hazlotu-access-'));
  const backend = spawn(process.env.PYTHON || 'python', ['tests/private-apps-browser-server.py'], {
    cwd: resolve(__dirname, '..'), windowsHide: true,
    env: { ...process.env, ENVIRONMENT: 'test', DATABASE_URL: 'sqlite:///' + join(directory, 'test.sqlite').replaceAll('\\', '/'),
      EDUCAME_PRIVATE_IMAGE_DIR: join(directory, 'images'), JWT_SECRET: 'hazlotu-browser-isolated-signing-key-32',
      COOKIE_SECURE: 'false', PYTHONPATH: 'backend', PYTHONUNBUFFERED: '1' },
  });
  let browser, output = '', errors = '';
  backend.stderr.on('data', data => { errors += data; });
  t.after(async () => {
    await browser?.close();
    if (backend.exitCode === null) { backend.kill(); await once(backend, 'exit', { signal: AbortSignal.timeout(5000) }).catch(() => {}); }
    assert.match(relative(resolve(tmpdir()), resolve(directory)), /^educame-hazlotu-access-[\w-]+$/);
    await rm(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  });
  const base = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error(errors)), 15000);
    backend.once('error', error => { clearTimeout(timer); reject(error); });
    backend.stdout.on('data', data => {
      output += data;
      const line = output.split(/\r?\n/).find(row => row.startsWith('{"url"'));
      if (line) { clearTimeout(timer); resolve(JSON.parse(line).url); }
    });
  });
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(base + '/health')).ok) break; } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  const login = await fetch(base + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'organizador@example.invalid', password: 'ensayo-temporal-123' }) });
  assert.equal(login.status, 200);
  const token = (await login.json()).access_token;
  const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
  assert.equal((await fetch(base + '/admin/hazlotu-access', { method: 'POST', headers,
    body: JSON.stringify({ password: 'hazlotu-demo-2026' }) })).status, 200);
  const catalog = await fetch(base + '/admin/apps', { headers }).then(r => r.json());
  assert.equal((await fetch(base + '/admin/apps/hazlotu', { method: 'PATCH', headers,
    body: JSON.stringify({ id: 'hazlotu', state: 'privada', access_password: 'portal-demo-2026', revision: catalog.revision }) })).status, 200);

  browser = await engine.launch(name === 'Chromium' ? { channel: 'msedge' } : {});
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce', hasTouch: name === 'WebKit' });
  await page.goto(base + '/hazlo-tu/v2');
  await page.getByLabel('Contraseña de acceso').fill('incorrecta');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.getByRole('alert').getByText(/contraseña no es correcta/).waitFor();
  await page.getByLabel('Contraseña de acceso').fill('portal-demo-2026');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.locator('#appointment').waitFor();
  await page.reload();
  await page.locator('#appointment').waitFor();
  await page.getByRole('link', { name: /cambiar a la versión original/i }).click();
  await page.waitForURL(base + '/hazlo-tu');
  await page.getByRole('link', { name: /cambiar a la versión 2/i }).first().click();
  await page.locator('#appointment').waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await checkPortfolio(page);
  for (const origin of ['null', 'https://otro.example']) {
    assert.equal((await page.request.post(base + '/hazlo-tu/unlock', {
      headers: { Origin: origin }, form: { password: 'hazlotu-demo-2026', version: '2' },
    })).status(), 403);
  }
  assert.equal((await fetch(base + '/admin/hazlotu-access', { method: 'POST', headers,
    body: JSON.stringify({ password: 'demo1234' }) })).status, 200);
  await page.reload();
  await page.getByLabel('Contraseña de acceso').fill('portal-demo-2026');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.getByRole('alert').getByText(/contraseña no es correcta/).waitFor();
  await page.getByLabel('Contraseña de acceso').fill('demo1234');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.locator('#appointment').waitFor();
  if (process.env.EDUCAME_SCREENSHOT_DIR) {
    await mkdir(process.env.EDUCAME_SCREENSHOT_DIR, { recursive: true });
    await page.screenshot({ path: join(process.env.EDUCAME_SCREENSHOT_DIR, 'hazlotu-access-' + name + '.png') });
  }
});
