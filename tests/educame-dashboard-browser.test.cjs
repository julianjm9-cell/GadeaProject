const assert = require('node:assert/strict');
const { once } = require('node:events');
const { mkdtemp, mkdir, rm, readFile, writeFile } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join, relative, resolve } = require('node:path');
const { describe, test } = require('node:test');
const { chromium, webkit } = require('./browser-runtime.cjs');

async function listen(t, directory, options) {
  const { createDashboard } = await import('../scripts/educame-dashboard.mjs');
  const server = await createDashboard({ directory, apiKey: '', ...options });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    for (const context of server.browserForTest?.contexts() || []) for (const page of context.pages()) await page.unrouteAll({ behavior: 'wait' });
    await server.browserForTest?.close();
    await new Promise(resolve => { server.close(resolve); server.closeAllConnections(); });
    assert.match(relative(resolve(tmpdir()), resolve(directory)), /^educame-(?:changes-)?browser-[\w-]+$/);
    await rm(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  });
  return server;
}

// Los dos navegadores avanzan a la vez: en serie, la suite superaba los 3 minutos de LA TERRAZA.
describe('LA TERRAZA en navegador', { concurrency: 2 }, () => {
for (const [name, engine, viewport] of [
  ['Chromium escritorio', chromium, { width: 1440, height: 950 }],
  ['WebKit móvil', webkit, { width: 390, height: 844 }],
]) describe(name, { concurrency: 1 }, () => {
  test(`Postiz conecta perfiles por app y programa desde LA TERRAZA en ${name}`, { timeout: 40000 }, async t => {
    const directory = await mkdtemp(join(tmpdir(), 'educame-browser-'));
    const rows = [], posts = []; let returnUrl;
    const piece = join(directory, 'marketing', 'renders', 'demo'), packages = join(directory, 'marketing', 'piezas', 'programacion');
    await mkdir(piece, { recursive: true }); await mkdir(packages, { recursive: true });
    for (const file of ['escena-01.png', 'escena-02.png']) await writeFile(join(piece, file), file);
    await writeFile(join(piece, 'pieza.json'), '{"estado":"aprobada"}');
    const prepared = { app: 'profesor', pieza: 'tres-frases', relacion: '4:5', tipo: 'imagenes', texto: 'Texto aprobado', enlace: 'https://educame.tech/profesor',
      fecha: '2099-01-18T20:30:00+01:00', archivos: ['marketing/renders/demo/escena-01.png', 'marketing/renders/demo/escena-02.png'] };
    await writeFile(join(packages, 'lote.json'), JSON.stringify({ envios: [
      { ...prepared, id: 'demo/a/facebook-feed', red: 'facebook', formatoPanel: 'carousel' },
      { ...prepared, id: 'demo/b/instagram-story-1', red: 'instagram', formatoPanel: 'story', tipo: 'imagen', archivos: prepared.archivos.slice(0, 1), orden: '1 de 1' },
    ] }));
    const server = await listen(t, directory, { preparedRoot: directory, codex: { status: async () => ({ ready: true }) }, fetchImpl: async (value, options = {}) => {
      const url = new URL(value);
      if (url.origin !== 'https://redes.example.org') return Response.json({});
      if (url.pathname.endsWith('/me')) return Response.json({ organization: { id: 'educame' } });
      if (url.pathname.endsWith('/integrations/connect')) { returnUrl = JSON.parse(options.body).redirectUrl; return Response.json({ url: 'https://redes.example.org/integrations/connect/demo' }); }
      if (url.pathname.endsWith('/integrations')) return Response.json(rows);
      if (url.pathname.endsWith('/upload')) { const file = options.body.get('file').name; return Response.json({ id: 'media-' + file, path: 'https://redes.example.org/uploads/' + file }); }
      if (url.pathname.endsWith('/upload-from-url')) { const file = JSON.parse(options.body).url.split('/').pop(); return Response.json({ id: 'media-' + file, path: 'https://redes.example.org/uploads/' + file }); }
      if (url.pathname.endsWith('/posts')) { posts.push(JSON.parse(options.body)); return Response.json([{ postId: 'demo-post-' + posts.length, integration: 'facebook-demo' }]); }
      return Response.json({});
    } });
    const browser = await engine.launch(name.startsWith('Chromium') ? { channel: 'msedge' } : {}); server.browserForTest = browser;
    const page = await browser.newPage({ viewport }); page.setDefaultTimeout(8000);
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    const base = 'http://127.0.0.1:' + server.address().port;
    await page.goto(base + '/#conexiones');
    await page.getByText('Usar otra instancia de Postiz', { exact: true }).click();
    await page.getByLabel('Dirección HTTPS de Postiz', { exact: true }).fill('https://redes.example.org');
    await page.getByLabel('Clave API de Postiz', { exact: true }).fill('postiz-key');
    await page.locator('#postiz-form').getByRole('button', { name: 'Guardar conexión', exact: true }).click();
    await page.getByRole('heading', { name: 'Conectar perfiles por app', exact: true }).waitFor();
    await page.locator('#direct-social-app').selectOption('profesor');
    await page.route('https://redes.example.org/**', route => route.fulfill({ contentType: 'text/html', body: 'Autorización oficial de ensayo' }));
    await page.getByRole('button', { name: 'Conectar Facebook', exact: true }).click();
    await page.waitForURL('https://redes.example.org/**');
    rows.push({ id: 'facebook-demo', name: 'Página de ensayo', identifier: 'facebook' });
    await page.goto(returnUrl);
    await page.getByLabel('Apps de Página de ensayo', { exact: true }).waitFor();
    assert.equal(await page.getByLabel('Apps de Página de ensayo', { exact: true }).locator('summary').innerText(), 'Apps: Profesor Particular');
    await page.reload();
    await page.getByLabel('Apps de Página de ensayo', { exact: true }).waitFor();
    if (process.env.EDUCAME_SCREENSHOT_DIR) await page.screenshot({ path: join(process.env.EDUCAME_SCREENSHOT_DIR, `postiz-${name.split(' ')[0]}.png`) });
    await page.locator('#connections-app').selectOption('ingles');
    assert.equal(await page.getByLabel('Apps de Página de ensayo', { exact: true }).count(), 0);
    await page.goto(base + '/#publicar');
    const form = page.locator('#publish-form');
    await form.locator('select[name="app"]').selectOption('profesor');
    await form.locator('input[name="channel"]').check();
    await form.locator('textarea[name="text"]').fill('Una publicación de ensayo');
    await form.locator('select[name="mode"]').selectOption('scheduled');
    await form.locator('input[name="scheduledAt"]').fill('2099-01-15T10:00');
    await form.getByRole('button', { name: 'Revisar envío', exact: true }).click();
    await page.getByRole('button', { name: 'Confirmar envío', exact: true }).click();
    await page.getByText('Programada en Postiz', { exact: true }).waitFor();
    assert.equal(posts.length, 1); assert.equal(posts[0].type, 'schedule');
    await page.goto(base + '/#publicar');
    await form.locator('select[name="app"]').selectOption('profesor');
    await form.locator('input[name="channel"]').check();
    await form.locator('textarea[name="text"]').fill('Tres frases, un código');
    await form.locator('select[name="mediaType"]').selectOption('image');
    const single = form.locator('input[name="mediaUrl"]');
    await single.fill('URL incompleta');
    assert.equal(await single.evaluate(field => field.checkValidity()), false);
    await form.locator('select[name="mediaType"]').selectOption('carousel');
    assert.equal(await single.isDisabled(), true);
    assert.equal(await form.evaluate(node => new FormData(node).has('mediaUrl')), false);
    assert.equal(await page.locator('#media-field').isHidden(), true);
    assert.equal(await page.locator('#instagram-placement-field').isHidden(), true);
    const list = form.getByLabel('URL pública de cada imagen');
    await list.fill('https://media.example.org/1.png');
    await form.locator('select[name="mode"]').selectOption('scheduled');
    await form.locator('input[name="scheduledAt"]').fill('2099-01-18T20:30');
    await form.getByRole('button', { name: 'Revisar envío', exact: true }).click();
    await form.getByText('Un carrusel lleva de 2 a 10 imágenes, una URL por línea.', { exact: true }).waitFor();
    await list.fill('https://media.example.org/1.png\nhttps://media.example.org/2.png\nhttps://media.example.org/3.png');
    await page.getByText('Carrusel · 3 imágenes', { exact: true }).waitFor();
    if (process.env.EDUCAME_SCREENSHOT_DIR) await page.screenshot({ path: join(process.env.EDUCAME_SCREENSHOT_DIR, `carrusel-${name.split(' ')[0]}.png`), fullPage: true });
    await form.getByRole('button', { name: 'Revisar envío', exact: true }).click();
    await page.locator('#publish-confirm-copy').getByText('Carrusel de 3 imágenes en este orden.', { exact: false }).waitFor();
    await page.getByRole('button', { name: 'Confirmar envío', exact: true }).click();
    await page.locator('#publication-history').getByText('Tres frases, un código', { exact: true }).waitFor();
    await page.locator('#publish-dialog').waitFor({ state: 'hidden' });
    assert.equal(posts.length, 2);
    assert.deepEqual(posts[1].posts[0].value[0].image.map(item => item.path.split('/').pop()), ['1.png', '2.png', '3.png']);
    const picker = form.getByLabel('Envío preparado');
    await picker.selectOption('demo/b/instagram-story-1');
    await page.locator('#prepared-note').getByText('Conecta y asigna el perfil de Instagram', { exact: false }).waitFor();
    assert.equal(await form.locator('select[name="placement"]').inputValue(), 'story');
    assert.equal(await form.locator('select[name="mode"]').inputValue(), 'scheduled');
    assert.equal(await form.getByRole('button', { name: 'Revisar envío', exact: true }).isDisabled(), true);
    await picker.selectOption('demo/a/facebook-feed');
    assert.equal(await form.locator('input[name="channel"]').isChecked(), true);
    assert.equal(await form.locator('textarea[name="text"]').inputValue(), 'Texto aprobado\n\nhttps://educame.tech/profesor');
    assert.equal(await page.locator('#media-list-field').isHidden(), true);
    await page.getByText('Carrusel · 2 imágenes', { exact: true }).waitFor();
    await page.reload();
    await page.locator('#preview-media').getByText('Carrusel · 2 imágenes', { exact: true }).waitFor();
    assert.equal(await picker.inputValue(), 'demo/a/facebook-feed');
    await form.locator('select[name="mediaType"]').selectOption('image');
    assert.equal(await picker.inputValue(), '');
    assert.equal(await page.locator('#media-field').isHidden(), false);
    await picker.selectOption('demo/a/facebook-feed');
    if (process.env.EDUCAME_SCREENSHOT_DIR) await page.screenshot({ path: join(process.env.EDUCAME_SCREENSHOT_DIR, `preparado-${name.split(' ')[0]}.png`), fullPage: true });
    await form.getByRole('button', { name: 'Revisar envío', exact: true }).click();
    await page.locator('#publish-confirm-copy').getByText('Se subirá desde este equipo: escena-01.png, escena-02.png.', { exact: false }).waitFor();
    await page.getByRole('button', { name: 'Confirmar envío', exact: true }).click();
    await picker.locator('option', { hasText: 'ya enviado' }).waitFor({ state: 'attached' });
    assert.equal(posts.length, 3); assert.equal(posts[2].date, '2099-01-18T19:30:00.000Z');
    assert.deepEqual(posts[2].posts[0].value[0].image.map(item => item.path.split('/').pop()), ['escena-01.png', 'escena-02.png']);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.deepEqual(errors, []);
  });
  test(`Conexiones directas se autorizan por app y sobreviven a la recarga en ${name}`, { timeout: 35000 }, async t => {
    const directory = await mkdtemp(join(tmpdir(), 'educame-browser-'));
    const server = await listen(t, directory, { codex: { status: async () => ({ ready: true }) },
      fetchImpl: async url => {
        const path = new URL(url).pathname;
        if (url.startsWith('https://api.instagram.com/')) return Response.json({ data: [{ access_token: 'short',
          user_id: 'instagram-test', permissions: 'instagram_business_basic,instagram_business_content_publish' }] });
        if (path === '/access_token') return Response.json({ access_token: 'long', expires_in: 5184000 });
        if (path.endsWith('/me')) return Response.json({ user_id: 'instagram-test', username: 'Instagram de prueba' });
        return Response.json({});
      } });
    const browser = await engine.launch(name.startsWith('Chromium') ? { channel: 'msedge' } : {});
    server.browserForTest = browser;
    const page = await browser.newPage({ viewport });
    page.setDefaultTimeout(8000);
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    const base = 'http://127.0.0.1:' + server.address().port;
    await page.goto(base + '/#conexiones');
    const provider = page.locator('#direct-social-providers .channel-option').filter({ has: page.getByRole('heading', { name: 'Instagram', exact: true }) });
    await provider.getByText('Configuración inicial', { exact: true }).click();
    assert.equal(await provider.getByLabel('URL de retorno').inputValue(), 'https://educame.tech/api/social-oauth/instagram/callback');
    await provider.getByLabel('Identificador de la aplicación').fill('client-test');
    await provider.getByLabel('Secreto de la aplicación').fill('secret-test');
    await provider.getByRole('button', { name: 'Guardar acceso', exact: true }).click();
    await provider.getByText('Acceso de desarrollador configurado', { exact: true }).waitFor();
    await page.locator('#direct-social-app').selectOption('profesor');
    await page.route('https://www.instagram.com/**', route => route.fulfill({ contentType: 'text/html', body: 'Autorización de ensayo' }));
    await provider.getByRole('button', { name: 'Conectar Instagram', exact: true }).click();
    await page.waitForURL('https://www.instagram.com/**');
    const nonce = new URL(page.url()).searchParams.get('state');
    await page.goto(base + '/api/conexiones/directas/instagram/volver?' + new URLSearchParams({ state: nonce, code: 'fake-code' }));
    await page.getByLabel('Apps de Instagram de prueba', { exact: true }).waitFor();
    assert.equal(await page.getByLabel('Apps de Instagram de prueba', { exact: true }).locator('summary').innerText(), 'Apps: Profesor Particular');
    await page.reload();
    await page.getByLabel('Apps de Instagram de prueba', { exact: true }).waitFor();
    assert.equal(await page.locator('#direct-social-app').inputValue(), 'profesor');
    await page.locator('#connections-app').selectOption('ingles');
    assert.equal(await page.getByLabel('Apps de Instagram de prueba', { exact: true }).count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.deepEqual(errors, []);
  });
  test(`Entregas muestran pruebas y permiten ajustar sin catálogo en ${name}`, { timeout: 30000 }, async t => {
    const directory = await mkdtemp(join(tmpdir(), 'educame-browser-'));
    const server = await listen(t, directory, { codex: { status: async () => ({ ready: false }) } });
    const browser = await engine.launch(name.startsWith('Chromium') ? { channel: 'msedge' } : {});
    server.browserForTest = browser;
    const page = await browser.newPage({ viewport });
    page.setDefaultTimeout(8000);
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    let submitted;
    const attempts = [];
    let deliveryResult = 'Resultado ficticio';
    await page.route('**/api/encargos/ajustes', async route => {
      submitted = route.request().postDataJSON();
      attempts.push(submitted);
      if (attempts.length === 1) return route.fulfill({ status: 503, json: { error: 'Fallo ficticio al guardar el ajuste' } });
      await route.fulfill({ status: 202, json: { id: 'ajuste-ficticio' } });
    });
    await page.route('**/api/panel', async route => {
      const response = await route.fetch(), state = await response.json();
      // Recibos antiguos sin fechas: no deben interrumpir el renderizado ni el sondeo.
      state.batches = [{ id: 'lote-ficticio', state: 'finished', mode: 'implementacion', jobs: {}, tasks: [
        { id: 'tarea-ficticia', app: 'control', agente: 'mantenimiento', encargo: 'Mejora ficticia del panel' },
      ] }];
      state.history = [{ id: 'tarea-ficticia', key: 'implementacion/tarea-ficticia', mode: 'implementacion',
        encargo: 'Mejora ficticia del panel', implementation: { verified: true, commit: 'a'.repeat(40) },
        draft: { entrega: deliveryResult, comprobaciones: ['Comprobación del agente'], pendientes: ['Validar con el propietario'] },
        checks: [{ passed: true, command: 'node prueba-ficticia.cjs' }] }];
      state.board.pushes = { 'implementacion/tarea-ficticia': { commit: 'a'.repeat(40), integratedRevision: 'b'.repeat(40) } };
      await route.fulfill({ json: state });
    });
    await page.goto('http://127.0.0.1:' + server.address().port + '/#chat');
    const card = page.locator('[data-order-id="tarea-ficticia"]');
    await card.getByText('Completado', { exact: true }).waitFor();
    await card.locator('summary').click();
    await card.getByText('Comprobación del agente', { exact: true }).waitFor();
    await card.getByText('Pasó · node prueba-ficticia.cjs', { exact: true }).waitFor();
    await card.getByText('Validar con el propietario', { exact: true }).waitFor();
    // Cambiar solo el historial debe actualizar la tarjeta durante el sondeo normal.
    deliveryResult = 'Resultado ficticio actualizado';
    await card.getByText(deliveryResult, { exact: true }).waitFor();
    assert.deepEqual(errors, []);
    assert.equal(await card.locator('details').evaluate(node => node.open), true);
    // Simula una actualización de estado sin perder la lectura desplegada.
    await page.evaluate(async () => {
      const { renderQueue } = await import('/queue-view.js');
      const state = await (await fetch('/api/panel')).json();
      const host = document.createElement('div');
      host.innerHTML = '<article data-order-id="tarea-ficticia"><details open></details></article>';
      const element = (tag, cls = '', text = '') => { const node = document.createElement(tag); node.className = cls; node.textContent = text; return node; };
      renderQueue({ state, host, element, button: text => element('button', '', text) });
      if (!host.querySelector('details').open) throw Error('El resultado se ha cerrado');
    });
    await card.getByRole('button', { name: 'Pedir ajuste' }).click();
    await page.getByLabel('¿Qué quieres hacer?').fill('Aclara el resultado ficticio');
    await page.reload();
    await page.getByRole('button', { name: 'Enviar ajuste', exact: true }).click();
    await page.getByText('Fallo ficticio al guardar el ajuste', { exact: true }).waitFor();
    // Una edición posterior al fallo es más reciente que el recibo pendiente.
    await page.getByLabel('¿Qué quieres hacer?').fill('Ajuste ficticio editado después del fallo');
    await page.reload();
    assert.equal(await page.getByLabel('¿Qué quieres hacer?').inputValue(), 'Ajuste ficticio editado después del fallo');
    await page.getByRole('button', { name: 'Enviar ajuste', exact: true }).waitFor();
    // El recibo pendiente permite recuperar el ajuste aunque falte el borrador local.
    await page.evaluate(() => localStorage.removeItem('terrace-chat-draft'));
    await page.reload();
    assert.equal(await page.getByLabel('¿Qué quieres hacer?').inputValue(), 'Aclara el resultado ficticio');
    await page.getByRole('button', { name: 'Enviar ajuste', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('#chat-form textarea').value === '');
    assert.equal(attempts.length, 2);
    assert.equal(attempts[0].id, attempts[1].id);
    assert.equal(submitted.key, 'implementacion/tarea-ficticia');
    assert.equal(submitted.note, 'Aclara el resultado ficticio');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.deepEqual(errors, []);
  });


  test(`Codex directo permite responder a una aclaración tras recargar en ${name}`, { timeout: 25000 }, async t => {
    const directory = await mkdtemp(join(tmpdir(), 'educame-browser-'));
    const captured = [];
    const server = await listen(t, directory, { codex: { status: async () => ({ ready: true }),
      models: async () => [{ id: 'modelo', label: 'Modelo' }], ask: async input => {
        captured.push(input);
        return captured.length === 1 ? { action: 'clarify', answer: '¿Para qué nivel?' } :
          { action: 'answer', answer: 'Clase ficticia preparada sin examen.' };
      }, coordinate: () => assert.fail('Responder a una consulta directa no encarga cambios') } });
    const browser = await engine.launch(name.startsWith('Chromium') ? { channel: 'msedge' } : {});
    server.browserForTest = browser;
    const page = await browser.newPage({ viewport });
    page.setDefaultTimeout(8000);
    const base = 'http://127.0.0.1:' + server.address().port;
    await page.goto(base + '/#chat');
    const response = await page.request.post(base + '/api/chat', { headers: { Origin: base }, data: {
      id: require('node:crypto').randomUUID(), mode: 'ask', model: 'modelo', text: 'Prepara una clase sin examen',
    } });
    assert.equal(response.status(), 202);
    await page.getByRole('button', { name: 'Responder', exact: true }).click();
    await page.getByLabel('¿Qué quieres hacer?').fill('Primero de ESO');
    await page.reload();
    await page.locator('#chat-reply-context').waitFor();
    await page.getByRole('button', { name: 'Enviar respuesta', exact: true }).click();
    await page.getByText('Clase ficticia preparada sin examen.', { exact: true }).waitFor();
    assert.equal(captured.length, 2);
    assert.match(captured[1].text, /Prepara una clase sin examen/);
    assert.match(captured[1].text, /Primero de ESO/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  });

  test(`La etiqueta de Claude muestra el cuadro de límites con y sin datos en ${name}`, { timeout: 30000 }, async t => {
    const directory = await mkdtemp(join(tmpdir(), 'educame-browser-'));
    const server = await listen(t, directory, { codex: { status: async () => ({ ready: true }) } });
    const browser = await engine.launch(name.startsWith('Chromium') ? { channel: 'msedge' } : {});
    server.browserForTest = browser;
    const page = await browser.newPage({ viewport });
    page.setDefaultTimeout(8000);
    const base = 'http://127.0.0.1:' + server.address().port;
    const future = Math.floor(Date.now() / 1000) + 3600;
    let limits = { checkedAt: new Date().toISOString(), windows: [
      { name: 'five_hour', usedPercent: 22, resetsAt: future }, { name: 'seven_day', usedPercent: 41, resetsAt: future }] };
    let activeExecutions = [];
    await page.route('**/api/panel', async route => {
      const response = await route.fetch();
      await route.fulfill({ response, json: { ...await response.json(), activeExecutions } });
    });
    await page.route('**/api/claude-code/estado', route => route.fulfill({ json: { ready: true, message: 'Sesión activa', limits, usage: null, sessions: null } }));
    await page.goto(base + '/');
    const chip = page.locator('#claude-code-header-status'), tooltip = page.locator('#claude-quota-tooltip');
    await page.getByRole('link', { name: 'Claude · 59 % disponible Disponible', exact: true }).waitFor();
    activeExecutions = [{ id: 'ensayo', mode: 'implementacion', provider: 'claude-local' }];
    await chip.getByText('Trabajando', { exact: true }).waitFor();
    assert.equal(await chip.getAttribute('data-activity'), 'working');
    await page.locator('#codex-quota-chip').getByText('Disponible', { exact: true }).waitFor();
    assert.equal(await chip.getAttribute('title'), null);
    await chip.hover();
    await tooltip.waitFor({ state: 'visible' });
    const text = await tooltip.textContent();
    assert.match(text, /^Último dato · /);
    assert.match(text, /Límite de 5 h · 78 % disponible · Se renueva el .*\nLímite semanal · 59 % disponible · Se renueva el /);
    const bounds = await tooltip.boundingBox();
    assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= viewport.width);
    await chip.focus();
    await page.keyboard.press('Escape');
    await tooltip.waitFor({ state: 'hidden' });
    await page.mouse.move(0, 0);
    await chip.blur();
    activeExecutions = [];
    await chip.getByText('Disponible', { exact: true }).waitFor();
    limits = null;
    await page.reload();
    await page.getByRole('link', { name: 'Claude · conectado Disponible', exact: true }).waitFor();
    assert.equal(await chip.getAttribute('title'), null);
    await chip.hover();
    await tooltip.waitFor({ state: 'visible' });
    assert.equal(await tooltip.textContent(), 'Límite de 5 h · Sin datos disponibles\nLímite semanal · Sin datos disponibles');
  });

  test(`Reconecta Claude sin perder el borrador ni el reparto en ${name}`, { timeout: 35000 }, async t => {
    const directory = await mkdtemp(join(tmpdir(), 'educame-browser-'));
    let signedIn = false, refreshed = false, launches = 0;
    const server = await listen(t, directory, {
      claudeLogs: async () => null,
      codex: { status: async () => ({ ready: true }), models: async () => [{ id: 'gpt', label: 'Codex' }] },
      claudeLocal: {
        status: async fresh => {
          if (fresh) refreshed = signedIn;
          return { ready: refreshed, message: refreshed ? 'Sesión activa' : 'Pendiente de acceso' };
        },
        models: async () => refreshed ? [{ id: 'sonnet', label: 'Sonnet' }] : [],
      },
      openClaude: async (_, options) => { assert.equal(options.login, true); launches++; },
      fetchImpl: async () => Response.json({ paused: [] }),
    });
    const browser = await engine.launch(name.startsWith('Chromium') ? { channel: 'msedge' } : {});
    server.browserForTest = browser;
    const page = await browser.newPage({ viewport });
    page.setDefaultTimeout(7500);
    const base = 'http://127.0.0.1:' + server.address().port;
    for (const data of [{ login: 'true' }, { login: true, handoff: 'alta-claude' }, { login: true, command: 'otra' }]) {
      assert.equal((await page.request.post(base + '/api/claude-code/abrir', { headers: { Origin: base }, data })).status(), 400);
    }
    await page.goto(base + '/#chat');
    await page.locator('.order-settings').evaluate(node => { node.open = true; });
    await page.locator('#chat-provider').selectOption('automatic');
    await page.locator('#chat-mode-hint').filter({ hasText: 'Solo Codex' }).waitFor();
    const input = page.locator('#chat-form textarea');
    await input.fill('Borrador de ensayo');
    await page.locator('#order-provider').selectOption('claude-local');
    await page.locator('#order-model-status').filter({ hasText: 'Pendiente de acceso' }).waitFor();
    assert.ok(await page.locator('#chat-form [type=submit]').isDisabled());
    await page.goto(base + '/#conexiones');
    await page.getByRole('button', { name: 'Agentes e IA', exact: true }).click();
    await page.locator('#login-claude-code').click();
    await page.getByText('Autoriza Claude en tu navegador', { exact: false }).waitFor();
    assert.equal(launches, 1);
    signedIn = true;
    await page.locator('#check-claude-code').click();
    await page.locator('#claude-code-status.ready').waitFor();
    assert.ok(await page.locator('#login-claude-code').isHidden());
    await page.goto(base + '/#chat');
    await page.locator('#order-model option[value=sonnet]').waitFor({ state: 'attached' });
    assert.equal(await input.inputValue(), 'Borrador de ensayo');
    assert.ok(await page.locator('#chat-form [type=submit]').isEnabled());
    await page.locator('#order-provider').selectOption('');
    await page.locator('#chat-mode-hint').filter({ hasText: 'Claude Code recibe' }).waitFor();
  });

  test(`Motores API se conectan, cambian de modelo y conservan el encargo en ${name}`, { timeout: 35000 }, async t => {
    const directory = await mkdtemp(join(tmpdir(), 'educame-browser-'));
    let modelCalls = 0, messages = 0;
    const nativeLaunches = [];
    const server = await listen(t, directory, { claudeLogs: async () => null,
      claudeLocal: { status: async () => ({ ready: false, message: 'Cliente de ensayo' }) },
      openClaude: async (root, options) => {
      assert.equal(resolve(root), resolve(__dirname, '..')); nativeLaunches.push(options.handoff);
    }, codex: { status: async () => ({ ready: true }),
      models: async () => [{ id: 'codex-ensayo', label: 'Codex ensayo' }],
      coordinate: async ({ history }) => {
        assert.equal(history.at(-1).answer, 'Consulta respondida por Claude.');
        return { plan: { action: 'answer', reply: 'Codex recibió el contexto de Claude.', tasks: [] } };
      } }, fetchImpl: async (url, options) => {
      if (url === 'https://api.anthropic.com/v1/models') { modelCalls++; return new Response(JSON.stringify({ data: [{ id: 'claude-test', display_name: 'Claude ensayo' }] })); }
      if (url === 'https://api.anthropic.com/v1/messages') {
        messages++; const body = JSON.parse(options.body); assert.equal(body.model, 'claude-test');
        return new Response(JSON.stringify({ id: 'msg-test', content: [{ type: 'tool_use', id: 'finish', name: 'finish', input: { action: 'answer', reply: 'Consulta respondida por Claude.', tasks: [] } }],
          usage: { input_tokens: 20, output_tokens: 10 } }));
      }
      return new Response(JSON.stringify({ paused: [] }));
    } });
    const browser = await engine.launch(name.startsWith('Chromium') ? { channel: 'msedge' } : {});
    server.browserForTest = browser; const page = await browser.newPage({ viewport });
    page.setDefaultTimeout(8000);
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    const base = 'http://127.0.0.1:' + server.address().port;
    await page.route('**/api/publicacion', route => route.fulfill({
      status: 503, json: { error: 'Estado de publicación temporalmente no disponible.' },
    }), { times: 1 });
    await page.goto(base + '/#chat');
    await page.getByText('Estado de publicación temporalmente no disponible.', { exact: true }).waitFor();
    await page.locator('.order-settings').evaluate(node => { node.open = true; });
    await page.locator('#chat-provider').selectOption('claude');
    await page.getByText('Configura Claude API en Conexiones.', { exact: true }).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Añadir a la cola', exact: true }).isEnabled(), false);
    await page.goto(base + '/#conexiones');
    await page.getByRole('button', { name: 'Agentes e IA', exact: true }).click();
    const nativeUrl = base + '/api/claude-code/abrir';
    assert.equal((await page.request.post(nativeUrl, { data: {} })).status(), 403);
    assert.equal((await page.request.post(nativeUrl, { headers: { Origin: base }, data: { command: 'extra' } })).status(), 400);
    assert.equal((await page.request.post(nativeUrl, { headers: { Origin: base }, data: { handoff: 'otro' } })).status(), 400);
    await page.getByRole('button', { name: 'Abrir Claude Code', exact: true }).click();
    await page.getByText('Continúa en la ventana de Claude Code.', { exact: true }).waitFor();
    let receipt = { state: 'waiting', branchReady: false };
    await page.route('**/api/claude-code/relevo', route => route.fulfill({ json: receipt }));
    await page.getByText('Relevo con Codex', { exact: true }).click();
    await page.getByText('Claude aún no ha dejado una respuesta en GitHub.', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Enviar primer encargo a Claude' }).click();
    await page.getByText('El encargo está abierto en Claude Code.', { exact: false }).waitFor();
    assert.deepEqual(nativeLaunches, [undefined, 'alta-claude']);
    receipt = { state: 'received', revision: 'a'.repeat(40), branch: 'claude/acuse-alta', url: 'https://github.com/educame/ensayo',
      text: '<b>Acuse de ensayo terraza-relevo-01</b>' };
    await page.locator('#check-claude-handoff').click();
    await page.getByText('Respuesta disponible · aaaaaaa · En la rama de Claude', { exact: true }).waitFor();
    await page.getByText('Respuesta del relevo', { exact: true }).click();
    assert.equal(await page.locator('#claude-handoff-text').textContent(), receipt.text);
    assert.equal(await page.locator('#claude-handoff-text b').count(), 0);
    await page.locator('#claude-handoff > summary').click();
    assert.equal(messages, 0);
    await page.getByText('Primer acceso y guías', { exact: true }).click();
    const firstHandoff = page.getByRole('link', { name: /Primer encargo para Claude/ });
    assert.equal(await firstHandoff.getAttribute('href'), '/guias/relevos/alta-claude.md');
    for (const file of ['trabajo-codex-claude', 'auditoria-ecosistema', 'relevos/alta-claude']) {
      const guide = await page.request.get(base + '/guias/' + file + '.md');
      assert.equal(guide.status(), 200);
      assert.match(await guide.text(), file.startsWith('relevos/') ? /terraza-relevo-01/ : /LA TERRAZA/);
    }
    await page.getByLabel('Clave API de Claude').fill('sk-ant-ensayo-no-real');
    await page.getByRole('button', { name: 'Guardar clave de Claude', exact: true }).click();
    await page.locator('#claude-status').getByText('Clave guardada', { exact: true }).waitFor();
    await page.goto(base + '/#chat');
    await page.getByRole('button', { name: 'Actualizar modelos', exact: true }).click();
    await page.locator('.order-settings').evaluate(node => { node.open = true; });
    await page.locator('#chat-model').selectOption('claude-test');
    await page.getByLabel('¿Qué quieres hacer?').fill('Explícame la revisión de los juegos');
    await page.getByRole('button', { name: 'Añadir a la cola', exact: true }).click();
    await page.getByText('Consulta respondida por Claude.', { exact: true }).waitFor();
    assert.match(await page.locator('#chat-messages').innerText(), /Claude API/);
    await page.reload();
    await page.waitForFunction(() => document.querySelector('#chat-model').value === 'claude-test');
    assert.equal(await page.locator('#chat-provider').inputValue(), 'claude');
    await page.goto(base + '/#chat');
    const form = page.locator('#chat-form');
    await form.getByLabel('¿Qué quieres hacer?').fill('Mejora las pistas sin borrar contenido.');
    await page.reload();
    await page.waitForFunction(() => document.querySelector('#chat-model').value === 'claude-test');
    assert.equal(await form.getByLabel('¿Qué quieres hacer?').inputValue(), 'Mejora las pistas sin borrar contenido.');
    assert.equal(messages, 1); assert.ok(modelCalls >= 1);
    await page.locator('.order-settings').evaluate(node => { node.open = true; });
    await page.locator('#chat-provider').selectOption('codex');
    await page.waitForFunction(() => document.querySelector('#chat-model').value === 'codex-ensayo');
    await form.getByLabel('¿Qué quieres hacer?').fill('Continúa con lo que acaba de explicar Claude.');
    await page.getByRole('button', { name: 'Añadir a la cola', exact: true }).click();
    await page.getByText('Codex recibió el contexto de Claude.', { exact: true }).waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.deepEqual(errors, []);
  });

  test(`Memoria exporta, revisa e importa criterios sin sustituirlos en ${name}`, { timeout: 30000 }, async t => {
    const directory = await mkdtemp(join(tmpdir(), 'educame-browser-'));
    const server = await listen(t, directory, {
      codex: { status: async () => ({ ready: true }), models: async () => [] },
      claudeLocal: { status: async () => ({ ready: false }) }, claudeLogs: async () => null,
      fetchImpl: async () => Response.json({ paused: [] }),
    });
    const browser = await engine.launch(name.startsWith('Chromium') ? { channel: 'msedge' } : {});
    server.browserForTest = browser;
    const page = await browser.newPage({ viewport });
    page.setDefaultTimeout(8000);
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    const base = 'http://127.0.0.1:' + server.address().port;
    await page.goto(base + '/#memoria');
    await page.locator('#memory-app').selectOption('profesor');
    await page.getByText('Añadir criterio', { exact: true }).click();
    const form = page.locator('#memory-form');
    await form.getByLabel('Criterio', { exact: true }).fill('Las pistas no tapan los botones.');
    await form.getByLabel('Cómo comprobarlo').fill('Abrir una pista y seguir jugando.');
    await form.getByRole('button', { name: 'Guardar criterio', exact: true }).click();
    await page.locator('#memory-rules').getByText('Las pistas no tapan los botones.', { exact: true }).waitFor();
    await page.getByText('Copiar o mover la memoria', { exact: true }).click();
    const downloaded = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Descargar memoria completa' }).click();
    const bundle = JSON.parse(await readFile(await (await downloaded).path(), 'utf8'));
    assert.equal(bundle.rules.length, 1);
    assert.equal(bundle.tasks, undefined); assert.equal(bundle.connections, undefined);
    // Si la respuesta del primer archivo tarda más, solo se puede importar el segundo.
    const first = Promise.withResolvers(), release = Promise.withResolvers();
    t.after(() => release.resolve());
    const prepare = '**/api/memoria/importar/preparar';
    await page.route(prepare, async route => {
      const response = await route.fetch();
      first.resolve();
      await release.promise;
      await route.fulfill({ response });
    }, { times: 1 });
    await page.locator('#memory-import').setInputFiles({ name: 'anterior.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(bundle)) });
    await first.promise;
    bundle.rules.push({ id: 'importado-ensayo', app: 'profesor', tema: 'pedagogia', criterio: 'Explica cada error con un ejemplo.', comprobacion: 'Equivocarse y leer la ayuda.', archived: false });
    let late;
    try {
      await page.locator('#memory-import').setInputFiles({ name: 'memoria.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(bundle)) });
      await page.locator('#memory-import-preview').getByText('1 criterios y 0 perfiles nuevos.', { exact: false }).waitFor();
      late = page.waitForResponse(prepare);
    } finally { release.resolve(); }
    await (await late).finished();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await page.locator('#memory-import-preview summary').count(), 1);
    assert.ok(await page.locator('#memory-import-apply').isVisible());
    const before = await page.evaluate(async () => (await (await fetch('/api/panel')).json()).board.memory.length);
    assert.equal(before, 1);
    await page.getByRole('button', { name: 'Importar sin sustituir lo actual' }).click();
    await page.locator('#memory-import-preview').getByText('Memoria importada.', { exact: false }).waitFor();
    await page.locator('#memory-rules').getByText('Explica cada error con un ejemplo.', { exact: true }).waitFor();
    const mdDownload = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Descargar contexto de esta app' }).click();
    const md = await readFile(await (await mdDownload).path(), 'utf8');
    assert.match(md, /Profesor Particular/); assert.match(md, /Explica cada error/);
    await page.locator('#memory-import').setInputFiles({ name: 'memoria.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(bundle)) });
    await page.locator('#memory-import-preview').getByText('0 criterios y 0 perfiles nuevos.', { exact: false }).waitFor();
    assert.equal(await page.locator('#memory-import-apply').isVisible(), false);
    await page.reload();
    await page.locator('#memory-app').selectOption('profesor');
    await page.locator('#memory-rules').getByText('Explica cada error con un ejemplo.', { exact: true }).waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.deepEqual(errors, []);
  });

  test(`Chat automático pregunta, conserva el borrador y permite responder en ${name}`, { timeout: 25000 }, async t => {
    const directory = await mkdtemp(join(tmpdir(), 'educame-browser-'));
    const captured = [];
    const server = await listen(t, directory, { codex: { status: async () => ({ ready: true }),
      models: async () => [{ id: 'modelo', label: 'Modelo' }], coordinate: async input => {
        captured.push(input);
        return { plan: { action: input.text.includes('Profesor Particular') ? 'answer' : 'clarify',
          reply: input.text.includes('Profesor Particular') ? 'Entendido, conservamos los juegos.' : '¿En qué aplicación quieres cambiar el juego?', tasks: [] } };
      } } });
    const browser = await engine.launch(name.startsWith('Chromium') ? { channel: 'msedge' } : {});
    server.browserForTest = browser;
    const page = await browser.newPage({ viewport });
    page.setDefaultTimeout(8000);
    await page.goto('http://127.0.0.1:' + server.address().port + '/#chat');
    await page.locator('.order-settings').evaluate(node => { node.open = true; });
    await page.locator('#chat-model').selectOption('modelo');
    assert.equal(await page.locator('#chat-mode').inputValue(), 'auto');
    await page.getByLabel('¿Qué quieres hacer?').fill('Mejora el juego sin borrar contenido');
    await page.reload();
    assert.equal(await page.getByLabel('¿Qué quieres hacer?').inputValue(), 'Mejora el juego sin borrar contenido');
    await page.getByRole('button', { name: 'Añadir a la cola', exact: true }).click();
    await page.getByRole('button', { name: 'Responder', exact: true }).click();
    await page.getByLabel('¿Qué quieres hacer?').fill('Profesor Particular');
    await page.reload();
    await page.locator('#chat-reply-context').waitFor();
    await page.getByRole('button', { name: 'Enviar respuesta', exact: true }).click();
    await page.getByText('Entendido, conservamos los juegos.', { exact: true }).waitFor();
    assert.equal(captured.length, 2);
    assert.match(captured[1].text, /sin borrar contenido/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  });


  test(`El logo alterna el nombre del entorno y conserva la elección en ${name}`, { timeout: 25_000 }, async t => {
    const directory = await mkdtemp(join(tmpdir(), 'educame-browser-'));
    const server = await listen(t, directory, { codex: { status: async () => ({ ready: false }) } });
    const browser = await engine.launch(name.startsWith('Chromium') ? { channel: 'msedge' } : {});
    server.browserForTest = browser;
    const page = await browser.newPage({ viewport });
    page.setDefaultTimeout(8000);
    await page.goto('http://127.0.0.1:' + server.address().port + '/#inicio');
    const toggle = page.locator('#environment-name-toggle');
    await page.getByRole('button', { name: 'Ocultar nombre del entorno', exact: true }).click();
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
    assert.equal(await page.title(), 'Cuadro de mando · Educame');
    assert.deepEqual(await page.locator('[data-environment-name]').allTextContents(), ['Cuadro de mando', 'Cuadro de mando']);
    assert.equal(new URL(page.url()).hash, '#inicio');
    await page.reload();
    await page.getByRole('button', { name: 'Mostrar nombre del entorno', exact: true }).waitFor();
    assert.equal(await page.title(), 'Cuadro de mando · Educame');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.locator('#home-app').evaluate(select => {
      select.add(new Option('Aplicación de demostración con un nombre largo para comprobar el ajuste móvil', 'ancho-ensayo'));
      select.value = 'ancho-ensayo';
    });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'el selector de Inicio se ajusta incluso con nombres largos');
    await toggle.focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.title(), 'LA TERRAZA · Educame');
    await page.keyboard.press('Space');
    assert.equal(await page.title(), 'Cuadro de mando · Educame');
    await toggle.click();
    await toggle.click();
    assert.equal(await page.title(), 'Cuadro de mando · Educame');
    await page.reload();
    await page.getByRole('button', { name: 'Mostrar nombre del entorno', exact: true }).waitFor();
    if (name.includes('móvil')) await page.getByRole('button', { name: 'Menú', exact: true }).click();
    await page.locator('#terrace-navigation').getByRole('link', { name: 'Inicio', exact: true }).click();
    assert.equal(await page.locator('[data-page="inicio"]').isVisible(), true);
  });


  test(`Chat permite seguir escribiendo y retoma los mensajes en espera en ${name}`, { timeout: 25000 }, async t => {
    const directory = await mkdtemp(join(tmpdir(), 'educame-browser-'));
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    t.after(() => release());
    const received = [];
    const server = await listen(t, directory, { codex: {
      status: async () => ({ ready: true }), models: async () => [{ id: 'modelo', label: 'Modelo' }],
      ask: async ({ text }) => { received.push(text); await gate; return { answer: 'Respuesta: ' + text }; },
      coordinate: async ({ text }) => { received.push(text); await gate; return { plan: { action: 'answer', reply: 'Respuesta: ' + text, tasks: [] } }; },
    } });
    const browser = await engine.launch(name.startsWith('Chromium') ? { channel: 'msedge' } : {});
    server.browserForTest = browser;
    const page = await browser.newPage({ viewport });
    page.setDefaultTimeout(8000);
    await page.goto('http://127.0.0.1:' + server.address().port + '/#chat');
    await page.locator('.order-settings').evaluate(node => { node.open = true; });
    await page.locator('#chat-model').selectOption('modelo');
    await page.getByLabel('¿Qué quieres hacer?').fill('Primera pregunta');
    await page.getByRole('button', { name: 'Añadir a la cola', exact: true }).click();
    await page.getByText('Entendiendo tu petición…', { exact: true }).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Añadir a la cola', exact: true }).isEnabled(), true);
    await page.getByLabel('¿Qué quieres hacer?').fill('Segunda pregunta');
    await page.getByRole('button', { name: 'Añadir a la cola', exact: true }).click();
    await page.getByText('Mensaje guardado en la cola.', { exact: true }).waitFor();
    await page.reload();
    await page.getByText('Mensaje guardado en la cola.', { exact: true }).waitFor();
    assert.deepEqual(received, ['Primera pregunta']);
    release();
    await page.getByText('Respuesta: Segunda pregunta', { exact: true }).waitFor();
    assert.deepEqual(received, ['Primera pregunta', 'Segunda pregunta']);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  });



  test(`Crear, configurar y encargar agentes en ${name}`, { timeout: 35_000 }, async t => {
    const directory = await mkdtemp(join(tmpdir(), 'educame-changes-browser-'));
    const server = await listen(t, directory, { codex: { status: async () => ({ ready: true }) } });
    const browser = await engine.launch(name.startsWith('Chromium') ? { channel: 'msedge' } : {});
    server.browserForTest = browser;
    const page = await browser.newPage({ viewport });
    page.setDefaultTimeout(8000);
    const base = 'http://127.0.0.1:' + server.address().port;
    await page.goto(base + '/#agentes/nuevo');
    const editorButton = page.getByRole('button', { name: 'Gestionar agentes' });
    await editorButton.click();
    const editor = page.getByRole('dialog', { name: 'Gestionar agentes' });
    await editor.getByRole('button', { name: 'Juegos', exact: true }).click();
    const implementation = editor.getByLabel('Instrucciones para implementar con Codex');
    const original = await implementation.inputValue();
    assert.match(original, /Crea o mejora todos los juegos solicitados/);
    await implementation.fill('Comprueba la ronda final desde un móvil.');
    await editor.getByRole('button', { name: 'Guardar cambios' }).click();
    await editor.getByText('Cambios guardados para los próximos encargos.').waitFor();
    page.once('dialog', confirmation => confirmation.accept());
    await editor.getByRole('button', { name: 'Restaurar valores originales' }).click();
    await editor.getByText('Valores originales restaurados.').waitFor();
    assert.equal(await implementation.inputValue(), original);
    await editor.getByRole('button', { name: 'Copiador', exact: true }).click();
    assert.equal(await implementation.isVisible(), false);
    await editor.getByText('Ver reglas base de investigación').click();
    await editor.getByText(/Investiga las fuentes públicas indicadas/).waitFor();
    await editor.getByRole('button', { name: 'Nuevo agente', exact: true }).click();
    await editor.getByLabel('Nombre', { exact: true }).fill('Accesibilidad');
    await editor.getByLabel('Descripción breve').fill('Revisa las interacciones con teclado.');
    await implementation.fill('Corrige los controles que no se puedan usar con teclado.');
    await editor.getByRole('button', { name: 'Crear agente', exact: true }).click();
    await editor.getByText('Agente creado. Ya puedes preparar su primer encargo.').waitFor();
    assert.ok(await editor.evaluate(node => node.scrollWidth <= node.clientWidth + 1));
    await editor.getByRole('button', { name: 'Preparar encargo', exact: true }).click();
    await editor.waitFor({ state: 'hidden' });
    await page.getByRole('heading', { name: 'Encargos', exact: true }).waitFor();
    await page.getByLabel('¿Qué quieres hacer?').fill('Con el agente Accesibilidad: revisa la navegación de Inglés con teclado.');
    await page.reload();
    assert.match(await page.getByLabel('¿Qué quieres hacer?').inputValue(), /Accesibilidad/);
    await page.getByRole('button', { name: 'Gestionar agentes' }).click();
    await page.getByRole('dialog', { name: 'Gestionar agentes' }).getByRole('button', { name: 'Accesibilidad', exact: true }).waitFor();

  });

  test(`Operación y uso de Codex en ${name}`, { timeout: 35_000 }, async t => {
    const directory = await mkdtemp(join(tmpdir(), 'educame-changes-browser-'));
    const server = await listen(t, directory, { codex: {
      status: async () => ({ ready: true, message: 'Sesión local activa' }),
      usage: async () => ({ windows: [{ usedPercent: 22, durationMinutes: 300, resetsAt: 1900000000 },
        { usedPercent: 41, durationMinutes: 10080, resetsAt: 1900500000 }],
        limitsFresh: true, accountTokens: 1234, tokensFresh: true }),
    } });
    const browser = await engine.launch(name.startsWith('Chromium') ? { channel: 'msedge' } : {});
    server.browserForTest = browser;
    const page = await browser.newPage({ viewport });
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const base = 'http://127.0.0.1:' + server.address().port;
    const revision = '1'.repeat(40);
    const previous = '2'.repeat(40);
    const pull = { number: 9, title: 'Un cambio para revisar', branch: 'codex/example', base: 'main', head: revision, open: true,
      mergeable: true, url: 'https://github.com/educame/test/pull/9', checks: { rows: [{ name: 'Pruebas', conclusion: 'success' }], ready: true },
      files: [{ name: 'app.js', additions: 1, deletions: 0, patch: '+nuevo' }] };
    const target = 'educame-vps';
    let job, deploymentCount = 0, paused = false, signed = false;
    let checked = false, approved = false, published = false;
    const key = 'implementacion/cambio-ensayo';
    const delivery = () => ({ id: 'cambio-ensayo', key, mode: 'implementacion', agente: 'juegos', app: 'ingles',
      model: 'Codex local', encargo: 'Mejora el tablero de Inglés', finishedAt: '2026-11-10T12:00:00Z',
      usage: { total_tokens: 9876 },
      status: checked ? 'completado' : 'borrador', canRevalidate: !checked,
      draft: { resumen: 'Tablero de ensayo', entrega: 'El tablero está preparado.' },
      implementation: { verified: checked, commit: checked ? revision : undefined, files: ['apps/cambridge/index.html'] } });
    const review = { decision: 'aprobada', commit: revision, note: '' };
    const push = { commit: revision, pull: { number: pull.number, url: pull.url } };
    await page.route('**/api/panel', async route => {
      const data = await (await route.fetch()).json();
      data.history.unshift(delivery());
      if (approved) data.board.reviews[key] = review;
      if (published) data.board.pushes[key] = push;
      return route.fulfill({ json: data });
    });
    await page.route('**/api/revisar', async route => {
      assert.equal(route.request().postDataJSON().commit, revision);
      approved = true;
      const { board } = await (await page.request.get(base + '/api/panel')).json();
      return route.fulfill({ json: { ...board, reviews: { [key]: review } } });
    });
    await page.route('**/api/encargos/*', route => {
      const path = new URL(route.request().url()).pathname.split('/').at(-1);
      if (path === 'comprobar') { checked = true; return route.fulfill({ json: delivery() }); }
      if (path === 'diferencias') return route.fulfill({ json: { commit: revision, patch: '+nuevo tablero' } });
      if (path === 'publicar') {
        assert.equal(approved, true);
        assert.equal(route.request().postDataJSON().commit, revision);
        published = true;
        return route.fulfill({ json: { board: { pushes: { [key]: push } } } });
      }
      if (path === 'verificar-publicacion') return route.fulfill({ json: { revision } });
      return route.continue();
    });
    const account = { id: 'fixture', full_name: 'Docente de ensayo', email: 'docente@example.invalid', role: 'user',
      is_active: true, organization_name: 'Ensayo', accesses: [] };
    await page.route('**/api/operacion/**', route => {
      const path = new URL(route.request().url()).pathname.replace('/api/operacion/', '');
      let json;
      if (path === 'github') json = { connected: true, repository: 'educame/test', branches: [] };
      if (path === 'github/lista') json = [pull];
      if (path === 'github/detalle') json = { ...pull, deliveryKey: key };
      if (path === 'github/fusionar') {
        pull.open = false;
        pull.merged = true;
        json = { merged: true, sha: revision };
      }
      if (path === 'hostinger/estado') json = { target, job, history: job ? [job] : [] };
      if (path === 'hostinger/preparar') json = { id: 'fixture', revision, before: previous, target, ciChecked: true };
      if (path === 'hostinger/desplegar') {
        const request = route.request().postDataJSON();
        if (request.confirm !== '1111111') return route.fulfill({ status: 400, json: { error: 'Código incorrecto.' } });
        assert.equal(request.revision, revision);
        deploymentCount++;
        job = { revision, state: 'completed', startedAt: new Date().toISOString(), logs: ['[5/5] Comprobado'] };
        json = job;
      }
      if (path === 'admin') json = signed ? { connected: true, accounts: [account], organizations: [], apps: { CAMBRIDGE: { paused } } } : { connected: false };
      if (path === 'admin/apps') json = { revision: 0, apps: [] };
      if (path === 'admin/login') { signed = true; json = { connected: true }; }
      if (path === 'admin/logout') { signed = false; json = { connected: false }; }
      if (path === 'admin/pause') { paused = route.request().postDataJSON().paused; json = { paused }; }
      assert.ok(json, path);
      return route.fulfill({ json });
    });
    await page.route('**/api/cambios/sincronizar', route => route.fulfill({ json: {} }));
    await page.route('**/api/cambios?*', route => route.fulfill({ json: { upstream: revision, commits: [] } }));
    await page.route('**/api/cambios/hostinger', route => {
      assert.equal(route.request().postDataJSON().revision, revision);
      return route.fulfill({ json: { revision, command: 'bash infra/deploy-hostinger.sh' } });
    });
    await page.goto(base + '/#entregas/cambio-ensayo');
    await page.getByRole('link', { name: 'Codex · 78 % disponible Disponible', exact: true }).waitFor();
    assert.equal(await page.locator('#codex-quota-chip').getAttribute('title'), null);
    const quotaText = await page.locator('#codex-quota-tooltip').textContent();
    assert.match(quotaText, /Límite de 5 h · 78 % disponible · Se renueva el/);
    assert.match(quotaText, /Límite semanal · 59 % disponible · Se renueva el/);
    await page.getByRole('heading', { name: 'Encargos', exact: true }).waitFor();
    assert.equal(await page.locator('#delivery-dialog').isVisible(), false);
    const chip = page.locator('#codex-quota-chip'), tooltip = page.getByRole('tooltip');
    await chip.hover();
    await tooltip.waitFor({ state: 'visible' });
    assert.match(await tooltip.textContent(), /Límite semanal · 59 % disponible/);
    const bounds = await tooltip.boundingBox();
    assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= viewport.width);
    await chip.focus();
    await page.keyboard.press('Escape');
    await tooltip.waitFor({ state: 'hidden' });
    await page.mouse.move(0, 0);
    await chip.blur();
    await page.goto(base + '/#control/github/9');
    assert.equal(new URL(page.url()).hash, '#control/github/9');
    await page.getByText('app.js', { exact: false }).click();
    await page.getByText('+nuevo', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Fusionar en main' }).click();
    const merge = page.getByRole('dialog', { name: 'Fusionar en GitHub' });
    await merge.getByRole('textbox').fill('1111111');
    await merge.getByRole('button', { name: 'Fusionar', exact: true }).click();
    await page.getByRole('button', { name: 'Continuar a Hostinger' }).click();

    await page.getByText('Conexión configurada · educame-vps').waitFor();
    await page.getByText('Versión seleccionada para publicar · 1111111').waitFor();
    await page.getByRole('button', { name: 'Generar comando' }).click();
    const command = page.getByRole('dialog', { name: 'Comando para Hostinger' });
    await command.waitFor();
    await command.getByRole('button', { name: 'Cerrar' }).click();
    await page.getByRole('button', { name: 'Preparar despliegue' }).click();
    const confirm = page.getByRole('dialog', { name: 'Desplegar en Hostinger' });
    await confirm.getByRole('textbox').fill('incorrecto');
    await confirm.getByRole('button', { name: 'Desplegar', exact: true }).click();
    await confirm.getByText('Código incorrecto.').waitFor();
    assert.equal(deploymentCount, 0);
    await confirm.getByRole('textbox').fill('1111111');
    await confirm.getByRole('button', { name: 'Desplegar', exact: true }).click();
    await page.getByText('[5/5] Comprobado', { exact: true }).waitFor();
    assert.equal(deploymentCount, 1);

    await page.goto(base + '/#control/admin');
    const online = page.getByRole('link', { name: 'Abrir administración online ↗', exact: true });
    await online.waitFor();assert.equal(await online.getAttribute('href'), 'https://educame.tech/admin-dashboard/');
    assert.equal(await page.getByLabel('Correo del administrador').count(), 0);
    assert.equal(await page.getByRole('button', { name: 'Crear cuenta', exact: true }).count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

    await page.getByRole('link', { name: 'Codex · 78 % disponible Disponible', exact: true }).click();
    await page.getByText('Uso disponible de Codex', { exact: true }).waitFor();
    await page.getByText('Total informado por Codex').waitFor();
    assert.equal(await page.getByText('Encargos de Educame', { exact: true }).count(), 0);
    assert.doesNotMatch(await page.locator('#codex-usage').innerText(), /Tokens registrados|entregas/i);
    assert.deepEqual(errors, []);
  });

  test(`Cambios y vistas locales en ${name}`, { timeout: 45_000 }, async t => {
    const directory = await mkdtemp(join(tmpdir(), 'educame-changes-browser-'));
    const server = await listen(t, directory, { codex: { status: async () => ({ ready: false }) } });
    const browser = await engine.launch(name.startsWith('Chromium') ? { channel: 'msedge' } : {});
    server.browserForTest = browser;
    const page = await browser.newPage({ viewport });
    page.setDefaultTimeout(8000);
    const base = 'http://127.0.0.1:' + server.address().port;
    const revision = '1'.repeat(40);
    const command = `cd /opt/educa-suite && git merge --ff-only ${revision} && bash infra/deploy-hostinger.sh`;
    await page.route('**/api/cambios?*', route => {
      const app = new URL(route.request().url()).searchParams.get('app');
      return route.fulfill({ json: {
        products: [{ key: 'profesor', name: 'Profesor Particular', app: true, landing: true },
          { key: 'ingles', name: 'Inglés', app: true, landing: true }],
        head: revision, upstream: revision, branch: 'main', local: { total: 1, count: 1, files: [{ file: 'apps/cambridge/index.html', status: ' M' }] },
        commits: [{ sha: revision, date: '2026-11-10T12:00:00Z', subject: app === 'ingles' ? 'Misión inglesa' : 'Revisión general',
          scopes: ['ingles'], files: ['apps/cambridge/index.html'], fileCount: 1, online: true }], more: false,
      } });
    });
    await page.route('**/api/cambios/hostinger', route => {
      assert.deepEqual(route.request().postDataJSON(), { revision });
      return route.fulfill({ json: { revision, command } });
    });
    await page.goto(base + '/#cambios');
    await page.getByRole('heading', { name: 'Revisión general' }).waitFor();
    await page.locator('#changes-app').selectOption('ingles');
    await page.getByRole('heading', { name: 'Misión inglesa' }).waitFor();
    assert.equal(await page.locator('#changes-preview').inputValue(), 'ingles');
    await page.waitForFunction(() => document.querySelector('#changes-preview-logo img')?.naturalWidth > 0);
    assert.equal(await page.getByRole('link', { name: 'Abrir app local' }).count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.getByRole('button', { name: 'Generar comando' }).click();
    await page.getByRole('dialog', { name: 'Comando para Hostinger' }).waitFor();
    assert.equal(await page.locator('#changes-command-code').inputValue(), command);
    await page.getByRole('button', { name: 'Copiar comando' }).click();
    await page.getByText(/Comando copiado|Comando seleccionado/).waitFor();
    await page.getByRole('button', { name: 'Cerrar comando' }).click();
    const preview = await browser.newPage({ viewport });
    await preview.goto(base + '/vista-local/ingles/app');
    await preview.locator('[data-tab-btn="juegos"]').click();
    await preview.locator('#tab-juegos').waitFor();
    assert.notEqual(new URL(preview.url()).origin, base);
    const audio = await preview.request.get(new URL('/assets/listening/b2-museum.wav', preview.url()).href, { headers: { Range: 'bytes=0-15' } });
    assert.equal(audio.status(), 206);
    assert.equal((await audio.body()).length, 16);
    await preview.close();

    const routes = {
      profesor: ['#main', 'Mis alumnos'],
      eso: ['#navGames', 'Juegos'],
      diplomator: ['body', 'Diplomator'],
      universidad: ['body', 'Universidad'],
      facturas: ['#currentUserBox', 'ensayo@example.invalid'],
      dashboard: ['#adminPage', 'Disponibilidad de las apps'],
    };
    for (const [key, [selector, expected]] of Object.entries(routes)) {
      const current = await browser.newPage({ viewport });
      const errors = [];
      current.on('pageerror', error => errors.push(error.message));
      const response = await current.goto(base + '/vista-local/' + key + '/app');
      assert.equal(response.status(), 200);
      await current.locator(selector).getByText(expected, { exact: false }).first().waitFor({ timeout: 5000 })
        .catch(async () => assert.match(await current.locator(selector).innerText(), new RegExp(expected, 'i'), key));
      assert.deepEqual(errors, [], key);
      await current.close();
    }
    const response = await page.request.get(base + '/vista-local/hazlotu/landing');
    assert.equal(response.status(), 200);
    assert.match(await response.text(), /HazloTú/i);
    if (process.env.EDUCAME_SCREENSHOT_DIR) await page.screenshot({ path: join(process.env.EDUCAME_SCREENSHOT_DIR, `cambios-${name.split(' ')[0]}.png`) });
  });

  test(`Agentes y skills muestra el catálogo y prepara un encargo en ${name}`, { timeout: 45_000 }, async t => {
    const directory = await mkdtemp(join(tmpdir(), 'educame-browser-'));
    const server = await listen(t, directory, { codex: { status: async () => ({ ready: false }) } });
    const browser = await engine.launch(name.startsWith('Chromium') ? { channel: 'msedge' } : {});
    server.browserForTest = browser;
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
    const base = `http://127.0.0.1:${server.address().port}`;
    await page.goto(base + '/#chat');
    const composer = page.getByLabel('¿Qué quieres hacer?');
    await composer.fill('Mi borrador de ensayo');
    await page.goto(base + '/#equipo');
    const games = page.locator('#factory-agents-list article').filter({ has: page.getByRole('heading', { name: 'Juegos', exact: true }) });
    await games.getByRole('button', { name: 'Editar agente' }).click();
    const dialog = page.getByRole('dialog');
    assert.equal(await dialog.getByLabel('Nombre', { exact: true }).inputValue(), 'Juegos');
    await dialog.getByRole('button', { name: 'Cerrar editor de agentes' }).click();
    await page.locator('#factory-create-agent').click();
    await dialog.getByLabel('Nombre', { exact: true }).fill('Agente de ensayo');
    await dialog.getByLabel('Descripción breve').fill('Comprueba un recorrido.');
    await dialog.getByRole('button', { name: 'Crear agente', exact: true }).click();
    await dialog.getByText('Agente creado.', { exact: false }).waitFor();
    await dialog.getByRole('button', { name: 'Cerrar editor de agentes' }).click();
    await page.getByRole('heading', { name: 'Agente de ensayo' }).waitFor();
    await games.getByRole('button', { name: 'Diseño de juegos educativos' }).press('Enter');
    const skillList = page.locator('#factory-skills-list');
    await skillList.getByRole('heading', { name: 'Diseño de juegos educativos' }).waitFor();
    assert.equal(await skillList.locator('article').count(), 1);
    await skillList.getByText('Codex y Claude · En el proyecto', { exact: true }).waitFor();
    await page.getByLabel('Buscar skills').fill('');
    await page.getByRole('combobox', { name: 'Categoría', exact: true }).selectOption('crecimiento');
    await skillList.getByRole('heading', { name: 'Reels con Remotion' }).waitFor();
    assert.equal(await skillList.getByRole('heading', { name: 'Diseño de juegos educativos' }).count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (process.env.EDUCAME_SCREENSHOT_DIR) await page.screenshot({ path: join(process.env.EDUCAME_SCREENSHOT_DIR, `skills-${name.split(' ')[0]}.png`) });
    await page.getByLabel('Buscar skills').fill('seo-audit');
    await skillList.getByRole('button', { name: 'Usar en un encargo' }).click();
    await page.waitForURL('**/#chat');
    assert.match(await composer.inputValue(), /^Mi borrador de ensayo[\s\S]+\.agents\/skills\/seo-audit\/SKILL\.md/);
    await page.reload();
    assert.match(await composer.inputValue(), /Mi borrador de ensayo[\s\S]+seo-audit/);
  });

  test(`Arquitectura de Teoría conserva el progreso y guía el aprendizaje en ${name}`, { timeout: 45_000 }, async t => {
    const directory = await mkdtemp(join(tmpdir(), 'educame-browser-'));
    const server = await listen(t, directory, { codex: { status: async () => ({ ready: false }) } });
    const browser = await engine.launch(name.startsWith('Chromium') ? { channel: 'msedge' } : {});
    server.browserForTest = browser;
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
    const base = `http://127.0.0.1:${server.address().port}`;
    await page.goto(base + '/#teoria');
    await page.getByRole('heading', { name: 'Arquitectura de Educame', exact: true }).waitFor();
    assert.equal(await page.locator('#theory-architecture-graph .architecture-node').count(), 12);
    await page.locator('#theory-architecture-graph').getByRole('link', { name: /LA TERRAZA.*Node.js/ }).press('Enter');
    const architectureDetail = page.locator('#theory-architecture-detail');
    await architectureDetail.getByRole('heading', { name: 'Tu ruta de aprendizaje' }).waitFor();
    await architectureDetail.getByRole('heading', { name: 'Convierte una idea en un encargo comprobable' }).waitFor();
    await architectureDetail.getByRole('link', { name: 'Siguiente · Dónde vive LA TERRAZA' }).click();
    await page.waitForURL('**/#teoria/leccion/local');
    const lesson = page.locator('.theory-lesson[open]:visible');
    await lesson.getByRole('button', { name: 'Marcar como aprendida' }).click();
    await lesson.getByRole('navigation', { name: 'Posición en la arquitectura' }).getByRole('link', { name: 'LA TERRAZA' }).click();
    await page.reload();
    await page.locator('#theory-overview-status').filter({ hasText: /^1 de \d+ lecciones aprendidas$/ }).waitFor();
    await architectureDetail.getByRole('link', { name: 'Siguiente · Dos paneles con tareas distintas' }).waitFor();
    await page.waitForFunction(() => document.querySelector('#theory-architecture-detail img')?.naturalWidth > 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (process.env.EDUCAME_SCREENSHOT_DIR) await page.screenshot({ path: join(process.env.EDUCAME_SCREENSHOT_DIR, `arquitectura-${name.split(' ')[0]}.png`), fullPage: true });
  });

  test(`Centro de mando en ${name}`, { timeout: 50_000 }, async t => {
    const directory = await mkdtemp(join(tmpdir(), 'educame-browser-'));
    const reference = 'https://www.youtube.com/watch?v=educame-test';
    const codex = {
      status: async () => ({ ready: true, message: 'Sesión de ensayo' }),
      async generate(task) {
        if (task.agente === 'copiador') {
          assert.deepEqual(task.fuentes, [reference]);
          assert.match(task.productContext.profile.priorities, /Temario/);
          return { draft: { resumen: 'Análisis de referencia', entrega: 'Informe ficticio.', comprobaciones: [], pendientes: [] },
            research: { searched: true, fuentes: [{ url: reference, title: 'Referencia de ensayo', estado: 'consultada', observacion: 'Rutas cortas.' }],
              ideas: [{ titulo: 'Ruta con decisiones', propuesta: 'Diseñar una actividad original.', beneficio: 'Práctica breve.',
                prueba: 'Completar dos caminos.', esfuerzo: 'medio', agente: 'juegos', fuentes: [reference] }] } };
        }
        return { draft: { resumen: 'Entrega de Codex', entrega: task.encargo, comprobaciones: [], pendientes: [],
          aprendizaje: { tema: 'estetica', criterio: 'Los vagones muestran el destino de cada respuesta.', comprobacion: 'Jugar una ronda en móvil.' } } };
      },
    };
    const server = await listen(t, directory, { codex });
    const browser = await engine.launch(name.startsWith('Chromium') ? { channel: 'msedge' } : {});
    server.browserForTest = browser;
    const page = await browser.newPage({ viewport });
    page.setDefaultTimeout(8000);
    const failures = [];
    page.on('pageerror', error => failures.push(error.message));
    const base = 'http://127.0.0.1:' + server.address().port;
    const reportRow = { clicks: 12, impressions: 120, ctr: .1, position: 8, keys: ['2026-11-05'] };
    const channels = [{ id: 'channel', service: 'youtube', name: 'Educame de ensayo', canPublish: true, insights: true }];
    const posts = [];
    const stats = [];
    await page.route('**/api/conexiones', route => route.fulfill({ json: { buffer: true, google: true, openai: false, runway: true, redirect: base + '/api/conexiones/google/volver' } }));
    await page.route('**/api/conexiones/canales', route => route.fulfill({ json: channels }));
    await page.route('**/api/conexiones/asignaciones', route => {
      const { channel, apps } = route.request().postDataJSON();
      channels.find(item => item.id === channel).apps = apps;
      channels.forEach(item => { item.assignmentRequired = true; });
      return route.fulfill({ json: { saved: true } });
    });
    await page.route('**/api/apps/estado', route => route.fulfill({ json: { paused: ['UNIVERSIDAD_ADULTOS'] } }));
    await page.route('**/api/conexiones/propiedades', route => route.fulfill({ json: ['sc-domain:educame.tech'] }));
    await page.route('**/api/estadisticas/busqueda', route => {
      stats.push(route.request().postDataJSON());
      return route.fulfill({ json: { total: reportRow, trend: [reportRow], searches: [{ ...reportRow, keys: ['juegos de fracciones'] }],
        pages: [{ ...reportRow, keys: ['https://educame.tech/profesor/juegos-interactivos'] }], startDate: '2026-11-01', endDate: '2026-11-07' } });
    });
    await page.route('**/api/publicaciones', route => {
      if (route.request().method() === 'GET') return route.fulfill({ json: posts });
      const { id, app, text } = route.request().postDataJSON();
      const result = { id, app, text, date: '2026-11-10T12:00:00Z', results: [{ ...channels[0], status: 'recibida', providerStatus: 'scheduled' }] };
      posts.push(result);
      return route.fulfill({ json: result });
    });
    const clips = [];
    await page.route('**/api/videos', route => {
      if (route.request().method() === 'GET') return route.fulfill({ json: clips });
      const { id, prompt } = route.request().postDataJSON();
      const clip = { id, prompt, status: 'SUCCEEDED', date: '2026-11-10T12:00:00Z' };
      clips.push(clip);
      return route.fulfill({ json: clip });
    });
    await page.goto(base);
    await page.getByRole('heading', { name: '¿Qué quieres hacer hoy?' }).waitFor();
    if (process.env.EDUCAME_SCREENSHOT_DIR) await page.screenshot({ path: join(process.env.EDUCAME_SCREENSHOT_DIR, `centro-${name.split(' ')[0]}.png`) });
    const navigate = async label => {
      const menu = page.getByRole('button', { name: 'Menú', exact: true });
      if (await menu.isVisible() && await menu.getAttribute('aria-expanded') === 'false') await menu.click();
      await page.getByRole('navigation').getByRole('link', { name: label, exact: true }).click();
    };
    await navigate('Teoría');
    await page.getByRole('heading', { name: 'Teoría', exact: true }).waitFor();
    await page.getByRole('heading', { name: 'Arquitectura de Educame', exact: true }).waitFor();
    await page.locator('#theory-overview').getByRole('link', { name: 'Guía de Educame' }).click();
    await page.waitForFunction(() => document.querySelector('.theory-art').naturalWidth > 0);
    const localLesson = page.locator('summary').filter({ hasText: 'Dónde vive LA TERRAZA' });
    assert.equal(await localLesson.locator('..').getAttribute('open'), null);
    await localLesson.press('Enter');
    const depth = localLesson.locator('..').locator('.theory-depth');
    assert.equal(await depth.getAttribute('open'), null);
    await depth.locator('summary').press('Enter');
    await depth.getByText('El proceso Node escucha', { exact: false }).waitFor();
    await localLesson.locator('..').getByRole('button', { name: 'Marcar como aprendida' }).click();
    await page.locator('#theory-progress-text').filter({ hasText: /^1 de \d+ lecciones aprendidas$/ }).waitFor();
    await page.reload();
    await page.locator('#theory-progress-text').filter({ hasText: /^1 de \d+ lecciones aprendidas$/ }).waitFor();
    await page.getByRole('button', { name: 'Tus aplicaciones', exact: true }).click();
    assert.equal(await page.locator('.theory-lesson:visible .theory-lesson-icon img').count(), 7);
    const profesorLesson = page.locator('.theory-lesson:visible > summary').filter({ hasText: 'Profesor Particular' });
    await profesorLesson.click();
    await page.waitForFunction(() => document.querySelector('.theory-lesson[open] .theory-preview img')?.naturalWidth > 0);
    const search = page.getByRole('searchbox', { name: 'Buscar en Teoría' });
    await search.fill('indexacion');
    await page.locator('summary').getByText('SEO, indexación y Search Console').waitFor();
    assert.equal(await page.locator('.theory-lesson:visible').count(), 1);
    await search.fill('sin resultado xyz');
    await page.getByText('Prueba con otra palabra o elige una categoría.').waitFor();
    await page.getByRole('button', { name: 'Mapa de Educame', exact: true }).click();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (process.env.EDUCAME_SCREENSHOT_DIR) await page.screenshot({ path: join(process.env.EDUCAME_SCREENSHOT_DIR, `teoria-${name.split(' ')[0]}.png`) });
    await page.getByRole('link', { name: 'Ruta de desarrollo' }).click();
    await page.getByRole('heading', { name: 'Etapas de la ruta' }).waitFor();
    assert.equal(await page.locator('#theory-categories .theory-step').count(), 6);
    const tools = page.locator('summary').filter({ hasText: 'Editor, terminal y navegador' });
    await tools.click();
    await tools.locator('..').getByText('Get-Location', { exact: false }).waitFor();
    await tools.locator('..').getByRole('button', { name: 'Marcar como aprendida' }).click();
    await page.locator('#theory-progress-text').filter({ hasText: /^1 de \d+ lecciones aprendidas$/ }).waitFor();
    await page.reload();
    await page.locator('#theory-progress-text').filter({ hasText: /^1 de \d+ lecciones aprendidas$/ }).waitFor();
    await page.getByRole('button', { name: 'Arquitectura de Educame', exact: true }).click();
    await page.getByText('Cómo viaja un guardado en la web pública').waitFor();
    assert.equal(await page.locator('.theory-flow li:visible').count(), 4);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (process.env.EDUCAME_SCREENSHOT_DIR) await page.screenshot({ path: join(process.env.EDUCAME_SCREENSHOT_DIR, `ruta-desarrollo-${name.split(' ')[0]}.png`) });
    await search.fill('idempotencia');
    await page.locator('summary').getByText('Caché, reintentos e idempotencia').waitFor();
    await page.getByRole('link', { name: 'Guía de Educame' }).click();
    await page.locator('#theory-progress-text').filter({ hasText: /^1 de \d+ lecciones aprendidas$/ }).waitFor();
    await page.getByRole('link', { name: 'Abrir mapa de Educame' }).click();
    await page.getByRole('heading', { name: 'De una idea a producción', exact: true }).waitFor();
    await page.waitForFunction(() => document.querySelector('#theory-map-image').naturalWidth > 0);
    await page.locator('#theory-map-path').getByRole('link', { name: /La app recibe la versión/ }).press('Enter');
    await page.locator('#theory-map-detail').getByRole('link', { name: 'Aprender sobre Docker Compose' }).click();
    await page.waitForURL('**/#teoria/leccion/dev-docker');
    const dockerLesson = page.locator('.theory-lesson[open]:visible').filter({ hasText: 'Linux, Docker, imágenes y volúmenes' });
    await dockerLesson.locator(':scope > summary').waitFor();
    assert.equal(await dockerLesson.locator(':scope > summary').evaluate(node => node === document.activeElement), true);
    await dockerLesson.getByRole('link', { name: 'De una idea a producción · La app recibe la versión' }).click();
    await page.waitForURL('**/#teoria/mapa/cambios/publica');
    await page.reload();
    await page.locator('#theory-map-path [aria-current=step]').getByText('La app recibe la versión').waitFor();
    await page.locator('#theory-map-detail').getByRole('link', { name: 'Dominio y servidor', exact: true }).click();
    await page.waitForURL('**/#teoria/mapa/web/entrada');
    await page.locator('#theory-map-path [aria-current=step]').getByText('Dominio y servidor').waitFor();
    await page.goBack();
    await page.locator('#theory-map-path [aria-current=step]').getByText('La app recibe la versión').waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (process.env.EDUCAME_SCREENSHOT_DIR) await page.screenshot({ path: join(process.env.EDUCAME_SCREENSHOT_DIR, `mapa-teoria-${name.split(' ')[0]}.png`), fullPage: true });
    await navigate('Encargos');
    await page.getByRole('heading', { name: 'Encargos', exact: true }).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Subir', exact: true }).count(), 0);
    await navigate('Publicar');
    const post = page.locator('#publish-form');
    await post.getByLabel('Texto', { exact: true }).fill('Anuncio de ensayo');
    await post.getByLabel('Formato').selectOption('video');
    await post.getByLabel('URL pública del archivo').fill('https://media.example.org/video.mp4');
    await post.getByRole('checkbox', { name: /Educame de ensayo/ }).check();
    await page.locator('#preview-destinations .network-youtube').waitFor();
    await post.getByLabel('Título', { exact: true }).fill('Juego educativo');
    await post.getByLabel('¿El vídeo de YouTube está dirigido a niños?').selectOption('no');
    await page.reload();
    await post.getByRole('button', { name: 'Revisar envío' }).click();
    assert.equal(posts.length, 0);
    await page.getByRole('button', { name: 'Confirmar envío' }).click();
    await page.locator('#publication-history').getByText('En cola', { exact: true }).waitFor();
    assert.equal(posts.length, 1);
    await navigate('Estadísticas');
    await page.locator('#stats-app').selectOption('profesor');
    await page.getByRole('button', { name: 'Consultar', exact: true }).click();
    await page.getByText('juegos de fracciones', { exact: true }).waitFor();
    assert.match(stats[0].pagePattern, /educame\\\.tech.*profesor/);
    await navigate('Conexiones');
    await page.locator('#connected-channels .network-youtube').waitFor();
    const profileApps = page.getByLabel('Apps de Educame de ensayo', { exact: true });
    await profileApps.locator('summary').click();
    await profileApps.getByRole('checkbox', { name: 'Profesor Particular', exact: true }).click();
    await profileApps.getByText('Apps: Profesor Particular', { exact: true }).waitFor();
    await profileApps.locator('input[value="diplomator"]').click();
    await page.waitForFunction(() => document.querySelectorAll('#connected-channels .profile-apps input:checked').length === 2);
    assert.deepEqual(channels[0].apps, ['profesor', 'diplomator']);
    await page.waitForFunction(() => document.activeElement?.value === 'diplomator');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (process.env.EDUCAME_SCREENSHOT_DIR) await page.locator('#connected-channels').screenshot({ path: join(process.env.EDUCAME_SCREENSHOT_DIR, `perfil-${name.split(' ')[0]}.png`) });
    await page.locator('#connections-app').selectOption('diplomator');
    await page.locator('#connected-channels .network-youtube').waitFor();
    await profileApps.locator('input[value="diplomator"]').click();
    await page.locator('#connected-channels .network-youtube').waitFor({ state: 'detached' });
    assert.deepEqual(channels[0].apps, ['profesor']);
    await page.locator('#connections-app').selectOption('ingles');
    assert.equal(await page.locator('#connected-channels .network-youtube').count(), 0);
    await page.locator('#connections-app').selectOption('profesor');
    await page.locator('#connected-channels .network-youtube').waitFor();
    assert.equal(await page.locator('[data-network-icon] svg use').count(), 4);
    const sprite = await page.request.get(base + '/icons.svg');
    assert.match(sprite.headers()['content-type'], /image\/svg\+xml/);
    assert.equal(sprite.status(), 200);
    if (process.env.EDUCAME_SCREENSHOT_DIR) await page.screenshot({ path: join(process.env.EDUCAME_SCREENSHOT_DIR, `conexiones-${name.split(' ')[0]}.png`) });
    await page.getByRole('button', { name: 'Estadísticas', exact: true }).click();
    await page.getByText('Autorizado', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Generadores de vídeo' }).click();
    await page.getByRole('heading', { name: 'Runway' }).waitFor();
    await page.getByRole('link', { name: 'Crear vídeo', exact: true }).click();
    await page.getByLabel('Describe el clip').fill('Un tren de juguete');
    await page.getByRole('button', { name: 'Generar vídeo', exact: true }).click();
    await page.getByRole('link', { name: 'Descargar MP4' }).waitFor();
    assert.equal(clips.length, 1);
    await navigate('Apps');
    await page.locator('[data-app-pick="gadeos"]').click();
    await page.locator('[data-catalog-app="gadeos"]').getByRole('heading', { name: 'GADEOS', exact: true }).waitFor();
    assert.equal(await page.locator('[data-app-pick]').count(), 8);
    const manageUsers = page.locator('[data-catalog-app="gadeos"]').getByRole('link', { name: 'Gestionar usuarios' });
    assert.equal(await manageUsers.getAttribute('href'), '#gestion/gadeos/usuarios');
    await manageUsers.click();
    const backup = page.locator('[data-page="gestion"]').getByRole('link', { name: /Dashboard de respaldo/ });
    await backup.waitFor();
    assert.equal(await backup.getAttribute('href'), 'https://educame.tech/admin-dashboard/');
    await navigate('Apps');
    assert.equal(await page.getByRole('button', { name: 'Crear aplicación', exact: true }).isEnabled(), true);
    await page.getByRole('button', { name: 'Crear aplicación', exact: true }).click();
    await page.locator('#apps-admin-connect').getByLabel('Usuario o correo de administración').waitFor();
    await page.locator('#apps-admin-connect').getByRole('button', { name: 'Cancelar', exact: true }).click();
    await page.getByRole('button', { name: 'Conectar administración', exact: true }).waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(failures, []);
  });
});

for (const [name, engine, viewport] of [
  ['Chromium escritorio', chromium, { width: 1440, height: 950 }],
  ['WebKit móvil', webkit, { width: 390, height: 844 }],
]) describe(name, { concurrency: 1 }, () => {
  test(`Software interesante añade fichas, valida el formulario y conserva Google Vids una vez en ${name}`, { timeout: 40000 }, async t => {
    const directory = await mkdtemp(join(tmpdir(), 'educame-browser-'));
    const server = await listen(t, directory, { codex: { status: async () => ({ ready: true }) } });
    const browser = await engine.launch(name.startsWith('Chromium') ? { channel: 'msedge' } : {}); server.browserForTest = browser;
    const page = await browser.newPage({ viewport }); page.setDefaultTimeout(8000);
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.goto('http://127.0.0.1:' + server.address().port + '/#software');
    const form = page.locator('#software-form'), sheet = page.locator('#software-sheet');
    const pick = toolName => page.locator('.software-card', { hasText: toolName }).click();
    await page.locator('.software-card').first().waitFor();
    // La primera herramienta se abre sola y su dirección se conserva.
    await sheet.getByRole('heading', { name: 'Google Vids', level: 2 }).waitFor();
    assert.equal(new URL(page.url()).hash, '#software/google-vids');
    await page.getByRole('button', { name: 'Añadir herramienta', exact: true }).click();
    await form.getByRole('button', { name: 'Guardar herramienta' }).click();
    assert.match(await form.locator('.form-message').textContent(), /Completa el nombre, el enlace, el resumen, los usos principales/);
    await form.getByLabel('Enlace').fill('javascript:alert(1)');
    await form.getByLabel('Nombre').fill('Herramienta ficticia');
    await form.getByLabel('Resumen breve').fill('Resumen de prueba.');
    await form.getByLabel('Usos principales').fill('Uso uno\nUso dos');
    await form.getByLabel('Categoría (opcional)').fill('Vídeo');
    await form.getByRole('button', { name: 'Guardar herramienta' }).click();
    assert.match(await form.locator('.form-message').textContent(), /https:\/\/ o http:\/\//);
    await form.getByLabel('Enlace').fill('https://ejemplo.test/herramienta');
    await form.getByRole('button', { name: 'Guardar herramienta' }).click();
    await sheet.getByRole('heading', { name: 'Herramienta ficticia', level: 2 }).waitFor();
    assert.match(await sheet.textContent(), /ejemplo\.test · Vídeo/);
    for (const reload of [false, true]) {
      if (reload) { await page.reload(); await page.locator('.software-card').first().waitFor(); }
      assert.equal(await page.locator('.software-card').count(), 2);
      assert.equal(await page.locator('.software-card', { hasText: 'Google Vids' }).count(), 1);
      await pick('Google Vids');
      const link = sheet.getByRole('link', { name: 'Abrir Google Vids en una pestaña nueva' });
      assert.equal(await link.getAttribute('href'), 'https://workspace.google.com/products/vids/');
      assert.equal(await link.getAttribute('target'), '_blank');
      assert.match(await link.getAttribute('rel'), /noopener/);
    }
    // Estado con un clic: pasa a «La uso», se filtra y se conserva al recargar.
    await sheet.getByRole('button', { name: 'La uso', exact: true }).click();
    await page.locator('.software-card', { hasText: 'Google Vids' }).getByText('La uso', { exact: true }).waitFor();
    await page.getByRole('radiogroup', { name: 'Estado de las herramientas' }).getByRole('radio', { name: /^La uso/ }).click();
    assert.equal(await page.locator('.software-card').count(), 1);
    await page.getByRole('radiogroup', { name: 'Estado de las herramientas' }).getByRole('radio', { name: /^Todas/ }).click();
    await page.getByLabel('Buscar herramientas').fill('ficticia');
    assert.equal(await page.locator('.software-card').count(), 1);
    await page.getByLabel('Buscar herramientas').fill('');
    // Editar: corrige el texto de Google Vids y conserva el cambio tras recargar.
    await page.getByRole('button', { name: 'Editar Google Vids', exact: true }).click();
    assert.equal(await form.getByLabel('Nombre').inputValue(), 'Google Vids');
    await form.getByLabel('Resumen breve').fill('Resumen corregido por el propietario.');
    await form.getByRole('button', { name: 'Guardar cambios' }).click();
    await sheet.getByText('Resumen corregido por el propietario.', { exact: true }).waitFor();
    await page.reload(); await page.locator('.software-card').first().waitFor();
    await sheet.getByText('Resumen corregido por el propietario.', { exact: true }).waitFor();
    assert.equal(await page.locator('.software-card', { hasText: 'Google Vids' }).getByText('La uso', { exact: true }).count(), 1);
    // Encargar una prueba deja el encargo escrito en Encargos, sin enviarlo.
    await sheet.getByRole('button', { name: 'Encargar una prueba en Educame', exact: true }).click();
    await page.waitForFunction(() => location.hash === '#chat');
    assert.match(await page.getByLabel('¿Qué quieres hacer?').inputValue(), /^Evalúa Google Vids \(https:\/\/workspace\.google\.com\/products\/vids\/\)/);
    await page.getByLabel('¿Qué quieres hacer?').fill('');
    await page.goto('http://127.0.0.1:' + server.address().port + '/#software/google-vids');
    await sheet.getByRole('heading', { name: 'Google Vids', level: 2 }).waitFor();
    // Borrar: cancelar conserva la ficha; confirmar la elimina y no reaparece al recargar.
    await page.getByRole('button', { name: 'Borrar Google Vids', exact: true }).click();
    await sheet.getByRole('button', { name: 'Cancelar', exact: true }).click();
    assert.equal(await page.locator('.software-card').count(), 2);
    await page.getByRole('button', { name: 'Borrar Google Vids', exact: true }).click();
    assert.match(await sheet.getByRole('alertdialog').textContent(), /Google Vids/);
    await sheet.getByRole('button', { name: 'Sí, borrar', exact: true }).click();
    await page.locator('.software-card', { hasText: 'Google Vids' }).waitFor({ state: 'detached' });
    await sheet.getByRole('heading', { name: 'Herramienta ficticia', level: 2 }).waitFor();
    await page.reload(); await page.locator('.software-card').first().waitFor();
    assert.equal(await page.locator('.software-card').count(), 1);
    assert.equal(await page.locator('.software-card', { hasText: 'Google Vids' }).count(), 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.deepEqual(errors, []);
  });
});
});
