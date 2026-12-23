const {test}=require('node:test');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {mkdtemp,rm}=require('node:fs/promises');
const {tmpdir}=require('node:os');
const {join,dirname}=require('node:path');
const {once}=require('node:events');

test('una respuesta conserva encargo y recibo sin depender de un catálogo temporalmente caído',async t=>{
 const {createChat}=await import('../scripts/educame-dashboard/chat.mjs');
 const {openPanelStore}=await import('../scripts/educame-dashboard/store.mjs');
 const {queueEntries}=await import('../scripts/educame-dashboard/queue-view.js');
 const directory=await mkdtemp(join(tmpdir(),'educame-chat-reply-'));
 const store=openPanelStore(directory,{tasks:[],reviews:{},pushes:{},revision:0});
 const id=randomUUID(),answer=randomUUID();let calls=0;
 store.writeOperation('terrace-chat-v1',[{id,state:'question',mode:'auto',provider:'codex',model:'guardado',text:'Añade software interesante',reply:'¿En qué app?'}]);
 const chat=createChat({store,instance:'ensayo',implementation:{},assertIdle(){},readDelivery:async()=>null,runner:{},
  codex:{status:async()=>{throw Error('catálogo no disponible');},models:async()=>{throw Error('catálogo no disponible');},
   coordinate:async input=>{calls++;assert.match(input.text,/Añade software interesante/);assert.match(input.text,/LA TERRAZA/);return{plan:{action:'answer',reply:'Respuesta registrada',tasks:[]}};}}});
 t.after(async()=>{chat.close();await chat.wait();store.close();await rm(directory,{recursive:true,force:true});});
 const body={id:answer,replyTo:id,mode:'auto',provider:'codex',model:'guardado',text:'LA TERRAZA'};
 await chat.send(body);await chat.wait();await chat.send(body);await chat.wait();
 const messages=(await chat.read()).messages;
 assert.equal(messages.length,2);assert.equal(calls,1);assert.equal(messages[0].answeredBy,answer);
 const state={batches:[],board:{pushes:{}},history:[]};
 const rows=queueEntries(state,messages);
 assert.equal(rows.length,1);assert.equal(rows[0].title,'Añade software interesante');assert.equal(rows[0].clarification,'LA TERRAZA');assert.equal(rows[0].status,'completed');
 const failed=queueEntries(state,messages.map(row=>row.id===answer?{...row,state:'error',reply:'Fallo recuperable'}:row));
 assert.equal(failed.length,1);assert.equal(failed[0].status,'attention');assert.equal(failed[0].source.id,answer);
});

test('la cola del chat persiste, conserva el orden y no duplica mensajes al reabrir',async t=>{
 const {createChat}=await import('../scripts/educame-dashboard/chat.mjs');
 const {openPanelStore}=await import('../scripts/educame-dashboard/store.mjs');
 const {OperationError}=await import('../scripts/educame-dashboard/operations.mjs');
 const directory=await mkdtemp(join(tmpdir(),'educame-chat-queue-'));
 let store,chat,busy=true,release;
 const gate=new Promise(resolve=>{release=resolve;});
 const received=[],deliveries=new Map();
 const options={
  codex:{status:async()=>({ready:true}),models:async()=>[{id:'modelo'}],ask:async input=>{
   received.push({kind:'ask',...input});await gate;return{answer:'Respuesta guardada'};
  }},
  runner:{start:async input=>{received.push({kind:'change',...input});const id=input.tasks[0].id;
   deliveries.set(id,{app:'control',draft:{resumen:'Cambio preparado'},implementation:{verified:true,commit:'a'.repeat(40)}});
   return{id:'lote',state:'finished',tasks:input.tasks};}},
  readDelivery:async id=>deliveries.get(id),implementation:{},instance:'ensayo',
  assertIdle(){if(busy)throw new OperationError(409,'Publicación en curso');}
 };
 const open=()=>{store=openPanelStore(directory,{tasks:[],reviews:{},pushes:{},revision:0});chat=createChat({...options,store});};
 t.after(async()=>{release();chat.close();await chat.wait();store.close();assert.equal(dirname(directory),tmpdir());await rm(directory,{recursive:true,force:true});});
 open();
 const ask={id:randomUUID(),mode:'ask',model:'modelo',text:'Primera pregunta'};
 const change={id:randomUUID(),mode:'change',model:'modelo',text:'Segundo encargo'};
 await chat.send(ask);await chat.send(change);await chat.send(ask);
 assert.deepEqual((await chat.read()).messages.map(row=>row.state),['queued','queued']);
 assert.equal(received.length,0);
 chat.close();await chat.wait();store.close();open();
 busy=false;
 await chat.pump();
 assert.equal(received.length,1);
 await chat.send(change);
 assert.equal(received.length,1);
 release();await chat.wait();await chat.pump();await chat.wait();
 const result=await chat.read();
 assert.deepEqual(result.messages.map(row=>row.state),['answer','proposal']);
 assert.deepEqual(received.map(row=>row.kind),['ask','change']);
 assert.match(received[1].tasks[0].contexto,/Respuesta guardada/);
 await chat.send(change);
 assert.equal(received.length,2);
});

test('un bloqueo que aparece al arrancar vuelve a espera y los errores antiguos se reintentan con el mismo id',async t=>{
 const {createChat}=await import('../scripts/educame-dashboard/chat.mjs');
 const {openPanelStore}=await import('../scripts/educame-dashboard/store.mjs');
 const {OperationError}=await import('../scripts/educame-dashboard/operations.mjs');
 const directory=await mkdtemp(join(tmpdir(),'educame-chat-queue-'));
 const store=openPanelStore(directory,{tasks:[],reviews:{},pushes:{},revision:0});
 const request={id:randomUUID(),mode:'change',model:'modelo',text:'Continúa este cambio'};
 store.writeOperation('terrace-chat-v1',[{...request,taskId:'terraza-'+request.id,state:'error',reply:'Hay un lote en marcha.'}]);
 let attempts=0;
 const chat=createChat({store,instance:'ensayo',implementation:{},assertIdle(){},
  codex:{status:async()=>({ready:true}),models:async()=>[{id:'modelo'}]},
  readDelivery:async()=>undefined,
  runner:{start:async input=>{attempts++;assert.equal(input.tasks[0].id,'terraza-'+request.id);throw new OperationError(409,'Hay un lote en marcha.');}}
 });
 t.after(async()=>{chat.close();await chat.wait();store.close();assert.equal(dirname(directory),tmpdir());await rm(directory,{recursive:true,force:true});});
 assert.equal((await chat.read()).messages[0].retryable,true);
 await chat.send(request);await chat.wait();
 assert.equal(store.operation('terrace-chat-v1')[0].state,'queued');
 assert.equal(attempts,1);
});

test('el servidor retoma el chat al terminar otro encargo sin necesitar consultas del navegador',{timeout:15000},async t=>{
 const {createDashboard}=await import('../scripts/educame-dashboard.mjs');
 const directory=await mkdtemp(join(tmpdir(),'educame-chat-queue-'));
 let release,answered;
 const gate=new Promise(resolve=>{release=resolve;});
 const done=new Promise(resolve=>{answered=resolve;});
 const server=await createDashboard({directory,apiKey:'',codex:{status:async()=>({ready:true}),
  models:async()=>[{id:'modelo'}],generate:async()=>{await gate;return{draft:{resumen:'Otro encargo',entrega:'Terminado',comprobaciones:[],pendientes:[]}};},
  ask:async()=>{answered();return{answer:'Ya está libre'};}
 }});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 t.after(async()=>{release();await new Promise(resolve=>server.close(resolve));assert.equal(dirname(directory),tmpdir());await rm(directory,{recursive:true,force:true,maxRetries:5,retryDelay:80});});
 const base='http://127.0.0.1:'+server.address().port;
 const post=(path,body)=>fetch(base+path,{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify(body)});
 assert.equal((await post('/api/encargos',{mode:'real',engine:'codex',tasks:[{id:'otro',app:'control',agente:'codex',encargo:'Otro trabajo'}]})).status,202);
 const response=await post('/api/chat',{id:randomUUID(),mode:'ask',model:'modelo',text:'¿Puedes responder después?'});
 assert.equal(response.status,202);
 assert.equal((await response.json()).messages[0].state,'queued');
 release();
 await done;
 const state=await (await fetch(base+'/api/chat')).json();
 assert.equal(state.messages[0].state,'answer');
});

test('el coordinador retoma un plan guardado sin volver a planificar ni duplicar el encargo', async t => {
 const {createChat}=await import('../scripts/educame-dashboard/chat.mjs');
 const {openPanelStore}=await import('../scripts/educame-dashboard/store.mjs');
 const directory=await mkdtemp(join(tmpdir(),'educame-chat-queue-'));
 let store=openPanelStore(directory,{tasks:[],reviews:{},pushes:{},revision:0}),chat,blocked=true,planned=0;
 const ids=[],deliveries=new Map();
 const options={instance:'ensayo',implementation:{},assertIdle(){},readDelivery:async id=>deliveries.get(id),
  codex:{status:async()=>({ready:true}),models:async()=>[{id:'modelo'}],coordinate:async()=>{planned++;return{plan:{action:'implement',reply:'Preparando',
   tasks:[{app:'ingles',agent:'juegos',request:'Mejora el juego sin borrar contenido',after:null}]}};}},
  runner:{start:async input=>{
   ids.push(input.tasks[0].id);
   if(blocked)throw Object.assign(new Error('Operación en curso'),{status:409});
   const task=input.tasks[0];deliveries.set(task.id,{id:task.id,app:task.app,draft:{resumen:'Terminado'},implementation:{verified:true,commit:'a'.repeat(40)}});
   const batch={id:'guardado',state:'finished',tasks:input.tasks,jobs:{[task.id]:{status:'completado'}}};store.insert(batch);return batch;
  }} };
 chat=createChat({...options,store});
 t.after(async()=>{chat.close();await chat.wait();store.close();assert.equal(dirname(directory),tmpdir());await rm(directory,{recursive:true,force:true});});
 const message={id:randomUUID(),mode:'auto',model:'modelo',text:'Mejora el juego de Inglés'};
 await chat.send(message);await chat.wait();
 assert.equal(store.operation('terrace-chat-v1')[0].state,'queued');
 assert.ok(store.operation('terrace-chat-v1')[0].plan);
 chat.close();await chat.wait();store.close();
 store=openPanelStore(directory,{});blocked=false;chat=createChat({...options,store});
 await chat.pump();await chat.wait();
 const result=await chat.read();
 assert.equal(result.messages[0].state,'proposal');
 assert.equal(planned,1);assert.equal(new Set(ids).size,1);
});

test('las preguntas automáticas se responden aunque otro agente esté implementando', {timeout:15000}, async t => {
 const {createDashboard}=await import('../scripts/educame-dashboard.mjs');
 const directory=await mkdtemp(join(tmpdir(),'educame-chat-queue-'));
 let release;
 const gate=new Promise(resolve=>{release=resolve;});
 const server=await createDashboard({directory,apiKey:'',codex:{
  status:async()=>({ready:true}),models:async()=>[{id:'modelo'}],
  generate:async()=>{await gate;return{draft:{resumen:'Terminado',entrega:'Ensayo',comprobaciones:[],pendientes:[]},usage:{total_tokens:42}};},
  coordinate:async()=>({plan:{action:'answer',reply:'Puedes seguir preguntando.',tasks:[]}})
 }});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 t.after(async()=>{release();await new Promise(resolve=>server.close(resolve));assert.equal(dirname(directory),tmpdir());await rm(directory,{recursive:true,force:true,maxRetries:5,retryDelay:80});});
 const base='http://127.0.0.1:'+server.address().port;
 const get=path=>fetch(base+path).then(response=>response.json());
 const post=(path,body)=>fetch(base+path,{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify(body)});
 await post('/api/encargos',{mode:'real',engine:'codex',tasks:[{id:'trabajando',app:'profesor',agente:'juegos',encargo:'Otro trabajo'}]});
 let panel;
 for(let i=0;i<60;i++){
  panel=await get('/api/panel');if(panel.activeExecutions.length)break;
  await new Promise(resolve=>setTimeout(resolve,25));
 }
 assert.equal(panel.batch.state,'running');
 assert.deepEqual(panel.activeExecutions,[{id:'trabajando',mode:'real',provider:'codex',agentName:panel.batch.tasks[0].agentName}]);
 await post('/api/chat',{id:randomUUID(),model:'modelo',text:'¿Qué es una copia aislada?'});
 for(let i=0;i<60;i++){
  const chat=await get('/api/chat');
  if(chat.messages[0]?.state==='answer')break;
  await new Promise(resolve=>setTimeout(resolve,25));
 }
 assert.equal((await get('/api/chat')).messages[0].reply,'Puedes seguir preguntando.');
 assert.equal((await get('/api/panel')).batch.state,'running');
 release();
 for(let i=0;i<60;i++){
  panel=await get('/api/panel');if(panel.batch.state==='finished')break;
  await new Promise(resolve=>setTimeout(resolve,25));
 }
 assert.deepEqual(panel.activeExecutions,[]);
 assert.deepEqual(panel.executionRecords['real/trabajando'].consumption,{tokens:42,partial:false});
 const { queueEntries } = await import('../scripts/educame-dashboard/queue-view.js');
 assert.equal(queueEntries(panel).find(row => row.id === 'trabajando').status, 'completed');
});

test('el chat actualiza una entrega reparada y publicada sin reenviar agentes ni perder el error anterior', async t => {
 const {createChat}=await import('../scripts/educame-dashboard/chat.mjs');
 const {openPanelStore}=await import('../scripts/educame-dashboard/store.mjs');
 const directory=await mkdtemp(join(tmpdir(),'educame-chat-queue-'));
 const store=openPanelStore(directory,{tasks:[],reviews:{},pushes:{},revision:0});
 const id=randomUUID(),taskId='reparada',commit='a'.repeat(40);let verified=false,calls=0,writes=0;
 store.insert({id:'lote',state:'finished',jobs:{[taskId]:{status:'borrador'}}});
 store.writeOperation('terrace-chat-v1',[{id,taskId,taskIds:[taskId],batchId:'lote',mode:'auto',state:'error',
  text:'Arregla Inglés',reply:'Las pruebas necesitaban atención.',plan:{tasks:[{id:taskId,app:'ingles',encargo:'Arregla Inglés'}]}}]);
 const write=store.writeOperation;store.writeOperation=(...args)=>{writes++;return write(...args);};
 const chat=createChat({store,instance:'ensayo',implementation:{},assertIdle(){},
  readDelivery:async()=>({id:taskId,app:'ingles',draft:{resumen:'Reparado'},implementation:{verified,commit,files:['apps/cambridge/index.html']}}),
  runner:{start:async()=>{calls++;throw Error('No debe reenviar');}},codex:{coordinate:async()=>{calls++;throw Error('No debe consultar');}}});
 t.after(async()=>{chat.close();await chat.wait();store.close();assert.equal(dirname(directory),tmpdir());await rm(directory,{recursive:true,force:true});});
 assert.equal((await chat.read()).messages[0].state,'error');
 verified=true;store.update({id:'lote',state:'finished',jobs:{[taskId]:{status:'completado'}}});
 const repaired=(await chat.read()).messages[0];
 assert.equal(repaired.state,'proposal');assert.equal(repaired.previousError.reply,'Las pruebas necesitaban atención.');
 const board=store.board();store.writeBoard({...board,pushes:{['implementacion/'+taskId]:{commit,integratedRevision:commit}}});
 const published=(await chat.read()).messages[0];
 assert.match(published.reply,/subidos a GitHub/);assert.equal(published.proposals.length,1);
 const before=writes;await chat.read();assert.equal(writes,before,'no reescribe estados idénticos');
 await chat.wait();assert.equal(calls,0);
});
test('Encargos atribuye motor y consumo a sus propios recibos', async () => {
  const { queueEntries } = await import('../scripts/educame-dashboard/queue-view.js');
  const { combinedUsage, executionUsage } = await import('../scripts/educame-dashboard/execution-usage.mjs');
  const tasks = [{ id: 'a', encargo: 'En marcha', agentName: 'Agente asignado' },
    { id: 'b', encargo: 'Histórico' }];
  const state = {
    board: { pushes: { 'implementacion/b': { integratedRevision: 'abc', commit: 'version-publicada' } } }, history: [],
    batches: [{ id: 'lote', mode: 'implementacion', state: 'running', engine: 'claude-local', tasks,
      jobs: { a: { status: 'en curso' }, b: { status: 'completado' } } }],
    activeExecutions: [{ id: 'a', mode: 'implementacion', provider: 'claude-local', agentName: 'Revisión de ensayo' }],
    executionRecords: { 'implementacion/b': { consumption: { tokens: 320, partial: false },
      provider: 'claude-local', agentName: 'Agente histórico', verified: true, commit: 'version-publicada' } },
  };
  const [active, done] = queueEntries(state, [{ id: 'mensaje', batchId: 'lote', provider: 'codex', tokens: 100 }]);
  assert.equal(active.engine, 'claude-local');
  assert.equal(active.agent, 'Revisión de ensayo');
  assert.equal(done.status, 'completed');
  assert.deepEqual(done.consumption, { tokens: 320, partial: false });
  state.executionRecords['implementacion/b'].commit = 'version-pendiente';
  state.batches[0].state = 'finished';
  assert.equal(queueEntries(state).find(row => row.id === 'b').status, 'publishing');
  state.batches[0].state = 'running';
  state.batches[0].jobs.a.status = 'fallido';
  state.activeExecutions[0] = { id: 'a', mode: 'implementacion', provider: 'codex' };
  const [repair] = queueEntries(state);
  assert.equal(repair.status, 'running');
  assert.equal(repair.engine, 'codex');
  assert.equal(repair.agent, undefined);
  const historical = queueEntries({ ...state, batches: [] }, [
    { id: 'sin-lote', text: 'Encargo histórico', state: 'answer', taskIds: ['b'], provider: 'codex' },
    { id: 'cero-antiguo', text: 'Consulta antigua', state: 'answer', tokens: 0 },
    { id: 'cero-verificado', text: 'Consulta nueva', state: 'answer', tokens: 0, consumption: { tokens: 0, partial: false } },
  ]);
  assert.equal(historical.find(row => row.id === 'sin-lote').engine, 'claude-local');
  assert.equal(historical.find(row => row.id === 'sin-lote').agent, 'Agente histórico');
  assert.deepEqual(historical.find(row => row.id === 'sin-lote').consumption, { tokens: 320, partial: false });
  assert.equal(historical.find(row => row.id === 'cero-antiguo').consumption, undefined);
  assert.deepEqual(historical.find(row => row.id === 'cero-verificado').consumption, { tokens: 0, partial: false });
  assert.equal(executionUsage({ limits: { usedPercent: 70 }, usage: { total_tokens: 0 }, quality: { reviewed: true } }), null);
  assert.equal(executionUsage({ usage: { total_tokens: 0, calls: 1 } }), null);
  assert.deepEqual(executionUsage({ usage: { total_tokens: 0, calls: 1, partial: false } }), { tokens: 0, partial: false });
  const weekly = { window: 'weekly', percent: 0.4 };
  assert.deepEqual(executionUsage(combinedUsage({ executionQuota: weekly }, {}, false)), { quotas: [weekly] });
  assert.deepEqual(executionUsage(combinedUsage({ tokens: 10 }, {}, false)), { tokens: 10, partial: true });
});

test('el historial conserva los fallos antiguos con su tarjeta y consumo sin duplicar el recibo', async () => {
  const { queueEntries } = await import('../scripts/educame-dashboard/queue-view.js');
  const batch = (id, jobs, mode = 'real') => ({ id, mode, state: 'finished', engine: 'codex', jobs,
    tasks: Object.keys(jobs).map(task => ({ id: task, encargo: task })) });
  const recent = Array.from({ length: 12 }, (_, index) => batch('reciente-' + index, { ['tarea-' + index]: { status: 'borrador' } }));
  const old = batch('antiguo', { hecho: { status: 'borrador', consumption: { tokens: 7, partial: false } } });
  const failed = batch('antiguo-fallido', { roto: { status: 'fallido' } });
  const state = { board: {}, history: [], batches: [...recent, old, failed] };
  const rows = queueEntries(state, [{ id: 'recibo', batchId: failed.id, text: 'Recibo antiguo', state: 'error', reply: 'No terminó' }]);
  assert.deepEqual(rows.find(row => row.id === 'hecho').consumption, { tokens: 7, partial: false });
  assert.equal(rows.find(row => row.id === 'roto').status, 'attention');
  assert.equal(rows.filter(row => row.id === 'recibo').length, 0);
});

test('Repetir con Claude solo se ofrece sin referencias visuales y conserva Pedir ajuste',async t=>{
 const {renderQueue}=await import('../scripts/educame-dashboard/queue-view.js');
 const previous=global.document;
 global.document={getElementById:()=>({})};
 t.after(()=>{if(previous===undefined)delete global.document;else global.document=previous;});
 const id='a'.repeat(64), ids={attachments:[id]}, previews={attachmentPreviews:[{id,url:'/api/chat/imagenes/'+id}]};
 function render(message={},task,original={}){
  const messages=[{id:'inicio',text:'Revisa',state:'question',answeredBy:'respuesta',...original},
   {id:'respuesta',replyTo:'inicio',text:'Aquí',state:'error',provider:'codex',...message}];
  const batches=[];
  if(task){
   messages[1].batchId='lote';
   batches.push({id:'lote',engine:'codex',tasks:[{id:'t',encargo:'Revisa',...task}],jobs:{t:{status:'fallido'}}});
  }
  const element=(tag,style,text='')=>({dataset:{},children:[],setAttribute(){},
   append(...items){this.children.push(...items);},get childElementCount(){return this.children.length;},
   toString(){return text+this.children.join(' ');}});
  let output;
  const host={querySelectorAll:()=>[],replaceChildren(...cards){output=cards.join(' ');}};
  renderQueue({state:{batches,board:{},history:[]},messages,host,element,button:label=>label,retryWithClaude(){}});
  assert.match(output,/Pedir ajuste/);
  return output;
 }
 for(const output of [render(ids),render(previews),render({},ids),render({},previews),render({},undefined,ids),render({}, {},previews)]){
  assert.doesNotMatch(output,/Repetir con Claude/);
  assert.match(output,/Claude Code.*imágenes/);
 }
 for(const output of [render(),render({attachments:[]},{attachmentPreviews:[]})]){
  assert.match(output,/Repetir con Claude/);
  assert.doesNotMatch(output,/Claude Code.*imágenes/);
 }
});
