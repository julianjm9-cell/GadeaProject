const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chromium,webkit}=require('./browser-runtime.cjs');
const {fixture}=require('./cambridge-studio-fixture.cjs');

const card='#englishListeningResume';
async function ready(page){await page.waitForFunction(()=>cambridgeStateETag!==null&&window.EnglishExpansion);}
// Espera a que el servidor de prueba reciba lo último antes de volver a entrar.
async function comeBack(page){await page.evaluate(()=>persist());await page.goto('http://studio.test/cambridge');await ready(page);}
async function expectCard(page,title,detail,action){
 await page.locator(card).waitFor();
 assert.equal(await page.locator(card+' strong').textContent(),title);
 assert.match(await page.locator(card+' small').textContent(),detail);
 assert.equal(await page.locator(card+' button').textContent(),action+' →');
}

for(const [name,engine,options] of [['Chromium',chromium,{headless:true,channel:'msedge'}],['WebKit',webkit,{headless:true}]]){
 for(const [width,height,look] of [[390,844,'original'],[1280,800,'route']]){
  test(`${name} ${width}px (${look}): tras un audio, Inicio propone el siguiente paso`,{timeout:90000},async()=>{
   const browser=await engine.launch(options);
   try{
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'}),errors=[];
    page.setDefaultTimeout(10000);
    page.on('pageerror',error=>errors.push(error.message));
    await fixture(page,{look});
    await page.goto('http://studio.test/cambridge');await ready(page);
    await page.locator('#headerExamLevel').selectOption('B2 First');
    assert.equal(await page.locator(card).isVisible(),false,'sin audios hechos no hay propuesta');

    // Audio breve: corregir, volver a entrar y seguir desde Inicio.
    await page.evaluate(()=>{showTab('examenes');openListeningView('brief');});
    for(const question of await page.locator('.listening-brief-question').all())await question.locator('input').first().check();
    await page.getByRole('button',{name:'Comprobar respuestas'}).click();
    assert.match(await page.locator('.listening-next').textContent(),/Parte 1/);
    await comeBack(page);
    await expectCard(page,'Siguiente paso en Listening',/Parte 1/,'Empezar');
    const fits=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector('#englishListeningResume button').getBoundingClientRect().height>=(innerWidth<=760?43.5:30));
    assert.ok(fits,'la propuesta cabe y se puede tocar');
    await page.locator(card+' button').click();

    // Parte 1 a medias: al volver, continúa con la respuesta marcada.
    await page.getByRole('button',{name:'Empezar práctica →'}).click();
    await page.locator('.listening-answer input').nth(1).check();
    await comeBack(page);
    await expectCard(page,'Listening en curso',/Parte 1.*Quedan 1[45] minutos/,'Continuar');
    await page.locator(card+' button').click();
    await page.locator('.listening-answer input').first().waitFor();
    assert.equal(await page.locator('.listening-answer input').nth(1).isChecked(),true,'conserva la respuesta');

    // Entregar y pasar a la parte 2 desde la corrección.
    await page.evaluate(()=>submitListening(false));
    await page.locator('.listening-next').waitFor();
    await comeBack(page);
    await expectCard(page,'Siguiente paso en Listening',/Parte 2/,'Empezar');
    await page.evaluate(()=>{showTab('examenes');openListeningView('part1');});
    await page.locator('.listening-next button').click();
    await page.getByRole('button',{name:'Empezar parte 2 →'}).click();

    // El tiempo se acaba con la app cerrada: se ofrece la corrección, no «Continuar».
    await page.evaluate(()=>{state.listeningFillRun.expiresAt=Date.now()-1000;clearInterval(listeningFillTimerId);});
    await comeBack(page);
    // La app lo corrige sola en segundo plano. El botón debe seguir llevando a esa corrección.
    await page.waitForFunction(()=>state.listeningFillRun===null);
    await expectCard(page,'Listening sin revisar',/Parte 2.*Se acabó el tiempo/,'Ver corrección');
    await page.locator(card+' button').click();
    await page.getByText(/Tiempo cumplido/).waitFor();
    assert.equal(await page.evaluate(()=>state.listeningFillResults.length),1);

    // Otro nivel tiene su propia propuesta. Con todo hecho pasa a una lección que se abre.
    await page.evaluate(()=>showTab('sesion'));
    await page.locator('#headerExamLevel').selectOption('C1 Advanced');
    assert.equal(await page.locator(card).isVisible(),false,'C1 no hereda la propuesta de B2');
    await page.evaluate(()=>{state.listeningBriefScores[englishExpansion().listening.id]=2;showTab('sesion');});
    await expectCard(page,'Siguiente paso tras Listening',/^Lección · /,'Abrir lección');
    const lesson=(await page.locator(card+' small').textContent()).replace('Lección · ','');
    await page.locator(card+' button').click();
    assert.equal(await page.locator('#b2LessonDetail h2').textContent(),lesson);

    // Sin nada pendiente no queda una tarjeta vacía.
    await page.evaluate(()=>{englishRouteLessons().forEach(item=>{state.b2Progress[item.id]={completed:true};});showTab('sesion');});
    assert.equal(await page.locator(card).isVisible(),false);
    assert.deepEqual(errors,[]);
   }finally{await browser.close();}
  });
 }
}

// Recorre las cinco prácticas de B2 y el cierre con el recorrido integrado.
test('Chromium: la secuencia de B2 avanza hasta el recorrido integrado y después a una lección',{timeout:60000},async()=>{
 const browser=await chromium.launch({headless:true,channel:'msedge'});
 try{
  const page=await browser.newPage();
  await fixture(page);await page.goto('http://studio.test/cambridge');await ready(page);
  await page.locator('#headerExamLevel').selectOption('B2 First');
  const views=[];
  for(const [start,submit] of [['startListening','submitListening'],['startListeningFill','submitListeningFill'],['startListeningMatch','submitListeningMatch'],['startListeningInterview','submitListeningInterview'],['startListeningMock','submitListeningMock']]){
   await page.evaluate(()=>showTab('examenes'));
   await page.evaluate(async([start,submit])=>{window[start]();await window[submit](false);},[start,submit]);
   await page.locator('.listening-next').waitFor();
   views.push(await page.evaluate(()=>{const next=englishListeningNext();return next.view||'lección';}));
   if(submit==='submitListening')await page.evaluate(()=>{state.listeningBriefScores[englishExpansion().listening.id]=3;});
  }
  assert.deepEqual(views,['brief','part3','part4','mock','lección']);
 }finally{await browser.close();}
});
