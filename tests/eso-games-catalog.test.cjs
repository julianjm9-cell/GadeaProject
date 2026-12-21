const {test} = require('node:test');
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('./browser-runtime.cjs');

// Soluciones esperadas por texto, independientes de la posición del botón.
const practiceAnswers = {
  'len-comprension': ['Un cambio temporal de horario', 'El viernes', 'Fuera llovía o había llovido', 'Animar a participar'],
  'geo-mapas': ['Este', '2 km', 'Latitud norte', 'Un camino'],
  'geo-relieve': ['Valle', 'Mediterráneo litoral', 'Julio', 'Adaptación agrícola del terreno'],
  'geo-poblacion': ['−15 personas', 'Hay menos niños pequeños que personas de 40 a 44', '+30', 'Norte'],
  'geo-economia': ['Cultivar trigo', 'Secundario', 'El transporte', 'Junto al puerto'],
  'geo-global': ['Importación', 'Las redes de comunicación', '35 puntos porcentuales', 'Ofrecer repuestos y reparación'],
  'geo-espana-europa': ['Andalucía', 'Los Pirineos', 'Comparar precios sin convertir divisas', 'Parlamento Europeo'],
  'geo-medioambiente': ['El viento', 'Construir viviendas en la llanura inundable', 'Temperaturas medias de varias décadas', 'Regar con agua de lluvia almacenada'],
  'geo-fuentes': ['Temático', '1000', '510 mm', 'Hubo 100 viajes diarios más'],
  'geo-ciudad': ['Concentración de edificios y servicios', 'Disperso', 'Añadir una llegada a las 8:40', 'Un autobús con 40 viajeros'],
  'geo-trabajo': ['Secundario', '2', '170 €', 'El de 1 kg'],
  'his-antigua': ['Distribuir agua de riego', 'Democracia directa', 'Facilitaba el transporte de mercancías', 'El latín'],
  'his-medieval': ['Vasallaje', 'Al-Ándalus', 'Coexistían varias entidades políticas', 'La copia e iluminación de manuscritos'],
  'his-moderna': ['El intercambio de cultivos entre continentes', 'Monarquía absoluta', 'Renacimiento', 'Reforma protestante'],
  'his-contemporanea': ['Los privilegios por nacimiento', 'Industrialización', 'Limitación del poder', 'Un sindicato'],
  'his-sigloxx': ['Primera Guerra Mundial', 'Ausencia de pluralismo político', 'Guerra Fría', 'La expansión de internet'],
  'his-ciudadania': ['La Constitución', 'Libertad de expresión', 'Las Cortes Generales', 'Presentarla por el canal habilitado'],
  'his-espana': ['La Restauración', 'Segunda República', 'Franquismo', 'El referéndum de 1978'],
  'his-andalucia': ['La época romana', 'La Alhambra', 'Patrimonio inmaterial', 'Documentar el estado y avisar al equipo de conservación'],
  'his-valores': ['Universalidad', 'La dificultad para leer el formato', 'Entrevistar a personas de distintos orígenes y edades', 'Comparar horarios y pactar turnos'],
  'his-fuentes': ['Una carta de una participante escrita entonces', 'Una fuente secundaria', '1808', 'Registros de compras de los hogares'],
  'his-musica-cultura': ['Reforzar el sentido de pertenencia', 'Cómo se expresaba la experiencia de emigrar', 'La técnica que se transmite', 'Ha cambiado el canal de distribución'],
  'mat-proporciones': ['75 g', '40 €', '20', '36 €'],
  'mat-geometria': ['26 m', '50 cm', '24 dm³', '90 cm'],
  'mat-funciones': ['14 km en 2 horas', '18 €', '15 €', '0 km'],
  'mat-estadistica': ['3 días', '4 días', '25 %', '3/8'],
  'mat-medida': ['2350 m', '4', '3 h 30 min', '30 litros'],
  'mat-finanzas': ['88 €', '48 €', '30 €', '79 €'],
  'mat-problemas': ['El precio de 5 €', '(52 − 8) ÷ 4', '7', '40 botellas por minuto'],
  'mat-graficas-examen': ['En la altura del punto de marzo', '25', 'Subida global con una bajada intermedia', 'De mayo a junio hubo 10 viajes más'],
  'mat-calculadora': ['8', '12,79', '72 × 12', '(8 + 12) ÷ 2'],
  'mat-razonamiento': ['33 €', 'Esa caja no pertenece al lote', '6', 'Ambos son múltiplos de 2 y su suma también'],
  'cie-metodo': ['Con tapa, el agua perderá menos temperatura en diez minutos', 'La exposición al sol', 'Hojas de igual tamaño, mismo tiempo y misma cantidad de agua', 'En esas pruebas el termo conservó mejor el calor'],
  'cie-biologia': ['Membrana celular', 'Digestión', 'Circulatorio', 'Reducir el riesgo antes de que aparezca un problema'],
  'cie-ecologia': ['La luz solar', 'El conejo', 'Evaporación', 'Fragmentación'],
  'cie-materia': ['Condensación', 'Heterogénea', '2', 'La aparición de óxido en el hierro'],
  'cie-fisica': ['75 km/h', 'Rozamiento', 'Potencial gravitatoria', '30 Wh'],
  'cie-tecnologia': ['El procesador de textos', 'También quien reciba el reenvío', '=A1+A2', 'Probar en ese reproductor un audio que ya funcionaba'],
  'cie-tierra': ['Corteza', 'Sedimentaria', 'Troposfera', 'En la zona habitada'],
  'cie-cuerpo': ['Riñones', 'Nervioso', 'Horas de acostarse y levantarse cada día', 'Sensación de cansancio'],
  'cie-laboratorio': ['Temperatura', 'B', 'Gráfico de líneas con las horas en el eje horizontal', 'Las lecturas difieren en 2 °C'],
  'cie-sostenibilidad': ['Un parque eólico', '1 kWh', 'Reutilizar', 'Gramos de envase desechado por venta'],
  'cie-digitalizacion': ['Su nombre público de usuario', 'Lectura para esas tres cuentas', 'La clave sirve en las dos cuentas', 'Autoría y enlace al texto original'],
  'cie-proyecto': ['Admitir 20 carpetas y medir como máximo 80 cm de ancho', 'Un plano con medidas', 'Un prototipo', 'Comprobar que caben las 20 carpetas y que se mantiene el ancho máximo'],
  'mat-numeros': ['5 °C', '45 minutos', '4,50 €', '13 €'],
};

test('los tres juegos de los 65 temas tienen soluciones visibles y unívocas', async () => {
  const browser = await chromium.launch({headless: true, channel: 'msedge'});
  try {
    const page = await browser.newPage();
    const browserErrors = [];
    page.on('pageerror', error => browserErrors.push(error.message));
    await page.goto(pathToFileURL(resolve(__dirname, '../apps/e25/index.html')).href + '?demo=1');
    await page.waitForFunction(() => typeof MODULES !== 'undefined' && typeof MODEL_UNITS !== 'undefined' && typeof EsoAdultGames !== 'undefined');
    const issues = await page.evaluate(answers => {
      const issues = [];
      const pending = new Set(Object.keys(answers));
      const prompts = new Set();
      const norm = value => String(value || '').trim().toLocaleLowerCase('es');
      const modules = MODULES.filter(module => !['exam', 'oficial'].includes(module.id));
      for (const module of modules) for (const topic of module.tasks) {
        const name = topic.id;
        const original = JSON.stringify(MODEL_UNITS[name].questions);
        const quiz = EsoAdultGames.topicQuiz(topic, module, MODEL_UNITS);
        if (new Set(quiz.map(q=>q.correct)).size < 3) issues.push(`${name}: el reto no reparte las soluciones`);
        if (original !== JSON.stringify(MODEL_UNITS[name].questions)) issues.push(`${name}: se alteró la lección`);
        if (quiz.length !== 4) issues.push(`${name}: se esperan cuatro preguntas`);
        pending.delete(name);
        for (const [i, question] of quiz.entries()) {
          const source = MODEL_UNITS[name].questions[i];
          const expected = answers[name] ? answers[name][i] : source[1][source[2]];
          if (question.choices[question.correct] !== expected || (!answers[name] && question.prompt !== source[0])) {
            issues.push(`${name}: cambió la solución de la pregunta ${i+1}`);
          }
          if (/primera lecci[oó]n de/i.test(question.prompt)) issues.push(`${name}: pregunta por el índice`);
          if (answers[name]) {
            if (prompts.has(norm(question.prompt))) issues.push(`${name}: enunciado duplicado`);
            prompts.add(norm(question.prompt));
            if (question.choices.length !== 3 || !question.explanation.trim() || question.explanation === topic.note) {
              issues.push(`${name}: falta una opción o la explicación de la pregunta ${i+1}`);
            }
          }
          if (!question.prompt.trim() || question.choices.length < 2 || question.correct < 0 || question.correct >= question.choices.length) issues.push(`${name}: pregunta ${i + 1} incompleta`);
          if (new Set(question.choices.map(norm)).size !== question.choices.length) issues.push(`${name}: pregunta ${i + 1} con opciones repetidas`);
        }
        const pairs = EsoAdultGames.topicPairs(topic, module);
        if (pairs.length < 6 || new Set(pairs.map(card => card.text.trim().toLocaleLowerCase('es'))).size !== pairs.length) issues.push(`${name}: parejas ambiguas`);
        const quest = EsoAdultGames.topicQuest(topic, module, MODEL_UNITS);
        if (['ingles','matematicas','lengua','geografia','historia','ciencias'].includes(module.id)) {
          if (quest?.mode !== 'story' || quest.stations.length !== 4 || !quest.title || !quest.brief) issues.push(`${name}: misión incompleta`);
          for (const [index, stage] of (quest?.stations || []).entries()) {
            if (!stage.place || !stage.context || !stage.prompt || !stage.explanation || stage.correct < 0 || stage.correct >= stage.choices.length || new Set(stage.choices.map(norm)).size !== 3) issues.push(`${name}: etapa ${index + 1} ambigua`);
          }
        } else if (!quest || quest.stations.length !== 3 || new Set(quest.cards.map(card => norm(card.text))).size !== quest.cards.length) issues.push(`${name}: mapa ambiguo`);
        for (const kind of ['quiz', 'pairs', 'quest']) {
          try {
            startGame(topic.id, kind);
            if (!document.querySelector('.eso-game-run')) issues.push(`${name}: ${kind} no se abre`);
          } catch (error) {
            issues.push(`${name}: ${kind} falla al abrir: ${error.message}`);
          }
        }
      }
      for (const name of pending) issues.push(`${name}: falta el tema de práctica`);
      return issues;
    }, practiceAnswers);
    assert.deepEqual(issues, []);
    assert.deepEqual(browserErrors, []);
  } finally {
    await browser.close();
  }
});

test('ESO · se pueden retomar, corregir y terminar los 195 juegos sin aprobar lecciones', async t => {
  const browser = await chromium.launch({channel:'msedge'});
  t.after(()=>browser.close());
  const page = await browser.newPage({viewport:{width:375,height:812}});
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(resolve('apps/e25/index.html')).href+'?demo=1');
  const played = await page.evaluate(()=>{
    let count=0;
    const check = (v,reason)=>{if(!v) throw Error(reason);};
    saveState=async()=>true;
    grantGamificationReward=async()=>({});
    const initial=JSON.stringify([state.scores,state.done]);
    for (const m of MODULES.filter(m=>PREVIOUS_TEST_GUIDES[m.id])) for(const t of m.tasks) {
      const quiz=EsoAdultGames.topicQuiz(t,m,MODEL_UNITS);
      const extras=EsoAdultGames.gameReviews(t,m);
      check(extras.length===8,t.id+' etapas y parejas');
      for (const q of [...quiz,...extras]) {
        const entry=reviewQuestion(q.prompt,q.choices[q.correct]);
        check(entry?.topic===t && reviewTitle(entry) && entry.question[3],t.id+' '+q.prompt);
      }
      for(const kind of ['quiz','pairs','quest']) {
        const key=t.id+':'+kind;
        state.mistakes=[];
        startGame(t.id,kind);
        const resume=()=>{
          state.gameDrafts=JSON.parse(JSON.stringify(state.gameDrafts));
          check(state.gameDrafts[key],key+' guardado');
          openGames(m.id);
          const btn=[...document.querySelectorAll('.game-card-actions button')].find(b=>b.onclick.toString().includes(t.id)&&b.onclick.toString().includes("'"+kind+"'"));
          check(btn?.textContent.includes('Retomar'),key+' acceso');
          btn.click();
          check(document.querySelector('.eso-game-run-head').innerText.includes('retomada'),key+' reanudación');
        };
        if (kind==='quiz') {
          chooseGameAnswer((quiz[0].correct+1)%3);
          resume();
          chooseGameAnswer(quiz[0].correct);
          nextGameRound();
          for(const q of quiz.slice(1)) {chooseGameAnswer(q.correct);nextGameRound();}
          nextGameRound();
        } else if (kind==='pairs') {
          const cards=EsoAdultGames.topicPairs(t,m);
          check(cards.length===8 && cards.every(c=>c.pair.startsWith(t.id+':')),key+' tarjetas del tema');
          const texts=()=>[...document.querySelectorAll('.pair-columns button span')].map(b=>b.textContent);
          const before=texts();
          const flip=card=>flipGameCard(before.indexOf(card.text));
          const terms=cards.filter(c=>c.kind==='reto');
          const match=term=>cards.find(c=>c.kind==='respuesta' && c.pair===term.pair);
          flip(terms[0]);flip(match(terms[1]));
          check(document.querySelector('.pair-columns .missed'),key+' error visible');
          flip(match(terms[0]));
          resume();
          check(before.join()===texts().join() && document.querySelectorAll('.pair-columns .matched').length===2,key+' tablero estable');
          for(const term of terms.slice(1)){flip(match(term));flip(term);}
        } else {
          const stages=EsoAdultGames.topicQuest(t,m,MODEL_UNITS).stations;
          const bad=(stages[0].correct+1)%3;
          chooseMissionAnswer(bad);
          resume();
          check(document.querySelector('.eso-mission-feedback').innerText.includes(stages[0].explanation),key+' explicación');
          chooseMissionAnswer(bad);
          for (const s of stages) {chooseMissionAnswer(s.correct);nextMissionStep();}
        }
        check(!state.gameDrafts[key] && state.gameResults[t.id]?.[kind]?.last===(kind==='quiz'?75:80),key+' nota');
        check(reviewQueue().due.length===1 && reviewQueue().due[0].topic.id===t.id,key+' revisión');
        document.querySelector('.eso-game-result [onclick="reviewGame()"]').click();
        check(reviewRun.questions.length===1 && reviewRun.current.topic.id===t.id,key+' práctica específica');
        count++;
      }
    }
    check(initial===JSON.stringify([state.scores,state.done]),'notas y lecciones intactas');
    return count;
  });
  assert.equal(played,195);
  assert.deepEqual(errors,[]);
});
