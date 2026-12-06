const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { once } = require('node:events');
const { chromium, webkit } = require('./browser-runtime.cjs');
for (const [name, engine, viewport] of [['escritorio',chromium,{width:1440,height:950}],['móvil',webkit,{width:390,height:844}]]) {
  test(`Pendientes permite acumular, filtrar y completar sin ejecutar encargos en ${name}`, {timeout:60000}, async () => {
    const { createDashboard } = await import('../scripts/educame-dashboard.mjs');
    const dir = await mkdtemp(join(tmpdir(), 'educame-pending-browser-'));
    let browser, server;
    try {
      server = await createDashboard({directory:dir,apiKey:'',codex:{status:async()=>({ready:false})}});
      server.listen(0,'127.0.0.1'); await once(server,'listening');
      const base = `http://127.0.0.1:${server.address().port}`;
      assert.equal((await fetch(base+'/api/pendientes',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,403);
      browser = await engine.launch(name === 'escritorio' ? { channel: 'msedge' } : {}); const page = await browser.newPage({viewport,reducedMotion:'reduce'});
      await page.goto(base+'/#pendientes');
      await page.locator('#pending-list article').nth(24).waitFor();
      await page.getByText('Consultar plan, herramientas y seis meses',{exact:true}).click();
      await page.locator('#pending-guide summary').filter({hasText:'Selección de herramientas'}).click();
      await page.locator('#pending-guide').getByRole('link',{name:'Playwright CLI y skills, Microsoft',exact:true}).waitFor();
      await page.getByText('Consultar plan, herramientas y seis meses',{exact:true}).click();
      await page.getByText('Añadir o editar pendiente',{exact:true}).click();
      const form = page.locator('#pending-form');
      await form.getByLabel('Título',{exact:true}).fill('Idea de ensayo');
      await form.getByLabel('Detalle',{exact:true}).fill('Referencia personal <script>segura</script>');
      await form.getByLabel('Bloque',{exact:true}).selectOption('Ideas');
      await form.getByRole('button',{name:'Guardar pendiente',exact:true}).click();
      await page.getByText('Pendiente guardado. No se ha iniciado ningún encargo.',{exact:true}).waitFor();
      await page.locator('#pending-filters input').fill('Idea de ensayo');
      const card = page.locator('#pending-list article'); await card.getByRole('heading',{name:'Idea de ensayo'}).waitFor();
      await card.getByRole('button',{name:'Editar Idea de ensayo'}).click();
      await form.getByLabel('Estado',{exact:true}).selectOption('done');
      await form.getByRole('button',{name:'Guardar pendiente',exact:true}).click();
      await card.getByText('Completado',{exact:true}).waitFor();
      await page.reload(); await page.locator('#pending-filters input').fill('Idea de ensayo');
      await page.locator('#pending-list article').getByText('Completado',{exact:true}).waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      if (process.env.EDUCAME_SCREENSHOT_DIR) await page.screenshot({path:join(process.env.EDUCAME_SCREENSHOT_DIR,`pendientes-${name}.png`),fullPage:true});
    } finally { await browser?.close(); if(server) await new Promise(resolve=>{server.close(resolve);server.closeAllConnections();}); await rm(dir,{recursive:true,force:true,maxRetries:10,retryDelay:100}); }
  });
}
