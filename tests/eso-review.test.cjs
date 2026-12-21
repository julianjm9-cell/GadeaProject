const {test} = require('node:test');
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('./browser-runtime.cjs');

async function student(t) {
  const browser = await chromium.launch({channel:'msedge'});
  t.after(()=>browser.close());
  const page = await browser.newPage({viewport:{width:375,height:812}});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  t.after(()=>assert.deepEqual(errors,[]));
  await page.goto(pathToFileURL(resolve('apps/e25/index.html')).href+'?demo=1');
  return page;
}

test('ESO · identifica las preguntas actuales y anteriores, sin inventar equivalencias',async t=>{
  const page=await student(t);
  const counts=await page.evaluate(()=>{
    let n=0,previous=0;
    for (const module of MODULES.filter(m=>PREVIOUS_TEST_GUIDES[m.id])) {
      const check=(q,topicId,lesson)=>{
        const entry=reviewQuestion(q[0],q[1][q[2]]);
        if (entry?.module!==module || !entry.topic || !reviewTitle(entry) || !entry.question[3]) throw Error(q[0]);
        if (topicId && (entry.topic.id!==topicId || entry.lesson!==lesson)) throw Error('Tema incorrecto '+q[0]);
      };
      for (const topic of module.tasks) {
        standaloneQuestions(topic.id).forEach((q,i)=>{
          check(q,topic.id,Math.floor(i/2));
          check(MODEL_UNITS[topic.id].questions[i],topic.id,Math.floor(i/2));
          n++;
        });
      }
      for (const q of QUESTIONS[module.id]) {check(q);previous++;}
    }
    const [question,options,index]=QUESTIONS.matematicas[8];
    const row={question,correct:options[index],module:'Matematicas'};
    state.mistakes=[row,{...row},{...row,correct:'Otra versión'}];
    const {due,legacy}=reviewQueue();
    return [n,previous,due.length,due[0].errors,due[0].topic.id,due[0].lesson,legacy.length,state.mistakes.length];
  });
  assert.deepEqual(counts,[520,72,1,2,'mat-finanzas',1,1,3]);
});

test('ESO · dos días distintos, recaída y repetición sin duplicar la nota ni el avance',async t=>{
  const page=await student(t);
  const result=await page.evaluate(()=>{
    const [prompt,options,k]=standaloneQuestions('mat-finanzas')[0];
    const answer=ok=>trackQuestion(prompt,options[k],options[ok?k:(k+1)%3]);
    const days=[];
    const log=()=>{const {due,later}=reviewQueue();days.push([due.length,later.length,state.reviewConfirmations||0]);};
    answer(false);answer(false);log();
    answer(true);answer(true);log();
    answer(false);log();
    answer(true);log();
    state.mistakes[0].dueDay=todayKey();log();
    answer(true);answer(true);log();
    return [days,state.scores.length,state.attempts.length,Boolean(state.done['mat-finanzas'])];
  });
  assert.deepEqual(result,[[[1,0,0],[0,1,0],[1,0,0],[0,1,0],[1,0,0],[0,0,1]],0,0,false]);
});

test('ESO · un mini reto fallado orienta el repaso y abre la lección concreta',async t=>{
  const page=await student(t);
  const focus=await page.evaluate(()=>{
    openModule('matematicas');openTopic('mat-finanzas');openLesson(1);
    const id=state.activeTopic, qs=lessonCheckQuestions(id,1);
    chooseLessonAnswer(id,1,0,(qs[0].correct+1)%3);
    chooseLessonAnswer(id,1,1,qs[1].correct);
    checkLessonAnswers(id,1);checkLessonAnswers(id,1);
    showView('home');
    const next=nextStudyItem();
    return [state.mistakes.length,next.topic.id,next.index,reviewTitle(reviewQueue().due[0])];
  });
  assert.deepEqual(focus,[1,'mat-finanzas',1,'Descuentos']);
  await page.click('#homeReview button');
  await page.evaluate(()=>{
    const [prompt,options,k]=reviewRun.current.question;
    const correct=[...document.querySelectorAll('.review-options button')].find(btn=>btn.textContent===options[k]);
    correct.click();correct.click();
  });
  assert.match(await page.innerText('#reviewFeedback'),/mañana/);
  await page.click('#reviewLesson');
  assert.deepEqual(await page.evaluate(()=>[state.activeTopic,state.activeLesson,reviewQueue().later.length,lessonEvidenceReady('mat-finanzas',1),state.scores.length]),['mat-finanzas',1,1,false,0]);
});

test('ESO · plan real de 45 minutos, prueba sin IA y sesión caducada',async t=>{
  const page=await student(t);
  const result=await page.evaluate(()=>{
    const id='mat-finanzas';
    const [s,o,k]=standaloneQuestions(id)[0];
    trackQuestion(s,o[k],o[(k+1)%3]);
    setSessionDuration(45);
    const session=state.activeSession;
    openPlanStep(0);
    [...document.querySelectorAll('.review-options button')].find(b=>b.textContent===o[k]).click();
    const counts=[];
    for(const i of [1,2]) {
      openPlanStep(i);
      const questions=document.querySelectorAll('.question');
      counts.push(questions.length);
      questions.forEach(q=>q.querySelectorAll('button')[Number(q.dataset.answer)].click());
      scoreTest();
    }
    session.day='2000-01-01';showView('home');
    return [session.completedStepKeys,Boolean(session.completedAt),counts,state.scores,document.querySelector('#sessionPlan').hidden];
  });
  assert.deepEqual(result,[['review:mat-finanzas','test:matematicas','exam'],true,[8,6],[100,100],true]);
});

test('ESO · las estadísticas funcionan sin escritorio, cuentan los intentos y respetan un borrador',async t=>{
  const page=await student(t);
  const result=await page.evaluate(()=>{
    state.scores=[50,100];state.testAttempts={mixed:{score:100}};
    state.done['len-comprension:lesson:0']=true;
    gamification.profile=null;gamification.lastError='Sin conexión con el escritorio';
    openStudyStats();
    const stats=document.querySelector('.study-numbers').innerText;
    const rows=document.querySelectorAll('.study-subjects article').length;
    openModule('exam');startOfficialSimulator('social');
    document.querySelector('#studentAnswer').value='Mi respuesta';
    practiceWrittenTopics();
    const ids=Array.from(document.querySelectorAll('.question'),q=>reviewQuestion(q.dataset.question,q.dataset.correct).topic.id);
    return [stats,rows,ids.length,ids.every(id=>state.currentExamTopics.some(t=>t.topicId===id)),examDraft().answer];
  });
  assert.match(result[0],/1\/260/);
  assert.match(result[0],/75 %/);
  assert.deepEqual(result.slice(1),[6,7,true,'Mi respuesta']);
});
