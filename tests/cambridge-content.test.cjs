const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const vm = require('node:vm');

const app = resolve(__dirname, '../apps/cambridge');
const html = readFileSync(resolve(app, 'index.html'), 'utf8');
const context = vm.createContext({window: {}});
vm.runInContext(readFileSync(resolve(app, 'assets/studio/expansion.js'), 'utf8'), context);
function constant(name) {
  const start = html.indexOf(`const ${name} = [`);
  assert.ok(start > 0, name);
  return vm.runInContext(`(${html.slice(html.indexOf('[', start), html.indexOf('\n];', start) + 2)})`, context);
}
const audio = name => JSON.parse(readFileSync(resolve(app, 'assets/listening', name + '.json'), 'utf8'));
const levels = {B2: 'B2 First', C1: 'C1 Advanced', C2: 'C2 Proficiency'};
const lessons = [], stages = [];
for (const [short, level] of Object.entries(levels)) {
  const extra = context.window.EnglishExpansion[level];
  for (const lesson of [...constant(short + '_LESSONS'), ...extra.lessons]) lessons.push({...lesson, where: lesson.id, short});
  for (const game of [...constant(short + '_GAMES'), ...extra.missions]) game.stages.forEach((stage, i) => stages.push({...stage, where: `${game.id} · ${i + 1}`}));
  extra.listening.questions.forEach((question, i) => stages.push({...question, where: `${extra.listening.id} · ${i + 1}`}));
}
audio('b2-short-extracts').items.forEach(item => stages.push({...item, text: item.question, where: 'extractos · ' + item.id}));
audio('b2-interview').questions.forEach((item, i) => stages.push({...item, text: item.prompt, where: `entrevista · ${i + 1}`}));

test('Inglés · cada pregunta tiene una solución señalada, opciones distintas y explicación', () => {
  assert.ok(lessons.length === 30 && stages.length > 80, `${lessons.length} lecciones y ${stages.length} etapas`);
  for (const item of [...lessons, ...stages]) {
    assert.ok((item.question || item.text || '').trim(), item.where);
    assert.ok(item.why?.trim().length > 20, item.where + ': falta la explicación');
    if (!item.options) continue;
    const options = item.options.map(option => option.trim().toLowerCase());
    assert.equal(new Set(options).size, 3, item.where + ': opciones repetidas');
    assert.ok(Number.isInteger(item.correct) && options[item.correct], item.where);
  }
});

test('Inglés · las explicaciones no citan la posición de una opción, porque se muestran barajadas', () => {
  const position = /\b(primera|segunda|tercera|última) (opción|respuesta|frase|propuesta|alternativa)\b|\bopción (central|[abc123])\b/i;
  // «La segunda frase» puede citar el texto que se lee, no una opción.
  const quotesText = new Set(['c2-review-panel · 1']);
  for (const item of [...lessons, ...stages]) if (!quotesText.has(item.where)) assert.doesNotMatch(item.why, position, item.where);
});

test('Inglés · las reformulaciones usan la palabra clave y respetan el límite de B2', () => {
  const typed = stages.filter(stage => stage.answers);
  assert.equal(typed.length, 3);
  for (const stage of typed) {
    const key = stage.text.match(/\(([A-Z]+)\)$/)[1].toLowerCase();
    for (const answer of stage.answers) {
      const words = answer.toLowerCase().split(' ');
      assert.ok(words.includes(key), `${stage.where}: ${answer}`);
      assert.ok(words.length >= 2 && words.length <= 5, `${stage.where}: ${answer}`);
    }
  }
});

test('Inglés · las respuestas de Listening se oyen en el audio y en el orden de las preguntas', () => {
  const fill = audio('b2-sentence-completion');
  const transcript = fill.transcript.toLowerCase();
  let position = -1;
  for (const item of fill.items) {
    const found = transcript.indexOf(item.answers[0].toLowerCase(), position + 1);
    assert.ok(found > position, item.prompt);
    assert.ok(item.answers.every(answer => answer.split(' ').length <= 3), item.prompt);
    position = found;
  }
  const match = audio('b2-multiple-matching');
  assert.equal(new Set(match.speakers.map(speaker => speaker.correct)).size, match.speakers.length);
  assert.ok(match.speakers.every(speaker => match.options[speaker.correct] && speaker.why));
});
