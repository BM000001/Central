import assert from 'node:assert/strict';
import {test} from 'node:test';
import {evaluateExercise, validateExercise} from '../src/learning-exercises.mjs';
import {decode, emptyState, submitAttempt} from '../src/state.mjs';

const prompt = 'Enunciado';
const choice = {type:'choice', prompt, options:['A', 'B'], answerIndex:1};
const boolean = {type:'boolean', prompt, answer:false};
const short = {type:'short', prompt, answers:['à'], strict:true};
const essay = {type:'essay', prompt, rubric:['Sustenta a tese com evidência.']};
const cloze = {type:'cloze', prompt, blanks:[{label:'Verbo', answers:['am']}, {answers:['from']}]};
const matching = {type:'matching', prompt, pairs:[{label:'A', answer:'Um'}, {label:'B', answer:'Dois'}]};
const ordering = {type:'ordering', prompt, items:['A', 'C', 'B', 'A']};
const problem = {type:'problem', prompt, answers:['1/2'], rubric:['Explique a fração.']};

test('valida e avalia formatos objetivos e mantém abertas sem gabarito automático', () => {
  for (const exercise of [choice, boolean, short, essay, cloze, matching, ordering, problem]) {
    assert.equal(validateExercise(exercise), true, exercise.type);
  }
  assert.deepEqual(evaluateExercise(choice, 1), {correct:true, expected:'B'});
  assert.equal(evaluateExercise(boolean, false).correct, true);
  assert.equal(evaluateExercise(boolean, 'false').correct, false);
  assert.equal(evaluateExercise(short, 'a').correct, false);
  assert.equal(evaluateExercise(short, 'À').correct, true);
  assert.equal(evaluateExercise(cloze, ['AM', 'from']).correct, true);
  assert.equal(evaluateExercise(cloze, ['am']).correct, false);
  assert.equal(evaluateExercise(matching, ['Dois', 'Um']).correct, false);
  assert.equal(evaluateExercise(matching, ['Um', 'Dois']).correct, true);
  assert.equal(evaluateExercise(ordering, ['A', 'C', 'B', 'A']).correct, true);
  assert.equal(evaluateExercise(ordering, ['A', 'A', 'B', 'C']).correct, false);
  assert.equal(evaluateExercise(problem, '0,5').correct, true);
  assert.equal(evaluateExercise(essay, 'A minha tese.'), null);
  assert.equal(evaluateExercise({type:'problem', prompt, rubric:['Mostre os cálculos.']}, 'Um cálculo.'), null);
});

test('recusa esquemas incompletos e associações ambíguas', () => {
  for (const exercise of [
    null,
    {type:'video', prompt},
    {...choice, options:['A', ' A ']},
    {...choice, answerIndex:2},
    {...boolean, answer:'false'},
    {...short, answers:[]},
    {...essay, rubric:['    ']},
    {...cloze, blanks:[{label:'Lacuna 2', answers:['um']}, {answers:['dois']}]},
    {...matching, pairs:[{label:'A', answer:'Um'}, {label:'A', answer:'Dois'}]},
    {...matching, pairs:[{label:'A', answer:'Um'}, {label:'B', answer:'Um'}]},
    {...ordering, items:['A', 'A']},
    {type:'problem', prompt}
  ]) {
    assert.equal(validateExercise(exercise), false);
  }
});

test('preserva a natureza da tentativa e aceita históricos antigos', () => {
  const state = emptyState();
  const id = 'editorial/inglês/EX01';
  submitAttempt(state, id, false, '2026-12-08');
  submitAttempt(state, id, true, '2026-12-09', 'objective');
  submitAttempt(state, id, false, '2026-12-10', 'self');
  assert.deepEqual(state.attempts[id].history.map(event => event.assessment), [undefined, 'objective', 'self']);
  assert.equal(state.attempts[id].due, '2026-12-11');
  assert.doesNotThrow(() => decode(JSON.parse(JSON.stringify(state))));
  assert.throws(() => submitAttempt(state, '__proto__', true, '2026-12-10', 'objective'), /Tentativa inválida/);
  state.attempts[id].history[1].assessment = 'incompatível';
  assert.throws(() => decode(state), /Backup inválido/);
});
