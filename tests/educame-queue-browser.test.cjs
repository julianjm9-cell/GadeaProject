const {test}=require('node:test');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {mkdtemp,rm}=require('node:fs/promises');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {chromium,webkit}=require('./browser-runtime.cjs');
for(const [name,engine,viewport] of [['Chromium',chromium,{width:1440,height:1000}],['WebKit',webkit,{width:375,height:844}]]) {
 test(`Encargos conserva la espera y permite retomar la misma copia tras otra pausa en ${name}`,{timeout:45000},async t=>{
  const {createDashboard}=await import('../scripts/educame-dashboard.mjs');
  const directory=await mkdtemp(join(tmpdir(),'educame-resume-'));
  const server=await createDashboard({directory,apiKey:'',codex:{status:async()=>({ready:true}),models:async()=>[{id:'ensayo',label:'Ensayo'}]}});
  server.listen(0,'127.0.0.1');await once(server,'listening');
  let browser;
  t.after(async()=>{
   try {await browser?.close();}
   finally {
    await new Promise(resolve=>server.close(resolve));
    await rm(directory,{recursive:true,force:true,maxRetries:10,retryDelay:100});
   }
  });
  browser=await engine.launch(name==='Chromium'?{channel:'msedge'}:{});
  const page=await browser.newPage({viewport,reducedMotion:'reduce',isMobile:name==='WebKit',hasTouch:name==='WebKit'});
  const base='http://127.0.0.1:'+server.address().port;
  const panel=await fetch(base+'/api/panel').then(r=>r.json());
  const batch={id:'pausa',state:'paused',mode:'implementacion',engine:'codex',tasks:[{id:'uno',encargo:'Revisar el catálogo',app:'control'}],jobs:{uno:{status:'pendiente'}}};
  const pilot={tasks:{},questions:{},resumed:{},resumeWait:{pausa:{message:'Claude sin conexión.'}}};
  const requests=[];
  await page.route('**/api/panel',route=>route.fulfill({json:{...panel,batches:[batch],autopilot:pilot}}));
  await page.route('**/api/encargos/retomar',route=>{
   requests.push(route.request().postDataJSON());
   batch.state='running';batch.jobs.uno.status='en curso';
   return route.fulfill({json:batch});
  });
  await page.goto(base+'/#chat');
  const row=page.locator('#chat-messages [data-order-id="uno"]');
  await row.getByText(/Claude sin conexión/).waitFor();
  const resume=row.getByRole('button',{name:'Retomar',exact:true});
  assert.equal(await resume.count(),0);
  pilot.resumed.pausa='2026-12-24T00:00:00Z';delete pilot.resumeWait.pausa;
  await page.reload();
  await resume.click();
  await row.getByText(/implementando/).waitFor({timeout:8000});
  assert.deepEqual(requests,[{id:'pausa'}]);
  assert.equal(await resume.count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 });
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
  let browser;
  t.after(async()=>{
   release();
   try { await browser?.close(); }
   finally {
    await new Promise(resolve=>server.close(resolve));
    await rm(directory,{recursive:true,force:true,maxRetries:10,retryDelay:100});
   }
  });
  browser=await engine.launch(name==='Chromium'?{channel:'msedge'}:{});
  const page=await browser.newPage({viewport,reducedMotion:'reduce',isMobile:name==='WebKit',hasTouch:name==='WebKit'}),base='http://127.0.0.1:'+server.address().port;
  await page.route('**/api/claude-code/estado',route=>route.fulfill({json:{ready:true,message:'Claude ficticio disponible'}}));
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
  await Promise.all([
   page.waitForResponse(response=>response.url()===base+'/api/chat'&&response.request().method()==='POST'),
   page.getByRole('button',{name:'Enviar respuesta',exact:true}).click(),
  ]);
  assert.equal(ids.length,2);assert.equal(ids[0],ids[1]);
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
 });
 test(`Encargos envía con motor y modelo, se recupera del catálogo vacío y conserva el foco con Tab en ${name}`,{timeout:35000},async t=>{
  const {createDashboard}=await import('../scripts/educame-dashboard.mjs');
  const directory=await mkdtemp(join(tmpdir(),'educame-queue-browser-'));
  let plans=0;
  const server=await createDashboard({directory,apiKey:'',codex:{status:async()=>({ready:true}),models:async()=>[{id:'ensayo',label:'Modelo de ensayo',recommended:true},{id:'habitual',label:'Modelo habitual'}],
   coordinate:async()=>{plans++;return {plan:{action:'answer',reply:'Respuesta de ensayo, sin modificar aplicaciones.',tasks:[]},tokens:12};}}});
  server.listen(0,'127.0.0.1');await once(server,'listening');
  let browser;
  t.after(async()=>{
   try { await browser?.close(); }
   finally {
    await new Promise(resolve=>server.close(resolve));
    await rm(directory,{recursive:true,force:true,maxRetries:10,retryDelay:100});
   }
  });
  browser=await engine.launch(name==='Chromium'?{channel:'msedge'}:{});
  const page=await browser.newPage({viewport,reducedMotion:'reduce',isMobile:name==='WebKit',hasTouch:name==='WebKit'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const requests=[];
  let initialDisconnected=false;
  await page.route('**/api/chat',async route=>{
   if(route.request().method()!=='POST'){
    if(initialDisconnected)return route.continue();
    initialDisconnected=true;
    return route.abort();
   }
   const body=route.request().postDataJSON();
   requests.push(body);
   if(requests.length===1){
    await route.fetch();
    return route.abort();
   }
   // Codex usa el coordinador ficticio del servidor. Claude se simula en HTTP.
   if(body.provider==='claude-local')return route.fulfill({status:202,json:{messages:[]}});
   return route.continue();
  });
  await page.route(url => url.pathname === '/api/chat/modelos' && url.searchParams.get('provider') === 'claude-local',
    route => route.fulfill({json:{ready:true,models:[{id:'sonnet',label:'Sonnet',recommended:true},{id:'opus',label:'Opus'}]}}));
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
  await Promise.all([
   page.waitForResponse(response=>response.url()===base+'/api/chat'&&response.request().method()==='POST'),
   page.getByRole('button',{name:'Añadir a la cola',exact:true}).click(),
  ]);
  assert.equal(requests.length,2);assert.equal(requests[0].id,requests[1].id,'el reintento usa el mismo recibo');
  await page.getByText('Respuesta de ensayo, sin modificar aplicaciones.',{exact:true}).waitFor();
  assert.equal(await page.locator('#chat-messages .order-card').count(),1);assert.equal(plans,1);
  assert.equal(requests[0].provider,'codex');assert.equal(requests[0].model,'ensayo');assert.equal(requests[0].explicitEngine,undefined);
  const orderProvider=page.getByLabel('Motor del encargo'),orderModel=page.getByLabel('Modelo del encargo');
  assert.equal(await orderProvider.inputValue(),'');
  assert.equal(await orderModel.inputValue(),'');
  await orderProvider.selectOption('claude-local');await orderModel.selectOption('opus');
  await orderProvider.selectOption('codex');await orderModel.locator('option[value="ensayo"]').waitFor({state:'attached'});
  assert.equal(await orderModel.inputValue(),'');
  const codexCatalog = '**/api/chat/modelos?provider=codex&actualizar=1';
  await page.route(codexCatalog, route => route.fulfill({ json: { ready: true, models: [], message: 'Catálogo de ensayo no disponible' } }));
  await page.getByText('Motor y modelo',{exact:true}).click();
  const refreshModels = page.getByRole('button',{name:'Actualizar modelos',exact:true});
  await input.fill('Encargo de ensayo para Claude');
  await refreshModels.click();
  await page.locator('#order-model-status').filter({hasText:'Catálogo de ensayo no disponible'}).waitFor();
  assert.deepEqual(await orderModel.locator('option').allTextContents(),['Predeterminado']);
  assert.equal(await orderModel.isDisabled(),true);
  const send = page.getByRole('button',{name:'Añadir a la cola',exact:true});
  assert.equal(await send.isDisabled(),true);
  assert.equal(await input.inputValue(),'Encargo de ensayo para Claude');
  assert.equal(requests.length,2);
  await page.waitForFunction(() => !document.querySelector('#chat-refresh-models').disabled &&
    document.querySelector('#chat-model').options.length === 0);
  await orderProvider.selectOption('claude-local');
  await orderModel.locator('option[value="sonnet"]').waitFor({state:'attached'});
  assert.equal(await orderModel.inputValue(),'');
  await send.click();
  await page.waitForFunction(()=>document.querySelector('#chat-form textarea').value==='');
  assert.equal(requests[2].provider,'claude-local');assert.equal(requests[2].model,'sonnet');assert.equal(requests[2].explicitEngine,true);
  await page.unroute(codexCatalog);
  await refreshModels.click();
  await page.locator('#chat-model option[value="habitual"]').waitFor({state:'attached'});
  assert.equal(await page.evaluate(()=>localStorage.getItem('terrace-chat-provider')),null);
  await orderProvider.selectOption('codex');
  await orderModel.locator('option[value="habitual"]').waitFor({state:'attached'});
  await page.locator('#chat-model').selectOption('habitual');
  await input.focus();
  await page.keyboard.press('Tab');
  const hasVisibleFocus = el => {
    const style = getComputedStyle(el);
    return el === document.activeElement && el.matches(':focus-visible') &&
      style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2;
  };
  assert.equal(await orderProvider.evaluate(hasVisibleFocus),true);
  await page.keyboard.press('Tab');
  assert.equal(await orderModel.evaluate(hasVisibleFocus),true);
  await page.keyboard.press('Shift+Tab');
  assert.equal(await orderProvider.evaluate(hasVisibleFocus),true);
  const motorBox = await orderProvider.boundingBox(), modelBox = await orderModel.boundingBox();
  assert.ok(motorBox && modelBox);
  assert.ok([motorBox, modelBox].every(box => box.x >= 0 && box.x + box.width <= viewport.width + 1));
  if (viewport.width <= 620) assert.ok(modelBox.y >= motorBox.y + motorBox.height);
  else assert.ok(modelBox.x >= motorBox.x + motorBox.width);
  await input.fill('Encargo de ensayo para Codex');await page.getByRole('button',{name:'Añadir a la cola',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('#chat-form textarea').value==='');
  assert.equal(requests[3].provider,'codex');assert.equal(requests[3].model,'habitual');assert.equal(requests[3].explicitEngine,true);
  assert.equal(await page.locator('#chat-model').inputValue(),'habitual');
  await orderProvider.selectOption('claude-local');await orderModel.selectOption('opus');
  await input.fill('Encargo de ensayo con Opus');await page.getByRole('button',{name:'Añadir a la cola',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('#chat-form textarea').value==='');
  assert.equal(requests[4].provider,'claude-local');assert.equal(requests[4].model,'opus');
  assert.equal(await page.locator('#chat-model').inputValue(),'habitual');
  assert.equal(await orderProvider.inputValue(),'');
  assert.equal(await orderModel.inputValue(),'');
  await input.fill('Encargo de ensayo con las opciones habituales');
  await send.click();
  await page.waitForFunction(()=>document.querySelector('#chat-form textarea').value==='');
  assert.equal(requests[5].provider,'codex');
  assert.equal(requests[5].model,'habitual');
  assert.equal(requests[5].explicitEngine,undefined);
  await page.getByRole('button',{name:'Gestionar agentes',exact:true}).click();
  await page.locator('#agent-editor').waitFor({state:'visible'});
  await page.locator('#close-agent-editor').click();
  assert.equal(await page.getByRole('button',{name:'Subir',exact:true}).count(),0);
  assert.equal(await page.getByRole('link',{name:'Ver en local',exact:true}).count(),0);
  assert.equal(await page.locator('#terrace-navigation a[href="#agentes"]').count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
 });
}
