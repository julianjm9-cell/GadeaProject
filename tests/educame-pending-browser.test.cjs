const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { once } = require('node:events');
const { chromium, webkit } = require('./browser-runtime.cjs');
for (const [name, engine, viewport] of [['escritorio',chromium,{width:1440,height:950}],['móvil',webkit,{width:390,height:844}]]) {
  test(`Pendientes guía paso a paso, abre áreas, completa y edita sin ejecutar encargos en ${name}`, {timeout:60000}, async () => {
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
      await page.getByText(`${done} de ${total} pasos hechos`,{exact:true}).waitFor();

      // Un solo paso del propietario a la vez, el más importante primero.
      const step = page.locator('#pending-step');
      const firstTitle = await step.locator('h2').textContent();
      const mine = claudeExtras.filter(x => x.owner === 'propietario' && x.status === 'pending');
      assert.ok(mine.filter(x => x.priority === 'alta').some(x => x.title === firstTitle), 'empieza por un paso de prioridad alta');
      await step.getByText(`· 1 de ${mine.length}`,{exact:true}).waitFor();
      await step.getByRole('button',{name:'Ver otro paso'}).click();
      await step.getByText(`· 2 de ${mine.length}`,{exact:true}).waitFor();
      assert.ok(await page.locator('#pending-factory-list li').count() >= 1, 'muestra lo que preparan los agentes');

      // Áreas cerradas por defecto; se abre una y se agrupa por etapas.
      assert.equal(await page.locator('#pending-list').isHidden(), true);
      const marketing = page.locator('.pending-area[data-block="B4 · Marketing"]');
      await marketing.click();
      assert.equal(await marketing.getAttribute('aria-pressed'), 'true');
      const panel = page.locator('#pending-list');
      await panel.getByRole('heading',{name:'Darte a conocer'}).waitFor();
      await panel.locator('.stage-now').getByText('Crear las apps de desarrollador de redes',{exact:true}).waitFor();
      await panel.locator('.stage-done > summary').getByText('Hecho (1)',{exact:true}).waitFor();
      await page.locator('.pending-area[data-block="B1 · Herramientas y memoria"]').click();
      assert.equal(await marketing.getAttribute('aria-pressed'), 'false', 'solo un área abierta');
      await panel.getByText('Conectar el plugin de GitHub',{exact:true}).waitFor();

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

      // Buscar, desplegar el detalle y completar con el círculo.
      await page.getByText('Buscar en todos los pendientes',{exact:true}).click();
      await page.locator('#pending-filters input[type=search]').fill('Idea de ensayo');
      const results = page.locator('#pending-search-results');
      const row = results.locator('.pending-row').filter({hasText:'Idea de ensayo'});
      await row.getByText('Te toca',{exact:true}).waitFor();
      await row.locator('summary').click();
      await row.getByText('Referencia personal <script>segura</script>',{exact:true}).waitFor();
      await row.getByRole('button',{name:'Marcar hecho: Idea de ensayo'}).click();
      await page.getByText('¡Hecho! «Idea de ensayo» completado.',{exact:true}).waitFor();
      await page.getByText(`${done + 1} de ${total + 1} pasos hechos`,{exact:true}).waitFor();

      // Tras recargar sigue completada; se edita y se reabre.
      await page.reload();
      await page.getByText('Buscar en todos los pendientes',{exact:true}).click();
      await page.locator('#pending-filters select[name=status]').selectOption('done');
      await page.locator('#pending-filters input[type=search]').fill('Idea de ensayo');
      const saved = results.locator('.pending-row[data-status="done"]').filter({hasText:'Idea de ensayo'});
      await saved.locator('summary').click();
      await saved.getByRole('button',{name:'Editar Idea de ensayo'}).click();
      await form.getByLabel('Estado',{exact:true}).selectOption('pending');
      await form.getByRole('button',{name:'Guardar pendiente',exact:true}).click();
      await page.locator('#pending-filters select[name=status]').selectOption('pending');
      await results.locator('.pending-row[data-status="pending"]').filter({hasText:'Idea de ensayo'}).waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      if (process.env.EDUCAME_SCREENSHOT_DIR) await page.screenshot({path:join(process.env.EDUCAME_SCREENSHOT_DIR,`pendientes-${name}.png`),fullPage:true});
    } finally { await browser?.close(); if(server) await new Promise(resolve=>{server.close(resolve);server.closeAllConnections();}); await rm(dir,{recursive:true,force:true,maxRetries:10,retryDelay:100}); }
  });
}
