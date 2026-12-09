import {button, card, dateLabel, el, field, form, normal, text} from './dom.mjs';
import {submitAttempt} from './state.mjs';

const maxItems = 16;
const maxResponse = 12000;
const filled = (value, maxLength = 2000) => typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const strings = (value, min = 1) => Array.isArray(value) && value.length >= min && value.length <= maxItems &&
  value.every(item => filled(item));
const unique = values => new Set(values.map(value => value.trim().normalize('NFC'))).size === values.length;
const optionalText = value => value === undefined || filled(value, maxResponse);
const validStrict = value => value === undefined || typeof value === 'boolean';

export function matchesAnswer(given, answer, strict = false) {
  if (typeof given !== 'string' || typeof answer !== 'string') return false;
  const normalize = strict ? value => value.normalize('NFC').trim().toLocaleLowerCase('pt-BR') : normal;
  const strip = value => normalize(value).replace(/^(a|o|as|os)\s+/, '').replace(/[.!?]$/, '').trim();
  const candidate = strip(given);
  const expected = strip(answer);
  if (candidate === expected) return true;
  const parse = value => {
    const fraction = value.match(/^(-?\d+)\s*\/\s*([1-9]\d*)$/);
    if (fraction) return Number(fraction[1]) / Number(fraction[2]);
    if (/^-?\d+(?:[.,]\d+)?$/.test(value)) return Number(value.replace(',', '.'));
    return NaN;
  };
  const parsed = parse(candidate);
  return Number.isFinite(parsed) && parsed === parse(expected);
}

const validShort = exercise => strings(exercise.answers) && unique(exercise.answers) && validStrict(exercise.strict);
const validRubric = exercise => strings(exercise.rubric) && unique(exercise.rubric) && optionalText(exercise.modelAnswer);
const namedPairs = exercise => Array.isArray(exercise.pairs) && exercise.pairs.length >= 2 &&
  exercise.pairs.length <= maxItems && exercise.pairs.every(pair => object(pair) && filled(pair.label) && filled(pair.answer)) &&
  unique(exercise.pairs.map(pair => pair.label)) && unique(exercise.pairs.map(pair => pair.answer));
const validators = {
  choice: exercise => strings(exercise.options, 2) && unique(exercise.options) && Number.isInteger(exercise.answerIndex) &&
    exercise.answerIndex >= 0 && exercise.answerIndex < exercise.options.length,
  boolean: exercise => typeof exercise.answer === 'boolean',
  short: validShort,
  essay: validRubric,
  cloze: exercise => Array.isArray(exercise.blanks) && exercise.blanks.length > 0 && exercise.blanks.length <= maxItems &&
    exercise.blanks.every(blank => object(blank) && optionalText(blank.label) && validShort(blank)) &&
    unique(exercise.blanks.map((blank, index) => blank.label || 'Lacuna ' + (index + 1))),
  matching: namedPairs,
  ordering: exercise => strings(exercise.items, 2) && new Set(exercise.items.map(value => value.trim().normalize('NFC'))).size > 1,
  problem: exercise => (exercise.answers !== undefined || exercise.rubric !== undefined) &&
    (exercise.answers === undefined || validShort(exercise)) &&
    (exercise.rubric === undefined || validRubric(exercise)) && optionalText(exercise.modelAnswer)
};

export function validateExercise(exercise) {
  return object(exercise) && typeof exercise.type === 'string' && Object.hasOwn(validators, exercise.type) && filled(exercise.prompt, maxResponse) &&
    optionalText(exercise.feedback) && optionalText(exercise.difficulty) && optionalText(exercise.reviewSection) &&
    (exercise.id === undefined || filled(exercise.id, 300)) && validators[exercise.type](exercise);
}

const truthLabel = value => value ? 'Verdadeiro' : 'Falso';
const openProblem = exercise => exercise.type === 'problem' && !exercise.answers;

export function evaluateExercise(exercise, response) {
  if (!validateExercise(exercise) || exercise.type === 'essay' || openProblem(exercise)) return null;
  switch (exercise.type) {
    case 'choice':
      return {correct: response === exercise.answerIndex, expected:exercise.options[exercise.answerIndex]};
    case 'boolean':
      return {correct: response === exercise.answer, expected:truthLabel(exercise.answer)};
    case 'short':
    case 'problem':
      return {correct: exercise.answers.some(answer => matchesAnswer(response, answer, exercise.strict)),
        expected:exercise.answers.join(' / ')};
    case 'cloze':
      return {correct: Array.isArray(response) && response.length === exercise.blanks.length &&
        exercise.blanks.every((blank, index) => blank.answers.some(answer => matchesAnswer(response[index], answer, blank.strict))),
        expected:exercise.blanks.map(blank => blank.answers.join(' / ')).join(' · ')};
    case 'matching':
      return {correct: Array.isArray(response) && response.length === exercise.pairs.length &&
        exercise.pairs.every((pair, index) => response[index] === pair.answer),
        expected:exercise.pairs.map(pair => pair.label + ' → ' + pair.answer).join(' · ')};
    case 'ordering':
      return {correct: Array.isArray(response) && response.length === exercise.items.length &&
        exercise.items.every((item, index) => response[index] === item), expected:exercise.items.join(' → ')};
  }
}

function optionsFor(values) {
  const options = [...new Set(values)].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  if (options.every((value, index) => value === values[index])) options.push(options.shift());
  return options;
}

function select(label, index, options) {
  return el('label', {}, el('span', {}, label),
    el('select', {name:'field-' + index, required:'', 'aria-label':label},
      el('option', {value:''}, 'Selecione'),
      options.map(option => el('option', {value:option}, option))));
}

function reviewDate(ctx, key, node) {
  const due = key && ctx.state.attempts[key]?.due;
  node.textContent = due ? 'Revisão prevista para ' + dateLabel(due) : '';
}

function reveal(exercise) {
  return [
    exercise.modelAnswer && el('div', {class:'exercise-reference'}, el('h4', {}, 'Resposta de referência'), text(exercise.modelAnswer)),
    exercise.rubric && el('div', {class:'exercise-rubric'}, el('h4', {}, 'Critérios de revisão'),
      el('ul', {}, exercise.rubric.map(criterion => el('li', {}, criterion)))),
    exercise.feedback && text(exercise.feedback)
  ];
}

export function renderExercise(ctx, exercise, key) {
  if (!validateExercise(exercise)) throw new TypeError('Exercício inválido.');
  const feedback = el('p', {class:'feedback', role:'status', tabindex:'-1'});
  const due = text('', 'muted');
  const details = el('div', {class:'exercise-details'});
  const retry = button('Tentar novamente', () => reset());
  retry.hidden = true;
  reviewDate(ctx, key, due);
  let editor;
  let submitted = false;

  function record(correct, method) {
    return !key || ctx.save(state => submitAttempt(state, key, correct, ctx.today, method), '', false);
  }

  function announce(message) {
    feedback.textContent = message;
    feedback.focus();
  }

  function setControls(node, disabled) {
    for (const control of node.querySelectorAll('input,select,textarea,button')) control.disabled = disabled;
  }

  function reset() {
    editor.reset?.();
    setControls(editor, false);
    submitted = false;
    retry.hidden = true;
    details.replaceChildren();
    feedback.textContent = '';
    editor.querySelector('input,select,textarea,button')?.focus();
  }

  function objective(response) {
    if (submitted) return;
    const result = evaluateExercise(exercise, response);
    if (!record(result.correct, 'objective')) return;
    submitted = true;
    setControls(editor, true);
    details.replaceChildren(...reveal(exercise).filter(Boolean));
    retry.hidden = false;
    reviewDate(ctx, key, due);
    announce(result.correct ? 'Correto.' : 'Resposta esperada: ' + result.expected + '.');
  }

  if (exercise.type === 'choice' || exercise.type === 'boolean') {
    const choices = exercise.type === 'choice' ? exercise.options : [truthLabel(true), truthLabel(false)];
    editor = el('div', {class:'answer-list'}, choices.map((option, index) =>
      button(option, () => objective(exercise.type === 'choice' ? index : index === 0))));
  } else if (exercise.type === 'essay' || openProblem(exercise)) {
    const draftKey = key && 'exercise/response/' + key;
    editor = form('Conferir resposta comentada', ({response}) => {
      if (submitted) return;
      if (!filled(response, maxResponse)) {
        announce('Escreva a sua resposta antes de conferir os critérios.');
        return;
      }
      if (!saveDraft(response)) return;
      submitted = true;
      setControls(editor, true);
      const judgement = el('div', {class:'actions'});
      function selfReview(reached) {
        if (!record(reached, 'self')) return;
        setControls(judgement, true);
        reviewDate(ctx, key, due);
        announce(reached ? 'Autoavaliação registrada.' : 'Questão incluída na revisão.');
      }
      judgement.append(button('Meu raciocínio corresponde', () => selfReview(true)),
        button('Preciso revisar', () => selfReview(false)));
      details.replaceChildren(...reveal(exercise).filter(Boolean),
        text('Compare sua resposta com os critérios e registre sua autoavaliação.'), judgement);
      retry.hidden = false;
      announce('Critérios de revisão disponíveis abaixo.');
    }, field('Sua resposta', 'response', draftKey ? ctx.state.notebook[draftKey] ?? '' : '',
      {multiline:true, required:'', maxlength:maxResponse}),
    draftKey && button('Guardar rascunho', () => {
      const response = editor.elements.response.value;
      if (filled(response, maxResponse)) saveDraft(response, 'Rascunho guardado.');
      else announce('Escreva algo para guardar como rascunho.');
    }));
    function saveDraft(response, message = '') {
      return !draftKey || ctx.save(state => { state.notebook[draftKey] = response; }, message, false);
    }
  } else {
    let fields;
    switch (exercise.type) {
      case 'cloze':
        fields = exercise.blanks.map((blank, index) =>
          field(blank.label || 'Lacuna ' + (index + 1), 'field-' + index, '', {required:'', maxlength:2000}));
        break;
      case 'matching': {
        const options = optionsFor(exercise.pairs.map(pair => pair.answer));
        fields = exercise.pairs.map((pair, index) => select(pair.label, index, options));
        break;
      }
      case 'ordering': {
        const options = optionsFor(exercise.items);
        fields = exercise.items.map((_, index) => select('Posição ' + (index + 1), index, options));
        break;
      }
      default:
        fields = [field('Sua resposta', 'response', '', {required:'', maxlength:2000})];
    }
    editor = form('Verificar', data => {
      const response = data.response ?? fields.map((_, index) => data['field-' + index]);
      if ([response].flat().some(value => !value?.trim())) {
        announce('Preencha todos os campos para verificar sua resposta.');
        return;
      }
      objective(response);
    }, fields);
  }

  const section = card(
    exercise.difficulty && text('Dificuldade · ' + exercise.difficulty, 'eyebrow'),
    el(exercise.heading === 'h2' ? 'h2' : 'h3', {}, exercise.prompt),
    editor, feedback, details, retry,
    exercise.reviewSection && text('Retome · ' + exercise.reviewSection, 'muted'),
    due);
  section.dataset.exerciseType = exercise.type;
  section.dataset.exerciseId = exercise.id ?? key?.split('/').at(-1) ?? '';
  return section;
}
