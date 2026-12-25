const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('./browser-runtime.cjs');

const demo=pathToFileURL(path.resolve(__dirname,'../apps/profesor/index.html')).href;
// Resultado de cada reto, calculado aquí sin mirar la solución del juego. Los de elegir «cuál» van escritos a mano.
const det=(a,b,c,d)=>a*d-b*c;
const results={
 'mercado-monedas':[50-20,100-40,30+20,3*20,100-70,2-1],
 'observatorio-numeros':[3*1000,5*100,30000+4000+200+6,Math.floor(47091/10)%10,Math.max(58210,58120,52810),4*100],
 'feria-porcentajes':[18*.5,20*.25,70*.1,20*.75,50*.2,36-36*.5],
 'ruta-bajo-cero':[-4+7,5-9,-3-5,-6+2,0,Math.max(-2,-5,-7)],
 'boveda-racionales':[1/2+1/4,3/4-1/2,.75,2/3*3/4,Math.max(5/6,3/4,2/3),(1/2)/(1/4)],
 'mercado-porcentajes':[80*.75,120*1.1,18/60*100,3/8,50*1.2,200*.15],
 'torre-radicales':[Math.sqrt(49),Math.sqrt(9/16),Math.sqrt(50),Math.sqrt(2)*Math.sqrt(8),Math.sqrt(81)+Math.sqrt(16),Math.sqrt(72)],
 'pista-movimiento':[100/20,4*15,12/3,10*8,90/2,(0-20)/5],
 'centro-cinematica':[6*5,2*4,3+2*5,.5*2*3**2,40/8,(20-5)/3],
 'camara-matrices':[det(1,2,3,4),det(2,0,0,5),det(3,1,2,1),2+4,det(0,1,1,0),det(4,2,2,1)],
 'observatorio-ondas':[1/5,20/4,2*3,1/.5,12/3,1/10],
 'observatorio-complejos':['−1','3 + 2i','2','−i','2 + i','1'],
};
function number(text){
 const plain=text.replace('−','-').replace('+','').replace(/(\d) (?=\d{3})/g,'$1').replace(',','.');
 const root=plain.match(/^(\d*)√(\d+)$/);if(root)return (root[1]||1)*Math.sqrt(root[2]);
 const fraction=plain.match(/^(\d+)\/(\d+)$/);return fraction?fraction[1]/fraction[2]:parseFloat(plain);
}

async function open(engine,options,viewport){
 const browser=await engine.launch(options),page=await browser.newPage({viewport,reducedMotion:'reduce'}),errors=[];
 page.setDefaultTimeout(10000);page.on('pageerror',error=>errors.push(error.message));
 await page.goto(demo);
 const play=slug=>page.evaluate(slug=>{document.querySelector('#dialog')?.close();runActivity(publicAdvancedGames.find(game=>game.id.endsWith(':'+slug)),'');},slug);
 return {browser,page,errors,play};
}

for(const [name,engine,options] of [['Chromium',chromium,{headless:true,channel:'msedge'}],['WebKit',webkit,{headless:true}]]){
 test(`${name}: las soluciones de los 61 juegos avanzados son correctas y únicas`,{timeout:90000},async()=>{
  const {browser,page,errors}=await open(engine,options,{width:1366,height:768});
  try{
   const {games,problems}=await page.evaluate(()=>{
    const problems=[],challenge=profesorChallengeGames,mini=profesorMiniGames;
    for(const game of publicAdvancedGames)for(const q of game.activity.questions){
     const fail=text=>problems.push(q.id+': '+text);
     try{
      if(!q.explanation)fail('sin explicación');
      if(challenge.types.includes(q.type)){
       const items=challenge.prepare(q,q.id),right=items.map(item=>['cipher','table'].includes(q.type)?item.answer.split('~')[0]:item.answer);
       if(challenge.grade(q.type,items,right)!=='correct')fail('no acepta su solución');
       if(q.type==='cipher'&&items.map(item=>item.letter).join('')!==q.answer)fail('las letras no forman el mensaje');
      }else if(mini.types.includes(q.type)){
       const data=mini.prepare(q,q.id),right=q.type==='bingo'?data.clues.map(clue=>clue.answer):q.type==='mystery'?{answer:q.answer}:q.answer;
       if(mini.grade(q,right,null,data)!=='correct')fail('no acepta su solución');
      }else if(['sentence','timeline'].includes(q.type)){
       if(q.options.join(' → ')!==q.answer)fail('el orden no coincide con la solución');
       if(new Set(q.options).size!==q.options.length)fail('piezas repetidas');
      }else if(q.type==='error'){
       const wrong=q.prompt.match(/«(.+)»/)[1];
       if(wrong.split(q.errorSegment).length!==2||wrong.replace(q.errorSegment,q.correctedSegment)!==q.answer)fail('la corrección no da la solución');
      }else{
       const pairs=q.options.map(row=>row.split('|').map(part=>part.trim()));
       if(pairs.some(pair=>pair.length!==2||!pair[1])||new Set(pairs.map(pair=>pair[0])).size!==pairs.length)fail('parejas incompletas o repetidas');
       if(q.type==='memory'&&new Set(pairs.map(pair=>pair[1])).size!==pairs.length)fail('dos parejas con la misma respuesta');
      }
     }catch(error){fail(error.message);}
    }
    return {problems,games:Object.fromEntries(publicAdvancedGames.map(game=>[game.id.split(':').at(-1),game.activity.questions.map(q=>q.options)]))};
   });
   assert.deepEqual(problems,[]);assert.equal(Object.keys(games).length,61);
   const rows=slug=>games[slug][0].map(row=>row.split('|').map(part=>part.trim()));
   for(const [slug,expected] of Object.entries(results))rows(slug).forEach(([clue,right,...others],i)=>{
    if(typeof expected[i]==='string')return assert.equal(right,expected[i],clue);
    // En la compra de 2 € el resto está en céntimos; se compara en la misma unidad.
    const value=text=>slug==='mercado-monedas'&&i===5&&text.includes('céntimos')?number(text)/100:number(text);
    assert.ok(Math.abs(value(right)-expected[i])<1e-9,`${clue} ${right}`);
    for(const other of others)assert.ok(Math.abs(value(other)-expected[i])>1e-9,`${clue} también admite ${other}`);
   });
   for(const [fraction,factor,right] of rows('cocina-fracciones'))assert.equal(right,fraction.split('/').map(part=>part*factor.slice(1)).join('/'));
   for(const [fraction,column,right] of rows('observatorio-decimales'))assert.ok(Math.abs(number(right)/(column==='Porcentaje'?100:1)-number(fraction))<1e-9,`${fraction} ${right}`);
   for(const [text,right] of rows('tren-decenas')){const [tens,units]=text.match(/\d+/g);assert.equal(Number(right),tens*10+Number(units),text);}
   assert.deepEqual(errors,[]);
  }finally{await browser.close();}
 });

 for(const viewport of [{width:1366,height:768},{width:390,height:844}])test(`${name} ${viewport.width}px: los juegos corregidos aceptan las respuestas válidas y rechazan las demás`,{timeout:90000},async()=>{
  const {browser,page,errors,play}=await open(engine,options,viewport);
  try{
   const field=page.locator('#dialog [data-challenge-answer]'),check=page.locator('#dialog [data-challenge-check]');
   // Primera pista de gramática: «nombre» y «sustantivo» son la misma respuesta.
   for(const slug of ['biblioteca-secreta','agencia-oraciones']){
    await play(slug);const at=slug==='biblioteca-secreta'?0:3,answers=['verbo','sujeto','predicado'];
    for(let i=0;i<at;i++){await field.fill(answers[i]);await check.click();await page.locator('#dialog [data-challenge-next]').click();}
    await field.fill('verbo');await check.click();await page.locator('#dialog .cipher-answer .is-incorrect').waitFor();
    await field.fill('Nombre');await check.click();await page.locator('#dialog .cipher-answer .is-correct').waitFor();
   }
   // Se admite otra forma de escribir el mismo número, pero no otro número.
   await play('observatorio-decimales');
   const values=['0.50','50%','0,3','25 %','0,75','75%','0.20','2 %'];
   for(let i=0;i<values.length;i++)await page.locator(`#dialog [data-challenge-answer="${i}"]`).fill(values[i]);
   await check.click();await page.locator('#dialog td.is-correct').first().waitFor();
   assert.deepEqual(await page.locator('#dialog [data-challenge-answer]').evaluateAll(inputs=>inputs.filter(input=>input.getAttribute('aria-invalid')==='true').map(input=>input.value)),['0,3','2 %']);
   // Registros: los ocho mensajes caben y se corrigen en su canal.
   await play('atlas-registros');
   const rows=await page.evaluate(()=>publicAdvancedGames.find(game=>game.id.endsWith(':atlas-registros')).activity.questions[0].options.map(row=>row.split('|').map(part=>part.trim())));
   for(const [text,target] of rows){
    await page.locator('#dialog .match-bank .match-piece').filter({hasText:text}).click();
    await page.locator('#dialog').getByRole('button',{name:target,exact:true}).click();
   }
   await page.locator('#dialog [data-board-check]').click();
   await page.waitForFunction(()=>document.querySelectorAll('#dialog .match-bucket .match-piece.answer-right').length===8);
   assert.deepEqual(await page.locator('#dialog .match-piece').evaluateAll(pieces=>pieces.filter(piece=>piece.scrollWidth>piece.clientWidth+2||piece.getBoundingClientRect().right>innerWidth).map(piece=>piece.textContent)),[]);
   if(process.env.CAPTURAS)await page.screenshot({path:path.join(process.env.CAPTURAS,`registros-${viewport.width}.png`)});
   // Los sentidos se aceptan con y sin artículo.
   assert.deepEqual(await page.evaluate(()=>publicAdvancedGames.find(game=>game.id.endsWith(':sentidos')).activity.questions.flatMap(q=>['','el ','la ','los '].map(article=>profesorMiniGames.grade(q,{answer:article+q.answer.toLowerCase()})))),
    ['correct','incorrect','correct','incorrect',...Array(4).fill(['correct','correct','incorrect','incorrect']).flat()]);
   assert.deepEqual(errors,[]);
  }finally{await browser.close();}
 });
}
