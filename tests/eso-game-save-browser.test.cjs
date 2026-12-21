const {test} = require('node:test');
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('./browser-runtime.cjs');

test('Números y operaciones practica cálculos sin modificar las preguntas de la lección', () => {
  const {topicQuiz} = require('../apps/e25/assets/eso-games.js');
  const original = Object.freeze([['Pregunta anterior', ['A','B'], 0, 'Explicación']]);
  const unit = Object.freeze({questions:original});
  const questions = topicQuiz({id:'mat-numeros'}, {id:'matematicas'}, {'mat-numeros':unit});
  assert.deepEqual(questions.map(q => q.choices[q.correct]), ['5 °C','45 minutos','4,50 €','13 €']);
  for (const q of questions) {
    assert.ok(q.explanation.includes(q.choices[q.correct]));
    assert.equal(new Set(q.choices).size, 3);
  }
  assert.equal(unit.questions,original);
});

test('un juego solo confirma el guardado tras respuesta del servidor y permite reintentar', async () => {
  const browser = await chromium.launch({headless:true, channel:'msedge'});
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(resolve(__dirname, '../apps/e25/index.html')).href + '?demo=1');
    await page.waitForFunction(() => typeof startGame === 'function' && typeof EsoAdultGames !== 'undefined');
    await page.evaluate(() => {
      saveState = () => new Promise(done => { window.finishGameSave = done; });
      grantGamificationReward = async () => ({});
      startGame('mat-numeros', 'quiz');
      const module = MODULES.find(item => item.id === 'matematicas');
      const topic = module.tasks.find(item => item.id === 'mat-numeros');
      const questions = EsoAdultGames.topicQuiz(topic, module, MODEL_UNITS);
      for (const question of questions) {
        chooseGameAnswer(question.correct);
        nextGameRound();
      }
    });
    assert.match(await page.locator('.eso-game-result').innerText(), /Guardando tu resultado/);
    await page.evaluate(() => finishGameSave(false));
    await page.getByRole('button', {name:'Reintentar guardado'}).waitFor();
    assert.doesNotMatch(await page.locator('.eso-game-result').innerText(), /resultado está guardado/);
    await page.getByRole('button', {name:'Reintentar guardado'}).click();
    await page.evaluate(() => finishGameSave(true));
    await page.getByText('Tu resultado está guardado.').waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});

test('ESO · el catálogo recupera parejas por tema y conserva el fallo al acertar con ayuda', async t=>{
  const browser=await chromium.launch({channel:'msedge'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:375,height:812},hasTouch:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto(pathToFileURL(resolve('apps/e25/index.html')).href+'?demo=1');
  await page.evaluate(()=>{
    saveState=async()=>{sessionStorage.setItem('test-game',JSON.stringify(state));return true;};
    openGames('matematicas');
  });
  const card=page.locator('.eso-game-card').filter({hasText:'Matemáticas financieras'});
  const pair=text=>page.locator('.pair-columns').getByText(text,{exact:true});
  await card.getByRole('button',{name:'Parejas'}).tap();
  await pair('IVA del 10 % sobre 80 €').tap();
  await pair('60 € a pagar').tap();
  assert.match(await page.locator('.eso-game-pairs-status').innerText(),/Divide 80 entre 10/);
  await pair('8 € de impuesto').tap();
  const order=await page.locator('.pair-columns button span').allTextContents();
  await page.reload();
  await page.evaluate(()=>{
    state=JSON.parse(sessionStorage.getItem('test-game'));
    saveState=async()=>true;
    grantGamificationReward=async()=>({});
    openGames('matematicas');
  });
  await card.getByRole('button',{name:'Retomar · Parejas'}).tap();
  assert.deepEqual(await page.locator('.pair-columns button span').allTextContents(),order);
  assert.equal(await page.locator('.pair-columns button.matched').count(),2);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  for (const [left,right] of [
    ['80 € con un 25 % de rebaja','60 € a pagar'],
    ['3 % anual de 1000 € en un año','30 € de interés'],
    ['2 × 12 € más 5 € de envío','29 € en total']
  ]) {
    await pair(left).tap();
    await pair(right).tap();
  }
  assert.match(await page.locator('.eso-game-result').innerText(),/80 %/);
  await page.getByRole('button',{name:'Repasar 1 fallo de la partida'}).tap();
  assert.match(await page.locator('#reviewView h2').innerText(),/IVA del 10 %/);
  assert.deepEqual(await page.evaluate(()=>[reviewRun.questions.length,reviewRun.current.lesson,Object.keys(state.gameDrafts).length]),[1,0,0]);
  assert.deepEqual(errors,[]);
});
