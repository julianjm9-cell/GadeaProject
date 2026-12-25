const {test}=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,webkit}=require('./browser-runtime.cjs');

const root=path.resolve(__dirname,'../apps/diplomator');
const shared={'/app-notifications.js':'../apps/profesor/app-notifications.js','/assets/app-notifications.css':'../apps/profesor/assets/app-notifications.css'};
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png'};
const topic='El Sahel';
const languages={
 en:{button:'#btnEN',html:'en',title:'The Sahel',generate:/Generate notes/,point:'A fragile region',word:'drought',own:'My own idea about water.',speech:'The Sahel need more cooperation.'},
 fr:{button:'#btnFR',html:'fr',title:'Le Sahel',generate:/Générer/,point:'Une région fragile',word:'sécheresse',own:'Mon idée sur l’eau.',speech:'Le Sahel ont besoin de coopération.'},
};
const correction='SUMMARY\n- Clear answer.\nPRIORITY CORRECTIONS\n- Check the verb agreement.';

// Letra menor de 12 px, contraste bajo, controles pequeños, desbordes y controles tapados.
function problems(mobile){
 const found=[],parse=value=>{const n=(value.match(/[\d.]+/g)||[]).map(Number);return n.length>3?n:[...n,1];};
 const over=(top,under)=>top.slice(0,3).map((v,i)=>v*top[3]+under[i]*(1-top[3]));
 const light=color=>{const [r,g,b]=color.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return .2126*r+.7152*g+.0722*b;};
 const ratio=(a,b)=>{const [x,y]=[light(a),light(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05);};
 // Un degradado cuenta como todos sus colores: manda el peor.
 const backgrounds=node=>{
  const layers=[];
  for(let n=node;n;n=n.parentElement){
   const style=getComputedStyle(n),stops=style.backgroundImage.includes('gradient')?(style.backgroundImage.match(/rgba?\([^)]+\)/g)||[]).map(parse):[];
   if(stops.length)layers.push(stops);
   const color=parse(style.backgroundColor);if(color[3])layers.push([color]);
   if(color[3]===1||stops.length&&stops.every(stop=>stop[3]===1))break;
  }
  return layers.reverse().reduce((bases,stops)=>bases.flatMap(base=>stops.map(stop=>over(stop,base))),[[255,255,255]]);
 };
 for(const node of document.querySelectorAll('body *')){
  if(node.closest('svg,[aria-hidden="true"]')||node.disabled)continue;
  if(!node.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue;
  const box=node.getBoundingClientRect();if(box.width<2||box.height<2)continue;
  const style=getComputedStyle(node),size=parseFloat(style.fontSize),field=node.matches('input:not([type=radio],[type=checkbox],[type=range]),select,textarea');
  const text=(field&&node.value)||[...node.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join('');
  const name=`${node.id?'#'+node.id:'.'+(node.className||node.tagName)} «${(node.getAttribute('aria-label')||text||node.textContent).trim().slice(0,24)}»`;
  if(text&&size<12)found.push(`texto de ${size}px: ${name}`);
  if(text){const front=parse(style.color);for(let n=node;n;n=n.parentElement)front[3]*=+getComputedStyle(n).opacity;const worst=Math.min(...backgrounds(node).map(back=>ratio(over(front,back),back)));if(worst<4.5)found.push(`contraste ${worst.toFixed(1)}: ${name}`);}
  if(mobile&&(field||node.matches('button,summary,[role="button"]'))&&(box.height<43.5||box.width<43.5))found.push(`control de ${Math.round(box.width)}×${Math.round(box.height)}: ${name}`);
  if(mobile&&field&&size<16)found.push(`campo de ${size}px: ${name}`);
  if(box.right>innerWidth+2&&!node.closest('.cat-tabs'))found.push('se sale por la derecha: '+name);
 }
 if(document.documentElement.scrollWidth>innerWidth+2)found.push('desbordamiento horizontal');
 return [...new Set(found)];
}

// Servidor ficticio con memoria: lo guardado vuelve a salir tras recargar.
async function open(engine,options,viewport,lang){
 const browser=await engine.launch(options);
 const words=languages[lang],calls={chat:0,pdf:null},saved={state:{}};
 const reply=(res,data)=>{res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(data));};
 const server=http.createServer(async(req,res)=>{
  const {pathname}=new URL(req.url,'http://localhost');
  if(pathname.startsWith('/api/')){
   let body='';for await(const part of req)body+=part;
   const json=body?JSON.parse(body):{};
   if(pathname==='/api/status')return reply(res,{ok:true,user:{email:'laura@example.test',name:'Laura Ficticia',license_key:'DIPLO-TEST'},limits:{max_vocab:5,profile_chars:420}});
   if(pathname==='/api/state'){if(req.method!=='GET')saved.state=json;return reply(res,req.method==='GET'?saved.state:{ok:true});}
   if(pathname==='/api/diplomator/points-models')return reply(res,{ok:true,models:[]});
   if(pathname==='/api/diplomator/export-pdf'){calls.pdf=json;res.writeHead(200,{'Content-Type':'application/pdf'});return res.end('%PDF-1.4 ficticio');}
   if(pathname==='/api/chat'){
    calls.chat++;
    const points=[1,2,3].map(n=>({title:n===1?words.point:`Idea ${n}`,text:`Texto ficticio ${n} para practicar.`,connection:'Conector ficticio.',datedInfo:[{date:'2024',text:'Dato ficticio.'}]}));
    return reply(res,{ok:true,provider:'prueba',model:'ficticio',content:json.purpose==='points'?JSON.stringify({points,vocabulary:[{word:words.word,def:'sequía',example:'Ejemplo ficticio.'},{word:'aid',def:'ayuda',example:'Otro ejemplo.'}]}):correction});
   }
   return reply(res,{ok:true});
  }
  const file=shared[pathname]?path.resolve(__dirname,shared[pathname]):path.resolve(root,pathname.replace(/^\/apps\/diplomator\/?/,'')||'index.html');
  try{const data=fs.readFileSync(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(data);}
  catch{res.writeHead(404);res.end();}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const mobile=viewport.width<=850;
 const page=await browser.newPage({viewport,hasTouch:mobile,reducedMotion:'reduce'}),errors=[],found=[];
 page.setDefaultTimeout(10000);
 page.on('pageerror',error=>errors.push(error.message));
 page.on('dialog',dialog=>{errors.push('aviso: '+dialog.message());dialog.accept();});
 await page.route(/fonts\.(googleapis|gstatic)\.com/,route=>route.abort());
 const load=async()=>{await page.goto(`http://127.0.0.1:${server.address().port}/apps/diplomator/index.html`);await page.waitForFunction(()=>document.body.dataset.lang);};
 const check=async screen=>{
  // Se mide con las transiciones terminadas.
  await page.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{}))));
  if(process.env.SHOTS)await page.screenshot({path:`${process.env.SHOTS}/${lang}-${viewport.width}-${screen}.png`,fullPage:true});
  for(const problem of await page.evaluate(problems,mobile))found.push(`${screen} · ${problem}`);
 };
 const tab=name=>page.locator(`[data-tab-btn="${name}"]`).click();
 await load();
 return {page,errors,found,calls,saved,words,mobile,load,check,tab,close:async()=>{await browser.close();server.closeAllConnections();server.close();}};
}

for(const [name,engine,options] of [['Chromium',chromium,{headless:true,channel:'msedge'}],['WebKit',webkit,{headless:true}]]){
 for(const viewport of [{width:320,height:640},{width:390,height:844},{width:820,height:1180},{width:1280,height:900}])for(const lang of ['en','fr']){
  test(`${name} ${viewport.width}px ${lang}: una tarea completa, del tema al historial`,{timeout:90000},async()=>{
   const {page,errors,found,calls,saved,words,mobile,load,check,tab,close}=await open(engine,options,viewport,lang);
   try{
    // Los dos idiomas se pueden pulsar y se sabe cuál está puesto.
    await page.locator(words.button).click();
    assert.equal(await page.locator('html').getAttribute('lang'),words.html);
    for(const [id,on] of [['#btnEN',lang==='en'],['#btnFR',lang==='fr']])assert.equal(await page.locator(id).getAttribute('aria-pressed'),String(on));
    await check('inicio');

    await tab('temas');await check('temas');
    await page.locator('#topicSearchInput').fill('Sahel');
    const item=page.locator('#searchResults .topic-item').filter({hasText:words.title}).first();
    await item.waitFor();await check('búsqueda');
    await item.click();
    await page.locator('#sessionTopicLabel').getByText(words.title,{exact:true}).waitFor();
    await check('tema abierto');

    const generate=page.locator('#generateNotesButton');
    assert.match(await generate.textContent(),words.generate);
    await generate.click();
    await page.locator('#airow-2').waitFor();
    assert.match(await generate.textContent(),words.generate,'el botón conserva su idioma tras generar');
    assert.equal(await page.locator('#aititle-0').inputValue(),words.point);
    await check('apuntes');
    await page.locator('#airow-0 .point-actions button').first().click();
    await page.locator('#airow-0.accepted').waitFor();
    await page.locator('#airow-1 .point-actions button').last().click();
    await page.locator('#airow-1.rejected').waitFor();
    await page.locator('.session-vocab-card button').first().click();
    await page.locator('.session-vocab-card button.is-saved').waitFor();
    await page.locator('.manual-note summary').click();
    await page.locator('#manualTitleInput').fill('Agua');await page.locator('#manualInput').fill(words.own);
    await check('punto propio');
    await page.locator('.manual-note .add-point-row button').click();
    await page.locator('.manual-point').waitFor();
    await page.locator('#exportMenuButton').click();await check('apuntes elegidos');
    await page.locator('#exportMenuButton').click();

    // Si se cierra la página, el borrador vuelve con el trabajo hecho.
    await page.waitForFunction(()=>state.currentSession?.savedPoints?.length===2);
    await page.waitForTimeout(100);
    await load();
    await page.locator('#sessionDraft').waitFor();await check('borrador');
    await page.locator('#sessionDraft .session-draft-actions button').first().click();
    await page.locator('#airow-0.accepted').waitFor();
    assert.equal(await page.locator('.manual-point').count(),1);

    await tab('recitar');
    assert.equal(await page.locator('#reciteTopicInput').inputValue(),topic);
    await check('práctica oral');
    await page.locator('#reciteNotes').fill('Plan ficticio');await page.locator('#reciteTranscript').fill(words.speech);
    await page.locator('.recite-bottom-actions > .btn-blue').click();
    await page.getByText('Check the verb agreement.').waitFor();
    await page.locator('#reciteSaveMenuButton').click();await check('corrección');
    await page.locator('#reciteSaveMenuList button').first().click();
    await page.locator('#reciteStatus').waitFor();await check('corrección guardada');

    await tab('sesion');
    await page.locator('#saveCloseSessionButton').click();
    await page.locator('.history-summary').waitFor();
    await check('historial');
    await load();await tab('historial');
    assert.equal(await page.locator('.history-summary').count(),1,'apuntes y práctica comparten entrada');
    const [entry]=saved.state.history;
    assert.deepEqual([entry.topic,entry.lang,entry.points.length,entry.vocab.length,entry.oralPractices.length],[topic,lang,2,1,1]);
    assert.ok(saved.state.completedTopics.includes(topic));
    await page.locator('.history-action-bar button').nth(1).click();
    for(let i=0;i<50&&!calls.pdf;i++)await page.waitForTimeout(50);
    assert.equal(calls.pdf?.points.length,2);
    assert.equal(calls.chat,2);

    await tab('perfil');await check('perfil');
    await page.locator('.profile-actions .btn-outline').first().click();await check('configuración');
    await page.locator('#globalTeacherButton').click();await check('profesor');
    assert.deepEqual(errors,[]);
    assert.deepEqual(found,[]);
   }finally{await close();}
  });
 }
}
