const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chromium,webkit}=require('./browser-runtime.cjs');
const {fixture}=require('./cambridge-studio-fixture.cjs');

const screens=[
 ['inicio',"if(!document.getElementById('englishTeacherPanel').hidden)toggleEnglishTeacher();showTab('sesion')"],
 ['ruta de juegos',"showTab('juegos');showEnglishGameCatalog(false)"],
 ['catálogo de juegos',"showEnglishGameCatalog(true)"],
 ['temario',"closeEnglishGame();showTab('b2')"],
 ['lección',"openB2Lesson(englishRouteLessons(state.examLevel)[0].id);document.querySelectorAll('#b2LessonDetail details').forEach(item=>item.open=true)"],
 ['práctica',"showTab('entrenar')"],
 ['listening',"openListeningView('hub');showTab('examenes')"],
 ['listening breve',"openListeningView('brief')"],
 ['speaking',"showTab('recitar')"],
 ['writing',"showTab('escrita')"],
 ['biblioteca',"showTab('temas')"],
 ['progreso',"showTab('progreso')"],
 ['perfil',"showTab('perfil')"],
 ['profesor IA',"toggleEnglishTeacher()"],
];

// Texto por debajo de 12 px, controles táctiles por debajo de 44 px, textos cortados y desbordamiento.
function problems(touch){
 const visible=node=>node.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&node.getBoundingClientRect().width>1;
 const name=node=>(node.textContent.trim().replace(/\s+/g,' ').slice(0,30)||node.getAttribute('aria-label')||node.id)+' <'+node.tagName.toLowerCase()+'.'+(node.className?.baseVal??node.className)+'>';
 const found=[];
 for(const node of document.querySelectorAll('body *')){
  if(!visible(node))continue;
  const text=[...node.childNodes].filter(child=>child.nodeType===3).map(child=>child.textContent.trim()).join('');
  const size=parseFloat(getComputedStyle(node).fontSize);
  if(size<12&&(text||node.matches('input,select,textarea')))found.push(`texto de ${size}px: ${name(node)}`);
  for(const pseudo of ['::before','::after']){
   const style=getComputedStyle(node,pseudo);
   if(/[\p{L}\d]/u.test(style.content.replace(/^(none|normal|url\(.*|counter.*)$/,''))&&parseFloat(style.fontSize)<12)found.push(`texto ${pseudo} de ${style.fontSize}: ${name(node)}`);
  }
  if(node.matches('button,select,summary')){
   const box=node.getBoundingClientRect();
   if(touch&&(box.height<43.5||box.width<43.5))found.push(`control de ${Math.round(box.width)}×${Math.round(box.height)}px: ${name(node)}`);
   // Mide el texto y no los adornos, como el brazo de la palanca.
   for(const child of node.matches('select')?[]:node.childNodes){
    if(child.nodeType!==3||!child.textContent.trim())continue;
    const range=document.createRange();range.selectNodeContents(child);const words=range.getBoundingClientRect();
    if(words.left<box.left-1||words.right>box.right+1)found.push(`control cortado: ${name(node)}`);
   }
  }
 }
 const steps=[...document.querySelectorAll('.mission-route small')].map(node=>{const range=document.createRange();range.selectNodeContents(node);return node.offsetWidth>1&&range.getBoundingClientRect();}).filter(box=>box&&box.width);
 if(steps.some((box,index)=>index&&box.left<steps[index-1].right+2&&box.top<steps[index-1].bottom))found.push('nombres de pasos juntos');
 if(document.documentElement.scrollWidth>innerWidth+2)found.push('desbordamiento horizontal');
 return [...new Set(found)];
}

for(const [name,engine,options] of [['Chromium',chromium,{headless:true,channel:'msedge'}],['WebKit',webkit,{headless:true}]]){
 for(const look of ['original','route']){
  test(`${name}: Inglés (${look}) se lee a 12 px y se toca a 44 px`,{timeout:240000},async()=>{
   const browser=await engine.launch(options),failures=[];
   try{
    for(const [width,height] of [[320,700],[390,844],[820,900],[1280,800]]){
     const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'}),errors=[];
     page.on('pageerror',error=>errors.push(error.message));
     await fixture(page,{look});
     await page.goto('http://studio.test/cambridge');
     await page.waitForFunction(()=>cambridgeStateETag!==null&&window.EnglishMissionBoards);
     await page.waitForFunction(look=>(document.documentElement.dataset.studyLook||'original')===look,look);
     const check=async screen=>{for(const problem of await page.evaluate(problems,width<=760))failures.push(`${width}px · ${screen} · ${problem}`);};
     for(const level of ['B2 First','C1 Advanced','C2 Proficiency']){
      await page.locator('#headerExamLevel').selectOption(level);
      for(const [screen,open] of screens){await page.evaluate(open);await check(`${level} ${screen}`);}
      await page.evaluate(()=>toggleEnglishTeacher());
      const games=await page.evaluate(()=>englishRouteGames().map(game=>({id:game.id,stages:game.stages.length})));
      for(const game of games){
       await page.evaluate(id=>openB2Game(id),game.id);
       await check(`${game.id} al empezar`);
       // Un fallo, el acierto y el cierre enseñan textos y botones distintos.
       await page.evaluate(()=>{
        const stage=englishRouteGame(activeB2Game).stages[activeB2Stage];
        if(stage.options)answerB2Game((stage.correct+1)%stage.options.length);
        else{document.getElementById('b2TypedAnswer').value='not the answer';answerB2Game();}
       });
       await check(`${game.id} tras fallar`);
       for(let step=0;step<game.stages;step++){
        await page.evaluate(()=>{
         const stage=englishRouteGame(activeB2Game).stages[activeB2Stage];
         if(!stage.options)document.getElementById('b2TypedAnswer').value=stage.answers[0];
         answerB2Game(stage.correct);
        });
        await check(`${game.id} etapa ${step+1} resuelta`);
        await page.evaluate(()=>nextB2GameStage());
       }
       assert.equal(await page.locator('.mission-finale').count(),1,`${game.id} llega al final`);
       await page.evaluate(()=>document.querySelectorAll('.b2-game-review').forEach(item=>item.open=true));
       await check(`${game.id} final`);
       await page.evaluate(()=>closeEnglishGame());
      }
     }
     assert.deepEqual(errors,[],`${width}px: errores de JavaScript`);
     await page.close();
    }
    assert.deepEqual(failures,[]);
   }finally{await browser.close();}
  });
 }
}

for(const [name,engine,options] of [['Chromium',chromium,{headless:true,channel:'msedge'}],['WebKit',webkit,{headless:true}]]){
 test(name+': una pieza no tiembla con el ratón en su borde inferior',{timeout:60000},async()=>{
  const browser=await engine.launch(options);
  try{
   const page=await browser.newPage({viewport:{width:1280,height:1000},reducedMotion:'reduce'});
   await fixture(page);await page.goto('http://studio.test/cambridge');
   await page.waitForFunction(()=>cambridgeStateETag!==null&&window.EnglishMissionBoards);
   await page.locator('#headerExamLevel').selectOption('B2 First');
   await page.evaluate(()=>openB2Game('forge'));
   const piece=page.locator('.mission-piece').first();await piece.scrollIntoViewIfNeeded();
   const box=await piece.boundingBox();
   await page.mouse.move(box.x+box.width/2,box.y+box.height-2);
   const tops=await piece.evaluate(async node=>{
    const seen=new Set();
    for(let i=0;i<20;i++){await new Promise(requestAnimationFrame);if(i>4)seen.add(Math.round(node.getBoundingClientRect().top));}
    return [...seen];
   });
   assert.equal(tops.length,1,'posiciones: '+tops);
  }finally{await browser.close();}
 });
}
