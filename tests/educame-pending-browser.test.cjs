const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { once } = require('node:events');
const { chromium, webkit } = require('./browser-runtime.cjs');
for (const [name, engine, viewport] of [['escritorio',chromium,{width:1440,height:950}],['móvil',webkit,{width:390,height:844}]]) {
  test(`Pendientes agrupa, filtra, completa y edita sin ejecutar encargos en ${name}`, {timeout:60000}, async () => {
    const { createDashboard } = await import('../scripts/educame-dashboard.mjs');
    const { initialPending, claudeExtras } = await import('../scripts/educame-dashboard/pending.mjs');
    const dir = await mkdtemp(join(tmpdir(), 'educame-pending-browser-'));
    let browser, server;
    try {
      server = await createDashboard({directory:dir,apiKey:'',codex:{status:async()=>({ready:false})}});
      server.listen(0,'127.0.0.1'); await once(server,'listening');
      const base = `http://127.0.0.1:${server.address().port}`;
      assert.equal((await fetch(base+'/api/pendientes',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,403);
      browser = await engine.launch(name === 'escritorio' ? { channel: 'msedge' } : {}); const page = await browser.newPage({viewport,reducedMotion:'reduce'});
      await page.goto(base+'/#pendientes');
      const total = initialPending.length + claudeExtras.length;
      const done = claudeExtras.filter(x => x.status === 'done').length;
      await page.getByText(`${done} de ${total} completados`,{exact:true}).waitFor();

      // Grupos por área y pestañas por tipo.
      await page.locator('.pending-group[data-block="B4 · Marketing"]').waitFor();
      await page.locator('#pending-mine').getByText('Crear las apps de desarrollador de redes',{exact:true}).waitFor();
      await page.locator('#pending-tabs').getByRole('button',{name:/^Agentes/}).click();
      await page.locator('#pending-list').getByRole('heading',{name:'Agente QA de juegos'}).waitFor();
      assert.equal(await page.locator('#pending-list .pending-card[data-kind="linea"]').count(), 0, 'la pestaña solo muestra agentes');
      await page.locator('#pending-tabs').getByRole('button',{name:/^Todo/}).click();

      // Plan completo del informe.
      await page.getByText('Plan completo de la fase 2',{exact:true}).click();
      await page.locator('#pending-guide summary').filter({hasText:'Selección de herramientas'}).click();
      await page.locator('#pending-guide').getByRole('link',{name:'Playwright CLI y skills, Microsoft',exact:true}).waitFor();
      await page.getByText('Plan completo de la fase 2',{exact:true}).click();

      // Alta desde el diálogo, con texto que no debe interpretarse como HTML.
      await page.getByRole('button',{name:'Añadir pendiente',exact:true}).click();
      const form = page.locator('#pending-form');
      await form.getByLabel('Título',{exact:true}).fill('Idea de ensayo');
      await form.getByLabel('Detalle',{exact:true}).fill('Referencia personal <script>segura</script>');
      await form.getByLabel('Tipo',{exact:true}).selectOption('idea');
      await form.getByLabel('Área',{exact:true}).selectOption('Ideas');
      await form.getByLabel('Responsable',{exact:true}).selectOption('propietario');
      await form.getByRole('button',{name:'Guardar pendiente',exact:true}).click();
      await page.getByText('Pendiente guardado. No se ha iniciado ningún encargo.',{exact:true}).waitFor();
      await page.locator('#pending-mine').getByText('Idea de ensayo',{exact:true}).waitFor();
      await page.locator('#pending-filters input[type=search]').fill('Idea de ensayo');
      const card = page.locator('#pending-list .pending-card').filter({hasText:'Idea de ensayo'});
      await card.getByText('Referencia personal <script>segura</script>',{exact:true}).waitFor();

      // Completar con un clic: sale de «Por hacer» y aparece en Completados tras recargar.
      await card.getByRole('button',{name:'Marcar hecho: Idea de ensayo'}).click();
      await page.getByText('No hay pendientes con estos filtros.',{exact:true}).waitFor();
      await page.reload();
      await page.locator('#pending-filters select[name=status]').selectOption('done');
      await page.locator('#pending-filters input[type=search]').fill('Idea de ensayo');
      const saved = page.locator('#pending-list .pending-card').filter({hasText:'Idea de ensayo'});
      await saved.getByText('Completado',{exact:true}).waitFor();

      // Editar y reabrir.
      await saved.getByRole('button',{name:'Editar Idea de ensayo'}).click();
      await form.getByLabel('Estado',{exact:true}).selectOption('pending');
      await form.getByRole('button',{name:'Guardar pendiente',exact:true}).click();
      await page.locator('#pending-filters select[name=status]').selectOption('open');
      await page.locator('#pending-list .pending-card').filter({hasText:'Idea de ensayo'}).getByRole('button',{name:'Dejar para después: Idea de ensayo'}).waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      if (process.env.EDUCAME_SCREENSHOT_DIR) await page.screenshot({path:join(process.env.EDUCAME_SCREENSHOT_DIR,`pendientes-${name}.png`),fullPage:true});
    } finally { await browser?.close(); if(server) await new Promise(resolve=>{server.close(resolve);server.closeAllConnections();}); await rm(dir,{recursive:true,force:true,maxRetries:10,retryDelay:100}); }
  });
}
