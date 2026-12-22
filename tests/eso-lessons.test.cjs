const test = require('node:test');
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('./browser-runtime.cjs');

test('las 45 unidades ofrecen dos preguntas por lección y respetan los intentos previos', async t => {
  const browser = await chromium.launch({channel:'msedge'});
  t.after(() => browser.close());
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(pathToFileURL(resolve('apps/e25/index.html')).href + '?demo=1');
  const metrics = await page.evaluate(() => {
    const prompts = new Set();
    const counts = {};
    let preserved = 0;
    for (const module of MODULES.filter(m => !['exam','oficial'].includes(m.id))) {
      for (const {id} of module.tasks) {
        const unit = MODEL_UNITS[id];
        const verify = (ok, message) => { if (!ok) throw Error(id + ' · ' + message); };
        verify(!unit.questions.some(q => /primera lecci[oó]n de/i.test(q[0])), 'índice en lugar de práctica');
        if (!unit.previousQuestions) {
          verify(evidenceKey(id,0) === id + ':evidence:0', 'cambió la clave de una unidad sin revisar');
          preserved++;
          continue;
        }
        counts[module.id] = (counts[module.id] || 0) + 1;
        const test = buildQuestionsForTest(module.id + ':' + id + ':0');
        verify(test.length === 8, 'test incompleto');
        for (let i=0; i<4; i++) {
          const pair = lessonCheckQuestions(id,i);
          verify(pair.length === 2, 'mini reto incompleto');
          pair.forEach((q,j) => {
            const [prompt, options, correct, reason] = test[2*i+j];
            verify(q.prompt === prompt && !prompts.has(prompt), 'enunciado repetido o desordenado');
            prompts.add(prompt);
            verify(q.correctText === options[correct] && q.explanation === reason && reason.trim(), 'corrección incoherente');
            verify(options.length === 3 && new Set(options.map(s=>s.trim().toLowerCase())).size === 3, 'alternativas repetidas');
          });
          const key = id + ':evidence:' + i;
          const old = unit.previousQuestions.slice(2*i,2*i+2);
          const record = {kind:'choice-v1', questionPrompts:old.map(q=>q[0]), answers:old.map(q=>q[2]), checked:true};
          state.learningEvidence[key] = record;
          verify(lessonEvidenceReady(id,i) && !currentLessonPassed(id,i), 'se pierde un aprobado o se atribuye al reto nuevo');
          verify(!lessonCheckEvidence(id,i).answers, 'respuestas heredadas en preguntas nuevas');
          const savedPrompts = record.questionPrompts;
          record.questionPrompts = savedPrompts.map(text => text.normalize('NFD').replace(/[\u0300-\u036f]/g,''));
          verify(lessonEvidenceReady(id,i), 'corregir las tildes borra un aprobado antiguo');
          record.questionPrompts = savedPrompts;
          const current = evidenceKey(id,i);
          state.learningEvidence[current] = {kind:'choice-v1', questionPrompts:pair.map(q=>q.prompt), answers:pair.map(q=>q.correct), checked:true};
          verify(!lessonCheckHtml(id,i).includes('Comprobar respuestas'), 'botón activo tras corregir');
          delete state.learningEvidence[current];
          record.checked = false;
          verify(!lessonEvidenceReady(id,i), 'intento sin corregir dado por bueno');
          record.checked = true;
          record.answers[1] = (record.answers[1]+1)%3;
          verify(!lessonEvidenceReady(id,i), 'error anterior dado por bueno');
          record.answers[1] = old[1][2];
          record.questionPrompts[0] = 'Enunciado ajeno';
          verify(!lessonEvidenceReady(id,i), 'se admite una versión desconocida');
        }
      }
    }
    const maths = MODEL_UNITS['mat-numeros'].questions.slice(4,6).map(q=>q[1][q[2]]);
    return {counts, preserved, size:prompts.size, maths};
  });
  assert.deepEqual(metrics, {counts:{lengua:1, geografia:10, historia:11, matematicas:11, ciencias:12},
    preserved:20, size:360, maths:['49','9 m']});
  assert.deepEqual(errors, []);
});

test('los temas de ESO se leen con tildes y los fallos guardados sin ellas siguen en el repaso', async t => {
  const browser = await chromium.launch({channel:'msedge'});
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.goto(pathToFileURL(resolve('apps/e25/index.html')).href + '?demo=1');
  const result = await page.evaluate(() => {
    const plain = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    const modules = MODULES.filter(m => !['exam','oficial'].includes(m.id));
    const words = /\b(\w*[cs]ion|Matematicas|Espana|Geografia|Numeros|Graficas|Poblacion|Musica|energia|Tecnologia|Ingles|despues|tambien)\b/;
    const unaccented = modules.flatMap(m => m.tasks.flatMap(task => [task.title,task.detail,task.note])).filter(text => words.test(text));
    state.mistakes = modules.flatMap(m => QUESTIONS[m.id].map(([question,options,index]) =>
      ({module:m.title,question:plain(question),correct:plain(options[index]),errors:1})));
    const {due,legacy} = reviewQueue();
    return {unaccented, saved:state.mistakes.length, due:due.length, legacy:legacy.length};
  });
  assert.deepEqual(result.unaccented, []);
  assert.ok(result.saved > 50);
  assert.deepEqual({due:result.due,legacy:result.legacy}, {due:result.saved,legacy:0});
});
