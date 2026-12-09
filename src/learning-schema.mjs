import {validateExercise} from './learning-exercises.mjs';

export const learningVersion = 1;
const uidPattern = /^[a-z][a-z0-9-]*:[A-Z0-9][A-Z0-9-]*$/;
const identifier = /^[\p{L}\p{N} .:@/_-]+$/u;
const assetPattern = /^\.\/editorial\/(?:files|prototype)\/(?:[\p{L}\p{N}._%+-]+\/)*[\p{L}\p{N}._%+-]+$/u;
const simulatorPath = /^\.\/editorial\/files\/recursos\/[A-Z0-9]+-[a-z-]+\.html$/;
const string = value => typeof value === 'string' && Boolean(value.trim());
const strings = list => Array.isArray(list) && list.length > 0 && list.every(string);
const maybe = (value, valid) => value == null || valid(value);
export const validUid = value => typeof value === 'string' && uidPattern.test(value);
export const localAsset = value => typeof value === 'string' && assetPattern.test(value) &&
  !/%(?:2f|5c|2e|25)/i.test(value) && !/(?:^|\/)\.{1,2}(?:\/|$)/.test(value.slice(2));
export function safeLink(value) {
  if (!string(value)) return null;
  if (localAsset(value) || /^\.\/editorial\/sources\/(?:[\w.-]+\/)*[\w.-]+\.md$/.test(value) && !value.includes('/../')) return value;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch { /* Relative links require an explicit scope. */ }
  return null;
}

export const models = Object.freeze({
  dossier:'Dossiê', lesson:'Aula', language:'Idioma', workshop:'Oficina',
  exercise:'Exercícios', exam:'Simulado', video:'Vídeo educativo', audiobook:'Audiolivro',
  podcast:'Podcast', film:'Filme', article:'Artigo', challenge:'Desafio prático'
});
const label = block => maybe(block.title, string);
const labeledItems = block => label(block) && strings(block.items);
const reference = ref => Boolean(ref && string(ref.title || ref.url) && maybe(ref.url, safeLink));
function image(block) {
  return localAsset(block.src) && string(block.alt) && label(block) && maybe(block.caption, string);
}
function embedded(resource) {
  if (!resource.embed) return true;
  const {provider, videoId, policy} = resource.embed;
  return provider === 'youtube' && typeof videoId === 'string' && /^[A-Za-z0-9_-]{11}$/.test(videoId) &&
    ['allowed','external-only'].includes(policy);
}
export function validResource(r) {
  return Boolean(r && string(r.id) && identifier.test(r.id) && string(r.kind) && string(r.title) &&
    maybe(r.assetUrl, localAsset) && maybe(r.canonicalUrl, safeLink) && maybe(r.fallbackUrl, safeLink) &&
    (r.kind !== 'simulador' || !r.assetUrl || simulatorPath.test(r.assetUrl)) && embedded(r) &&
    maybe(r.moduleUids, value => Array.isArray(value) && value.every(validUid)));
}

const blockValidators = {
  richText: b => string(b.html) && label(b),
  image,
  diagram: image,
  map: image,
  video: b => validResource({...b.resource, kind:'video'}),
  audio: b => validResource({...b.resource, kind:'audio'}),
  resource: b => validResource(b.resource),
  references: b => label(b) && Array.isArray(b.entries) && b.entries.length > 0 && b.entries.every(reference),
  quote: b => string(b.text) && maybe(b.credit, string),
  example: b => string(b.text) && maybe(b.solution, string) && label(b),
  timeline: b => label(b) && Array.isArray(b.entries) && b.entries.length > 0 &&
    b.entries.every(e => e && string(e.when) && string(e.text)),
  table: b => label(b) && strings(b.columns) && Array.isArray(b.rows) &&
    b.rows.every(row => Array.isArray(row) && row.length === b.columns.length && row.every(cell => typeof cell === 'string')),
  materials: labeledItems,
  steps: labeledItems,
  checklist: b => labeledItems(b) && string(b.id) && identifier.test(b.id),
  simulation: b => validResource({...b.resource,kind:'simulador'}),
  exercise: b => validQuestion(b.exercise),
  assessment: b => validQuestion(b.exercise)
};

export function asExercise(question) {
  if (Array.isArray(question.options) && Number.isInteger(question.answerIndex)) return {...question,type:'choice'};
  if (question.modelAnswer && !['essay','problem'].includes(question.type)) {
    const points = Array.isArray(question.rubric) && question.rubric.length ? question.rubric : [
      'Compare a conclusão com a resposta de referência.',
      'Identifique uma diferença de raciocínio ou um ponto que merece revisão.'
    ];
    return {...question,type:'essay',rubric:points};
  }
  return question;
}

function validQuestion(q) {
  return Boolean(q && string(q.id) && identifier.test(q.id) && validateExercise(asExercise(q)));
}

function fail(description) {
  throw new Error('Contrato do acervo incompatível: ' + description);
}

export function decodeLearningIndex(input) {
  if (input?.schemaVersion !== learningVersion || !Array.isArray(input.items)) fail('índice');
  const ids = new Set();
  for (const row of input.items) {
    if (!row || !validUid(row.uid) || row.uid.split(':')[1] !== row.id || !string(row.title) ||
      !string(row.category) || !Object.hasOwn(models, row.model) || ids.has(row.uid) ||
      !maybe(row.minutesEstimate, n => Number.isInteger(n) && n > 0)) fail('registro de índice');
    ids.add(row.uid);
  }
  return input;
}

export function decodeLearningItem(input, uid) {
  decodeLearningIndex({schemaVersion:input?.schemaVersion,items:[input]});
  if (input.uid !== uid || !Array.isArray(input.blocks) || !input.blocks.length ||
    !maybe(input.sessions, n => Array.isArray(n) || (Number.isInteger(n) && n > 0 && n <= 30))) fail('material ' + uid);
  const ids = new Set();
  for (const [i, block] of input.blocks.entries()) {
    if (!block || !Object.hasOwn(blockValidators, block.type) || !blockValidators[block.type](block) ||
      !maybe(block.session, n => Number.isInteger(n) && n > 0 && n <= 30)) fail(uid + ', bloco ' + (i + 1));
    const id = block.exercise?.id;
    if (id && ids.has(id)) fail(uid + ', exercício repetido');
    if (id) ids.add(id);
  }
  return input;
}
