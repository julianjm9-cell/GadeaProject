const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { mkdtemp, rm, mkdir } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { chromium, webkit } = require('./browser-runtime.cjs');

for (const [name, engine, viewport] of [['Chromium', chromium, { width: 1440, height: 1000 }], ['WebKit móvil', webkit, { width: 390, height: 844 }]]) {
  test(`conexión Dots local clara y revocable en ${name}`, { timeout: 60000 }, async t => {
    const { createDashboard } = await import('../scripts/educame-dashboard.mjs');
    const directory = await mkdtemp(join(tmpdir(), 'educame-dots-browser-'));
    const server = await createDashboard({ directory, apiKey: '',
      codex: { status: async () => ({ ready: false }), models: async () => [] },
      fetchImpl: async () => Response.json({}) });
    server.listen(0, '127.0.0.1'); await once(server, 'listening');
    let browser;
    t.after(async () => { await browser?.close(); await new Promise(resolve => server.close(resolve)); await rm(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); });
    browser = await engine.launch({ headless: true, ...(name === 'Chromium' ? { channel: 'chrome' } : {}) });
    const page = await browser.newPage({ viewport });
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    const base = 'http://127.0.0.1:' + server.address().port;
    await page.goto(base + '/#conexiones');
    await page.getByRole('button', { name: 'Agentes e IA', exact: true }).click();
    const card = page.locator('section[aria-labelledby="dots-title"]');
    await card.getByRole('button', { name: 'Preparar enlace local', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('#dots-status').textContent === 'Enlace local preparado');
    assert.match(await card.textContent(), /Allow access/);
    await card.locator('summary').click();
    const rect = await card.boundingBox(); assert.ok(rect.width <= viewport.width); assert.ok(rect.x >= 0);
    await mkdir(join(__dirname, '../tmp/dots'), { recursive: true });
    await card.screenshot({ path: join(__dirname, '../tmp/dots/' + (name.startsWith('Chromium') ? 'desktop' : 'mobile') + '.png') });
    await card.getByRole('button', { name: 'Revocar enlace local', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('#dots-status').textContent === 'Desactivado');
    await page.reload();
    await page.getByRole('button', { name: 'Agentes e IA', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('#dots-status').textContent === 'Desactivado');
    assert.deepEqual(errors, []);
  });
}
