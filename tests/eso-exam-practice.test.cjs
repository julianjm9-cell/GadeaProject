const test = require('node:test');
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('./browser-runtime.cjs');

async function examPage(t) {
  const browser = await chromium.launch({channel:'msedge'});
  t.after(() => browser.close());
  const page = await browser.newPage({viewport:{width:375,height:812}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  t.after(() => assert.deepEqual(errors,[]));
  await page.goto(pathToFileURL(resolve('apps/e25/index.html')).href + '?demo=1');
  await page.evaluate(() => openModule('exam'));
  return page;
}

test('ESO · cada tema tiene una tarea y una guía, sin omitir ámbitos en las prácticas', async t => {
  const page = await examPage(t);
  const counts = await page.evaluate(() => {
    const verify = (ok,msg) => {if (!ok) throw Error(msg);};
    const tasks = MODULES.filter(m => !['exam','oficial'].includes(m.id)).flatMap(m => m.tasks);
    const prompts = new Set(), guides = new Set();
    for (const topic of tasks) {
      const [prompt,guide] = EXAM_TASKS[topic.id];
      verify(prompt.length>65 && guide.length>50 && !/aplica lo aprendido|explica la idea con tus palabras/i.test(prompt),topic.id);
      prompts.add(prompt);
      guides.add(guide);
    }
    for (const mode of ['quick','complete']) {
      for (const scope of [...OFFICIAL_SCOPES, {id:'all'}]) {
        createWrittenPractice(scope.id,mode);
        const first = state.currentExamTopics.map(item => item.topicId);
        const subjects = new Set(state.currentExamTopics.map(item => item.module));
        const count = mode==='complete' ? 6 : scope.modules ? 2 : 3;
        verify(first.length===count && new Set(first).size===count,'Número de tareas');
        if (scope.modules) verify(subjects.size===2 && scope.modules.every(m=>subjects.has(m)),scope.id);
        else verify(OFFICIAL_SCOPES.every(s=>s.modules.some(m=>subjects.has(m))),'Falta un ámbito');
        verify(document.querySelectorAll('#examReading details').length===count,'Lectura por apartados');
        verify(first.every(id=>state.currentExam.includes(EXAM_TASKS[id][0]) && examDraft().guide.includes(EXAM_TASKS[id][1])),'Guía desalineada');
        createWrittenPractice(scope.id,mode);
        verify(!state.currentExamTopics.some(item=>first.includes(item.topicId)),'Repetición inmediata');
      }
    }
    return [prompts.size,guides.size,state.attempts.filter(a=>a.exam).length];
  });
  assert.deepEqual(counts,[65,65,16]);
});

test('ESO · los tres modelos se retoman con sus apartados y sus soluciones originales', async t => {
  const page = await examPage(t);
  for (const [scope,points] of Object.entries({comunicacion:[30,20,10,20,20],social:[25,30,30,15],cientifico:[15,20,30,15,20]})) {
    await page.evaluate(id=>startOfficialSimulator(id),scope);
    const prompt = await page.inputValue('#examPrompt');
    assert.match(prompt,/100 puntos/);
    const sections = page.locator('#examReading details');
    assert.equal(await sections.count(),points.length);
    assert.deepEqual(await page.evaluate(id=>OFFICIAL_SIMULATORS[id].sections.map(s=>s.points),scope),points);
    if(scope==='comunicacion') assert.equal((prompt.match(/^\d+\).* A .* \/ B .* \/ C /gm)||[]).length,10);
    if(scope==='social') assert.match(prompt,/Carta de 1890[\s\S]+Informe municipal[\s\S]+Plano esquemático/);
    if(scope==='cientifico') assert.match(prompt,/420 kWh[\s\S]+Paneles/);
    assert.equal(await page.locator('#examGuide').getAttribute('open'),null);
    await page.fill('#studentAnswer','Texto de '+scope);
    await page.evaluate(()=>setTab('historial'));
    await page.locator('.exam-record button').first().click();
    assert.equal(await page.inputValue('#examPrompt'),prompt);
    assert.equal(await page.inputValue('#studentAnswer'),'Texto de '+scope);
    assert.ok((await page.locator('#examGuide').textContent()).length>300);
    await page.locator('#examReading button').click();
    await page.fill('#examPrompt','Enunciado propio');
    assert.equal(await page.locator('#examGuide').isVisible(),false);
    assert.equal(await page.evaluate(()=>state.currentExamScope),null);
  }
  assert.equal(await page.evaluate(()=>state.attempts.length),3);
});

test('ESO · tests equilibrados con explicación, corrección única y revisión de fallos', async t => {
  const page = await examPage(t);
  await page.evaluate(() => {
    const modules = MODULES.filter(m=>!['exam','oficial'].includes(m.id));
    const all = modules.flatMap(m=>m.tasks.flatMap(t=>standaloneQuestions(t.id)));
    if (all.length!==520) throw Error('Preguntas ausentes');
    for (const size of [6,12]) for (const group of [modules,...modules.map(m=>[m])]) {
      const qs=mixedExamQuestions(group,size);
      if (new Set(qs.map(q=>q[0])).size!==size) throw Error('Preguntas repetidas');
      for (const m of group) if(qs.filter(q=>q[4]===m.title).length!==size/group.length) throw Error(m.id);
      for (const [prompt,options,correct,reason] of qs) {
        const original=all.find(q=>q[0]===prompt && q[3]===reason);
        if (!reason || original[1][original[2]]!==options[correct]) throw Error(prompt);
      }
    }
    if (!standaloneQuestions('ing-reading').every(q=>q[0].startsWith('“') && q[0].includes('” '))) throw Error('Falta el texto de lectura');
    showPracticeOptions();
    renderExamTestChooser();
    startExamPracticeTest(12);
  });
  await page.click('#scoreTestButton');
  assert.match(await page.innerText('#testResult'),/Faltan 12/);
  assert.equal(await page.evaluate(()=>state.attempts.length),0);
  await page.evaluate(()=>{
    document.querySelectorAll('.question').forEach((q,i)=>{
      const options=q.querySelectorAll('button');
      options[(Number(q.dataset.answer)+(i%2))%options.length].click();
    });
    scoreTest();
    scoreTest();
  });
  assert.match(await page.innerText('#testResult'),/6\/12/);
  assert.equal(await page.locator('.question-explanation').count(),12);
  assert.deepEqual(await page.evaluate(()=>[state.attempts.length,state.mistakes.length,state.mistakes.every(m=>m.module!==moduleById('exam').title)]),[1,6,true]);
  await page.evaluate(()=>setTab('historial'));
  await page.locator('.exam-record button').click();
  assert.equal(await page.locator('.question-feedback.ko').count(),6);
  assert.equal(await page.locator('.question-feedback.ok').count(),6);
});
