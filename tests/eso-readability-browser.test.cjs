const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('./browser-runtime.cjs');
const {fixture,root}=require('./cambridge-studio-fixture.cjs');

const screens=[
 ['inicio',"showView('home')"],
 ['plan de hoy','setSessionDuration(30)'],
 ['asignaturas',"openLibrary('subjects')"],
 ['matemáticas',"openModule('matematicas');toggleSubjectTopic('mat-numeros')"],
 ['tests',"openModule('matematicas');setTab('test')"],
 ['test abierto',"startTopicTest(testCards(moduleById('matematicas'))[1].id)"],
 ['lección',"openModule('matematicas');openTopic('mat-numeros');openLesson(0);document.querySelectorAll('#viewer details').forEach(item=>item.open=true)"],
 ['exámenes',"openModule('exam')"],
 ['practicar',"setTab('practicar')"],
 ['corregir',"setTab('correccion')"],
 ['progreso',"showView('progress');setNextProgressTab('stats')"],
 ['juegos','openGames()'],
 ['juego rápido',"startGame('mat-numeros','quiz');chooseGameAnswer(0)"],
 ['parejas',"openGames();startGame('ing-reading','pairs')"],
 ['misión de inglés',"openGames();startGame('ing-reading','quest')"],
 ['misión de geografía',"openGames();startGame('geo-mapas','quest')"],
 ['perfil',"showView('home');toggleProfile(true)"],
];

// Texto por debajo de 12 px, botones por debajo de 44 px de alto y textos que se salen de su pestaña.
function problems(touch){
 const visible=node=>node.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&node.getBoundingClientRect().width>1;
 const found=[];
 for(const node of document.querySelectorAll('.app *')){
  if(!visible(node))continue;
  const text=[...node.childNodes].filter(child=>child.nodeType===3).map(child=>child.textContent.trim()).join('');
  const size=parseFloat(getComputedStyle(node).fontSize);
  if(text&&size<12)found.push(`texto de ${size}px: ${text.slice(0,30)}`);
  if(touch&&node.matches('button,select,summary,.eso-external-game')){
   const height=node.getBoundingClientRect().height;
   if(height<43.5)found.push(`control de ${Math.round(height)}px: ${node.textContent.trim().slice(0,30)||node.getAttribute('aria-label')}`);
  }
 }
 const tabs=[...document.querySelectorAll('.screen-nav button')];
 for(const tab of tabs)if(tab.scrollWidth>tab.clientWidth+1)found.push('pestaña cortada: '+tab.textContent);
 if(document.documentElement.scrollWidth>innerWidth+2)found.push('desbordamiento horizontal');
 return [...new Set(found)];
}

for(const [name,engine,options] of [['Chromium',chromium,{headless:true,channel:'msedge'}],['WebKit',webkit,{headless:true}]]){
 test(name+': ESO se lee a 12 px, se toca a 44 px y no tapa las pestañas',{timeout:120000},async()=>{
  const browser=await engine.launch(options);
  try{
   for(const [width,height] of [[320,700],[390,844],[820,900],[1280,800]]){
    const page=await browser.newPage({viewport:{width,height}}),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await fixture(page);
    await page.goto('http://studio.test/eso-adultos');
    await page.waitForFunction(()=>typeof openModule==='function'&&!document.querySelector('#navHome').disabled);
    for(const [screen,open] of screens){
     await page.evaluate(open);
     assert.deepEqual(await page.evaluate(problems,width<=760),[],`${screen} a ${width}px`);
    }
    await page.evaluate(()=>toggleProfile(false));
    for(const id of ['lengua','ingles','geografia','historia','matematicas','ciencias']){
     await page.evaluate(module=>openModule(module),id);
     const gap=await page.evaluate(()=>document.querySelector('.subject-catalog .subject-next').getBoundingClientRect().top-document.querySelector('.workspace-head').getBoundingClientRect().bottom);
     assert.ok(gap>=0,`${id} a ${width}px: «Empieza por aquí» pisa la cabecera`);
    }
    await page.locator('#tabs').getByRole('button',{name:'Tests'}).click();
    await page.locator('.test-library').waitFor();
    assert.deepEqual(errors,[],`${width}px: errores de JavaScript`);
    await page.close();
   }
  }finally{await browser.close();}
 });

 test(name+': la demo sin servidor no enseña un botón de avisos vacío',{timeout:60000},async()=>{
  const browser=await engine.launch(options);
  try{
   const page=await browser.newPage({viewport:{width:390,height:844}});
   await page.goto(pathToFileURL(path.join(root,'apps/e25/index.html')).href+'?demo=1');
   await page.waitForFunction(()=>typeof openLibrary==='function');
   assert.equal(await page.locator('[data-app-notifications]').isVisible(),false);
   assert.equal(await page.locator('#profileButton').isVisible(),true);
   await fixture(page);
   await page.goto('http://studio.test/eso-adultos');
   await page.locator('[data-app-notifications] svg').waitFor();
  }finally{await browser.close();}
 });
}
