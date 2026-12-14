const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { mkdtemp, readFile, rm, unlink } = require('node:fs/promises');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const { setTimeout: delay } = require('node:timers/promises');
const { chromium, webkit } = require('./browser-runtime.cjs');

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'educame-mail-'));
  const child = spawn(process.env.PYTHON || 'python', ['tests/account-mail-browser-server.py', root],
    { windowsHide: true, env: { ...process.env, PYTHONPATH: 'backend', PYTHONUNBUFFERED: '1' } });
  t.after(async () => {
    if (child.exitCode === null) {
      const stopped = once(child, 'exit', { signal: AbortSignal.timeout(6000) });
      child.kill();
      await stopped;
    }
    await rm(root, { recursive: true, force: true, maxRetries: 4, retryDelay: 150 });
  });
  let log = '';
  child.stderr.on('data', chunk => { log += chunk; });
  const base = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(Error('API local no disponible. ' + log)), 40000);
    child.once('error', reject);
    child.once('exit', () => { clearTimeout(timeout); reject(Error('API detenida. ' + log)); });
    child.stdout.on('data', chunk => {
      const value = chunk.toString().trim();
      if (/^http:\/\/127\.0\.0\.1:\d+$/.test(value)) { clearTimeout(timeout); resolve(value); }
    });
  });
  for (let i=0; i<100; i++) {
    if (await fetch(base + '/health').then(r=>r.ok).catch(()=>false)) break;
    await delay(100);
  }
  async function mail(expected, action) {
    const path = join(root, 'mail.json');
    for (let i=0; i<100; i++) {
      const data = await readFile(path, 'utf8').catch(() => null);
      if (data) {
        const { link, email } = JSON.parse(data);
        await unlink(path);
        assert.equal(email, expected);
        assert.equal(new URLSearchParams(new URL(link).hash.slice(1)).get('action'), action);
        return link;
      }
      await delay(100);
    }
    throw Error('El SMTP de ensayo no recibió el mensaje.');
  }
  return { base, mail };
}

test('Alta, activación y recuperación con SMTP local aislado', {timeout: 180000}, async t => {
  const { base, mail } = await fixture(t);
  for (const [product, route, engine, viewport] of [
    ['profesor', '/profesor', chromium, {width: 1366, height: 900}],
    ['eso', '/e25', webkit, {width: 390, height: 844}]
  ]) {
    const browser = await engine.launch(engine===chromium ? {channel:'msedge'} : {});
    try {
      const page = await browser.newPage({viewport, hasTouch:engine===webkit});
      const email = product + '@example.com';
      const errors = [];
      page.setDefaultTimeout(15000);
      page.on('pageerror', error => errors.push(error.message));
      const field = id => page.locator('#' + id);
      const fits = async () => assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth), true);
      const openLink = async link => {
        await page.goto(link);
        await page.waitForFunction(()=>!location.hash && document.getElementById('passwordFields')?.hidden===false);
        assert.ok(page.url()===base+'/cuenta', 'El enlace debe desaparecer de la barra de direcciones');
        await fits();
      };
      const password = async value => {
        await field('password').fill(value);
        await field('confirm').fill(value);
        await field('submit').click();
      };
      await page.goto(base + route + '/register');
      await field('fullName').fill('Cuenta de ensayo');
      await field('email').fill(email);
      assert.equal(await field('password').isVisible(), false);
      await fits();
      await field('submitButton').click();
      await field('confirmation').waitFor();
      const activation = await mail(email, 'verify');
      await openLink(activation);
      await password('Ejemplo-inicial-123');
      await field('passwordFields').waitFor({state:'hidden'});
      assert.equal(await field('login').getAttribute('href'), route + '/login');
      await field('login').click();
      await field('email').fill(email);
      await field('password').fill('Ejemplo-inicial-123');
      await field('submitButton').click();
      await page.waitForURL(url=>url.pathname===(product==='eso'?'/eso-adultos':'/profesor-particular'));
      assert.equal((await page.request.get(base+'/auth/me')).status(), 200);
      await page.goto(base + route + '/login');
      await field('recover').click();
      await field('email').fill(email);
      await field('submit').click();
      const recovery = await mail(email, 'reset');
      await openLink(recovery);
      await field('password').fill('Nueva-clave-123');
      await field('confirm').fill('Distinta-clave-123');
      await field('submit').click();
      assert.match(await field('status').innerText(),/no coinciden/);
      await password('Nueva-clave-123');
      await field('passwordFields').waitFor({state:'hidden'});
      assert.equal(await field('login').getAttribute('href'), route+'/login');
      assert.equal((await page.request.get(base+'/auth/me')).status(), 401);
      await openLink(recovery);
      await password('Otra-clave-123');
      await field('again').waitFor();
      const signIn = password => page.request.post(base+'/auth/login',{data:{email,password}});
      assert.equal((await signIn('Ejemplo-inicial-123')).status(), 401);
      assert.equal((await signIn('Nueva-clave-123')).status(), 200);
      await page.route('**/auth/account/status',r=>r.fulfill({json:{email_enabled:false}}));
      await page.goto(base+'/cuenta');
      await field('emailFields').waitFor({state:'hidden'});
      assert.equal(await field('submit').isVisible(), false);
      await page.route('**/signup-settings',r=>r.fulfill({json:{enabled:true,email_enabled:false}}));
      await page.route('**/auth/google/status',r=>r.fulfill({json:{enabled:true}}));
      await page.goto(base+route+'/register');
      await field('email').waitFor({state:'hidden'});
      await field('googleLogin').waitFor();
      assert.equal(await page.locator('.divider').isVisible(), false);
      if (product==='profesor') {
        await page.goto(base+route+'/login');
        await page.getByText('Entrar con código de alumno').waitFor();
      }
      assert.deepEqual(errors, []);
    } finally { await browser.close(); }
  }
});
