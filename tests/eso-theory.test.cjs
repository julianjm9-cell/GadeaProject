const {test} = require('node:test');
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('./browser-runtime.cjs');

test('las 260 lecciones de ESO tienen explicación, práctica y solución propias en pantalla y en Word', async t => {
  const b = await chromium.launch({channel:'msedge'});
  t.after(() => b.close());
  const page = await b.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(pathToFileURL(resolve('apps/e25/index.html')).href + '?demo=1');
  const summary = await page.evaluate(() => {
    const seen = new Map();
    const seenErrors = new Set();
    const template = /una respuesta valida debe identificar|en esta leccion se centra|consolidar esta destreza|este caso permite practicar|responder sin justificar con rasgos|giving an answer without supporting/i;
    let count = 0;
    for (const m of MODULES.filter(m => !['exam', 'oficial'].includes(m.id))) {
      state.activeModule = m.id;
      for (const topic of m.tasks) {
        const id = topic.id;
        state.activeTopic = id;
        const lessons = subtopicsFor(topic);
        if (lessons.length !== 4) throw Error(id + ' · tema incompleto');
        const key = lessonNoteKey(id,0);
        state.lessonNotes[key] = 'Apunte de prueba <ejemplo>';
        const document = buildTopicWordHtml();
        if (!document.includes('Apunte de prueba &lt;ejemplo&gt;')) throw Error(id + ' · falta el apunte');
        for (const [index,l] of lessons.entries()) {
          state.activeLesson = index;
          const name = id + ' · ' + l.title;
          const html = modelLessonHtml(topic,l);
          if (!l.theory || l.theory.length < 180 || l.exampleSteps.length < 2 || l.errors.length < 2) throw Error(name);
          for (const field of ['objective','theory','exampleText','practice','solution']) {
            const value = l[field].trim();
            const k = field + '/' + value;
            if (!value || template.test(value) || seen.has(k)) throw Error(name + ' · ' + field + ' repetido con ' + seen.get(k));
            seen.set(k,name);
            if (!html.includes(escapeHtml(value)) || !document.includes(escapeHtml(value))) throw Error(name + ' · falta ' + field);
          }
          if (EsoTheory[id]) {
            if (l.errors.length !== 3 || l.exampleSteps.length !== 3) throw Error(name + ' · pasos o errores');
            for (const mistake of l.errors) {
              if (seenErrors.has(mistake)) throw Error(name + ' · aviso repetido ' + mistake);
              seenErrors.add(mistake);
            }
          }
          count++;
        }
        if (state.lessonNotes[key] !== 'Apunte de prueba <ejemplo>') throw Error(id + ' · apunte modificado');
      }
    }
    return {count, worked:Object.keys(EsoTheory).length};
  });
  assert.deepEqual(summary,{count:260,worked:40});
  const prompts = await page.evaluate(async () => {
    const calls = [];
    saveState = async () => true;
    backend = async (url,options) => {
      if (url === '/api/chat') calls.push(JSON.parse(options.body).messages[0].content);
      return {content:'Ejemplo de apunte de ensayo'};
    };
    for (const [module,id,index] of [['matematicas','mat-finanzas',1],['ingles','ing-reading',0]]) {
      openModule(module);
      openTopic(id);
      openLesson(index);
      await generateLessonNotes(id,index);
      const lesson = MODEL_UNITS[id].lessons[index];
      const prompt = calls.at(-1);
      for (const part of [lesson.theory,lesson.exampleText,...lesson.exampleSteps,lesson.practice,lesson.solution,...lesson.errors]) {
        if (!prompt?.includes(part)) throw Error(id + ' · dato ausente en la solicitud de apuntes');
      }
    }
    return calls.length;
  });
  assert.equal(prompts,2);
  assert.deepEqual(errors,[]);
});
