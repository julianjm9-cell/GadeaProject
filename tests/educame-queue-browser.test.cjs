const {test}=require('node:test');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {mkdtemp,rm}=require('node:fs/promises');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {chromium,webkit}=require('./browser-runtime.cjs');
for(const [name,engine,viewport] of [['Chromium',chromium,{width:1440,height:1000}],['WebKit',webkit,{width:390,height:844}]]) {
 test(`Responder conserva la petición al fallar el catálogo y la conexión en ${name}`,{timeout:35000},async t=>{
  const {createDashboard}=await import('../scripts/educame-dashboard.mjs');
  const directory=await mkdtemp(join(tmpdir(),'educame-reply-browser-'));
  let catalogueOffline=false,calls=0,release;
  const gate=new Promise(resolve=>{release=resolve;});
  const server=await createDashboard({directory,apiKey:'',codex:{status:async()=>({ready:true}),models:async()=>{if(catalogueOffline)throw Error('Catálogo temporalmente no disponible');return[{id:'ensayo',label:'Modelo de ensayo',recommended:true}];},
   coordinate:async input=>{calls++;if(calls===1)return{plan:{action:'clarify',reply:'¿En qué app quieres la sección?',tasks:[]}};
    assert.match(input.text,/Software interesante/);assert.match(input.text,/LA TERRAZA/);await gate;
    return{plan:{action:'answer',reply:'Aclaración recibida sin duplicados.',tasks:[]},tokens:32};}}});
  server.listen(0,'127.0.0.1');await once(server,'listening');
  // El navegador se cierra antes que el servidor: si sigue consultando el panel, server.close no termina.
  let browser;
  t.after(async()=>{release();await browser?.close();await new Promise(resolve=>{server.close(resolve);server.closeAllConnections();});await rm(directory,{recursive:true,force:true,maxRetries:10,retryDelay:100});});
  browser=await engine.launch(name==='Chromium'?{channel:'msedge'}:{});
  const page=await browser.newPage({viewport,reducedMotion:'reduce'}),base='http://127.0.0.1:'+server.address().port;
  await page.goto(base+'/#chat');await page.waitForFunction(()=>!document.querySelector('#chat-form [type=submit]').disabled);
  await page.getByLabel('¿Qué quieres hacer?').fill('Añade Software interesante');await page.getByRole('button',{name:'Añadir a la cola',exact:true}).click();
  await page.getByRole('button',{name:'Responder',exact:true}).waitFor();catalogueOffline=true;
  await page.getByRole('button',{name:'Responder',exact:true}).click();await page.getByLabel('¿Qué quieres hacer?').fill('LA TERRAZA');
  await page.reload();await page.getByRole('button',{name:'Enviar respuesta',exact:true}).waitFor();
  assert.equal(await page.getByLabel('¿Qué quieres hacer?').inputValue(),'LA TERRAZA');
  await page.waitForFunction(()=>document.querySelector('#chat-model').options.length===0);
  const ids=[];
  await page.route('**/api/chat',async route=>{if(route.request().method()!=='POST')return route.continue();ids.push(route.request().postDataJSON().id);if(ids.length===1){await route.fetch();return route.abort();}return route.continue();});
  await page.getByRole('button',{name:'Enviar respuesta',exact:true}).click();await page.locator('#chat-form [role=alert]').waitFor({state:'visible'});
  await page.getByRole('button',{name:'Enviar respuesta',exact:true}).click();assert.equal(ids.length,2);assert.equal(ids[0],ids[1]);
  const codexChip = page.locator('#codex-quota-chip');
  await codexChip.getByText('Trabajando', { exact: true }).waitFor();
  assert.equal(await codexChip.getAttribute('data-activity'), 'working');
  await page.locator('#claude-code-header-status').getByText('Disponible', { exact: true }).waitFor();
  await page.route('**/api/panel', route => route.fulfill({
    status: 503, json: { error: 'Panel temporalmente no disponible' },
  }), { times: 1 });
  await page.getByText('Panel temporalmente no disponible', { exact: true }).waitFor();
  release();await page.getByText('Aclaración recibida sin duplicados.',{exact:true}).waitFor();
  await codexChip.getByText('Disponible', { exact: true }).waitFor();
  assert.equal(await codexChip.getAttribute('data-activity'), 'available');
  await page.getByText('Consumo · 32 tokens', { exact: true }).waitFor();
  await page.reload();
  await page.getByText('Consumo · 32 tokens', { exact: true }).waitFor();
  assert.equal(calls,2);assert.equal(await page.locator('#chat-messages .order-card').count(),1);
  assert.equal(await page.locator('#chat-messages .order-status').textContent(),'Completado');
  assert.equal(await page.locator('#chat-messages h3').textContent(),'Añade Software interesante');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.screenshot({path:'.educame-agents/encargos-respuesta-'+name.toLowerCase()+'.png',fullPage:true});
 });
 test(`Encargos tiene una entrada, conserva borradores y muestra estados sin publicar a mano en ${name}`,{timeout:35000},async t=>{
  const {createDashboard}=await import('../scripts/educame-dashboard.mjs');
  const directory=await mkdtemp(join(tmpdir(),'educame-queue-browser-'));
  let plans=0;
  const server=await createDashboard({directory,apiKey:'',codex:{status:async()=>({ready:true}),models:async()=>[{id:'ensayo',label:'Modelo de ensayo',recommended:true}],
   coordinate:async()=>{plans++;return {plan:{action:'answer',reply:'Respuesta de ensayo, sin modificar aplicaciones.',tasks:[]},tokens:12};}}});
  server.listen(0,'127.0.0.1');await once(server,'listening');
  let browser;
  t.after(async()=>{await browser?.close();await new Promise(resolve=>{server.close(resolve);server.closeAllConnections();});await rm(directory,{recursive:true,force:true,maxRetries:10,retryDelay:100});});
  browser=await engine.launch(name==='Chromium'?{channel:'msedge'}:{});
  const page=await browser.newPage({viewport}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const submitted=[];let initialDisconnected=false;
  await page.route('**/api/chat',async route=>{if(route.request().method()!=='POST'){if(!initialDisconnected){initialDisconnected=true;return route.abort();}return route.continue();}submitted.push(route.request().postDataJSON().id);if(submitted.length===1){await route.fetch();return route.abort();}return route.continue();});
  const base='http://127.0.0.1:'+server.address().port;
  await page.goto(base+'/#agentes/publicar');
  await page.getByRole('heading',{name:'Encargos',exact:true}).waitFor();
  assert.equal(new URL(page.url()).hash,'#chat');
  await page.waitForFunction(()=>!document.querySelector('#chat-form [type=submit]').disabled);
  assert.equal(await page.locator('#chat-form .form-message').isVisible(),false,'la reconexión borra su aviso sin recargar la página');
  const input=page.getByLabel('¿Qué quieres hacer?');await input.fill('Explícame el sistema de cola de Inglés');
  await page.reload();await page.getByRole('button',{name:'Añadir a la cola',exact:true}).waitFor({state:'visible'});
  await page.waitForFunction(()=>!document.querySelector('#chat-form [type=submit]').disabled);
  assert.equal(await input.inputValue(),'Explícame el sistema de cola de Inglés');
  await page.getByRole('button',{name:'Añadir a la cola',exact:true}).click();
  await page.locator('#chat-form [role=alert]').waitFor({state:'visible'});
  await page.getByRole('button',{name:'Añadir a la cola',exact:true}).click();
  assert.equal(submitted.length,2);assert.equal(submitted[0],submitted[1],'el reintento usa el mismo recibo');
  await page.getByText('Respuesta de ensayo, sin modificar aplicaciones.',{exact:true}).waitFor();
  assert.equal(await page.locator('#chat-messages .order-card').count(),1);assert.equal(plans,1);
  await page.getByRole('button',{name:'Gestionar agentes',exact:true}).click();
  await page.locator('#agent-editor').waitFor({state:'visible'});
  await page.locator('#close-agent-editor').click();
  assert.equal(await page.getByRole('button',{name:'Subir',exact:true}).count(),0);
  assert.equal(await page.getByRole('link',{name:'Ver en local',exact:true}).count(),0);
  assert.equal(await page.locator('#terrace-navigation a[href="#agentes"]').count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  if(name==='Chromium') await page.screenshot({path:'.educame-agents/encargos-cola-escritorio.png',fullPage:true});
  else await page.screenshot({path:'.educame-agents/encargos-cola-movil.png',fullPage:true});
  assert.deepEqual(errors,[]);
 });
}
