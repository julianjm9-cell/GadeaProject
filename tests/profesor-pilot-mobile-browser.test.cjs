const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('./browser-runtime.cjs');

const demo=pathToFileURL(path.resolve(__dirname,'../apps/profesor/index.html')).href;
const phrases=[['She ___ a student.','is'],['We ___ friends.','are'],['I ___ happy.','am']];

// Letra menor de 12 px, controles de menos de 44 px, campos que harían zoom en Safari y desbordes.
function problems(){
 const top=document.querySelector('dialog[open]')||document.body,found=[];
 for(const node of top.querySelectorAll('*')){
  // La vista previa reproduce la partida en pequeño y no es un control del editor.
  if(node.closest('svg,.tile-check,.editor-preview-frame'))continue;
  if(!node.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue;
  const box=node.getBoundingClientRect();if(box.width<2||box.height<2)continue;
  const size=parseFloat(getComputedStyle(node).fontSize),field=node.matches('input:not([type=radio],[type=checkbox],[type=range]),select,textarea');
  const text=[...node.childNodes].filter(child=>child.nodeType===3).map(child=>child.textContent.trim()).join('');
  const name=(node.getAttribute('aria-label')||node.id||node.textContent).trim().slice(0,30);
  if(text&&size<12)found.push(`texto de ${size}px: ${text.slice(0,30)}`);
  if((field||node.matches('button,summary'))&&!node.matches('[data-step]')&&box.height<43.5)found.push(`control de ${Math.round(box.height)}px: ${name}`);
  if(field&&size<16)found.push(`campo de ${size}px: ${name}`);
  if(box.right>innerWidth+2)found.push('se sale por la derecha: '+name);
 }
 if(document.documentElement.scrollWidth>innerWidth+2)found.push('desbordamiento horizontal');
 return [...new Set(found)];
}

async function open(engine,options,viewport){
 const browser=await engine.launch(options),page=await browser.newPage({viewport,hasTouch:true,reducedMotion:'reduce'}),errors=[];
 page.setDefaultTimeout(10000);
 page.on('pageerror',error=>errors.push(error.message));
 page.on('dialog',dialog=>dialog.accept());
 const button=name=>page.getByRole('button',{name,exact:true}),dialog=page.locator('#dialog');
 const check=async screen=>assert.deepEqual(await page.evaluate(problems),[],`${screen} a ${viewport.width}px`);
 const create=async()=>{
  await button('Crear material').click();
  await page.locator('#workshopCourse').selectOption('4.º Primaria');
  await dialog.getByLabel('Asignatura',{exact:true}).selectOption({label:'Inglés'});
  await page.locator('#workshopTopic').fill('Presente de to be');
  await dialog.locator('.basic-family summary').click();
  const tile=dialog.locator('[data-exercise="gaps"]');
  await tile.click();
  for(let i=0;i<3;i++)await tile.locator('[data-step="-1"]').click();
  await check('crear material');
  await button('Generar manual').click();
  await page.locator('#q-0').waitFor();
 };
 await page.goto(demo);
 return {browser,page,errors,button,dialog,check,create};
}

for(const [name,engine,options] of [['Chromium',chromium,{headless:true,channel:'msedge'}],['WebKit',webkit,{headless:true}]]){
 for(const viewport of [{width:320,height:640},{width:390,height:844}]){
  test(`${name} ${viewport.width}px: un docente crea, falla, corrige, guarda y recupera su actividad`,{timeout:90000},async()=>{
   const {browser,page,errors,button,dialog,check,create}=await open(engine,options,viewport);
   try{
    await check('inicio');
    await button('Juegos').click();await check('juegos');
    await create();await check('editor');

    // Si falta algo, el aviso dice qué y la × no lo tapa.
    await button('Guardar y usar ahora').click();
    const notice=page.getByText('Falta rellenar «Enunciado».',{exact:true}).first();
    await notice.waitFor();
    assert.equal(await page.evaluate(()=>{
     const close=document.querySelector('#dialog .close').getBoundingClientRect(),range=document.createRange();
     return [...document.querySelectorAll('#dialog .form-error-summary,#dialog #editorDraftStatus,#dialog .exercise-jump button')].some(node=>{
      range.selectNodeContents(node);
      return [...range.getClientRects()].some(box=>box.width&&box.right>close.left&&box.left<close.right&&box.bottom>close.top&&box.top<close.bottom);
     });
    }),false,'la × tapa un aviso');
    await check('editor con aviso');
    // La vista previa se lee sin ampliar.
    await page.locator('#q-0').fill(phrases[0][0]);
    await page.waitForFunction(()=>{const play=document.querySelector('.editor-preview-play');return play&&new DOMMatrix(getComputedStyle(play).transform).a*17>=11;});

    for(const [i,[prompt,answer]] of phrases.entries()){
     await page.locator('#q-'+i).fill(prompt);await page.locator('#a-'+i).fill(answer);
     if(i<phrases.length-1)await button('Siguiente ejercicio →').click();
    }
    await button('Guardar y usar ahora').click();
    const gap=dialog.getByRole('textbox',{name:/Respuesta del hueco/});
    await page.locator('#r-0').waitFor();
    // El texto de ayuda del hueco se lee entero aunque la respuesta sea corta.
    const help=await gap.evaluate(input=>{
     const style=getComputedStyle(input),pen=document.createElement('canvas').getContext('2d');pen.font=`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
     return {text:pen.measureText(input.placeholder).width,room:input.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)};
    });
    assert.ok(help.text<=help.room+1,'ayuda del hueco cortada: '+JSON.stringify(help));
    await check('partida');
    await gap.fill('are');await button('Comprobar').click();
    await page.locator('#feedback-0.is-incorrect').waitFor();await check('fallo');
    for(const [i,[,answer]] of phrases.entries()){
     await gap.fill(answer);await button('Comprobar').click();
     await page.locator('#feedback-'+i+'.is-correct').waitFor();
     if(i<phrases.length-1)await button('Actividad siguiente').click();
    }
    await button('Terminar').click();await check('confirmación');
    await button('Terminar material').click();
    await dialog.locator('.practice-result').getByText('3/3 correctas',{exact:false}).waitFor();await check('resultado');
    await dialog.getByText('Cerrar',{exact:true}).click();
    assert.equal(await page.locator('.editor-draft-notice').count(),0,'lo guardado no deja un borrador');

    // Al día siguiente: encontrarla y volver a usarla.
    await page.goto(demo);await button('Juegos').click();
    const card=page.locator('.material-hub-card').filter({has:page.getByRole('heading',{name:'Presente de to be',exact:true})});
    await card.waitFor();await check('juegos con la actividad');
    assert.deepEqual(await page.evaluate(()=>state.library.find(item=>item.title==='Presente de to be').activity.questions.map(q=>[q.prompt,q.answer])),phrases);
    await card.locator('.material-open').first().click();
    await check('opciones de uso');
    await card.getByRole('button',{name:'Usar yo',exact:true}).click();
    await page.locator('#r-0').waitFor();
    assert.equal(await page.locator('#r-0').inputValue(),'','se puede repetir desde cero');
    assert.deepEqual(errors,[]);
   }finally{await browser.close();}
  });
 }

 test(name+' 390px: si se cierra la página a medias, Juegos ofrece el borrador',{timeout:60000},async()=>{
  const {browser,page,errors,button,check,create}=await open(engine,options,{width:390,height:844});
  try{
   await button('Juegos').click();await create();
   await page.locator('#q-0').fill(phrases[0][0]);await page.locator('#a-0').fill('is');
   assert.match(await page.locator('#editorDraftStatus').textContent(),/guardado en este dispositivo/,'la demo no promete sincronizar');
   await page.reload();
   const notice=page.locator('.editor-draft-notice');
   await notice.getByText('Presente de to be').waitFor();await check('juegos con borrador');
   // El aviso no sale en los catálogos y vuelve al regresar.
   await button('Públicos').click();assert.equal(await notice.count(),0);
   await button('Mis materiales guardados').click();
   await notice.getByRole('button',{name:'Recuperar'}).click();
   await button('Recuperar borrador').click();
   await page.locator('#q-0').waitFor();
   assert.equal(await page.locator('#q-0').inputValue(),phrases[0][0]);
   assert.equal(await page.locator('#a-0').inputValue(),'is');

   // Cerrar conserva el borrador y descartarlo retira el aviso.
   await page.locator('#dialog .close').click();
   await button('Cerrar y conservar borrador').click();
   await notice.getByRole('button',{name:'Recuperar'}).click();
   await button('Descartar').click();
   await page.getByText('No hay borradores pendientes.').waitFor();
   await page.locator('#dialog .close').click();
   await notice.waitFor({state:'detached'});
   assert.deepEqual(errors,[]);
  }finally{await browser.close();}
 });
}
