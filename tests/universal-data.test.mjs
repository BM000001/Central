import {readdirSync, readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {asExercise, decodeLearningIndex, decodeLearningItem, safeLink} from '../src/learning-schema.mjs';
import {validateExercise} from '../src/learning-exercises.mjs';

const root = new URL('../', import.meta.url);
const bytes = path => readFileSync(new URL(path, root));
const json = path => JSON.parse(bytes(path));
const compact = /<\/?\s*(?:details|summary)\b/i;
const base = json('editorial/index.json');
const migrated = decodeLearningIndex(json('editorial/learning/index.json'));
const audit = json('editorial/learning/audit.json');
const readItem = (area, uid) => area + '/' + uid.replace(':','/') + '.json';

test('todos os materiais e IDs existentes têm fichas compatíveis e originais verificáveis', () => {
  const entries = new Map(audit.items.map(row => [row.uid,row]));
  assert.deepEqual(migrated.items.map(item => item.uid), base.items.map(item => item.uid));
  let structured = 0;
  for (const {uid} of migrated.items) {
    const source = readItem('editorial/items',uid);
    const original = json(source);
    const item = decodeLearningItem(json(readItem('editorial/learning/items',uid)),uid);
    const questions = item.blocks.flatMap(block => block.exercise ? [block.exercise] : []);
    const ids = new Set(questions.map(question => question.id));
    assert.equal(item.title, original.title, uid);
    assert.ok((original.questions || []).every(q => ids.has(q.id)), uid + ' · perdeu questão ou ID');
    assert.equal(ids.size, questions.length, uid + ' · ID repetido');
    assert.ok(questions.every(q => validateExercise(asExercise(q))), uid);
    assert.ok(!item.blocks.some(b => b.html && compact.test(b.html)), uid);
    assert.equal(entries.get(uid).sourceSha256, createHash('sha256').update(bytes(source)).digest('hex'), uid);
    structured += questions.length;
  }
  assert.equal(structured, 584);
});

test('componentes retráteis não voltam às páginas nem às fichas dos guias', () => {
  const dynamicRetractable = /\bel\(\s*['"`](?:details|summary)['"`]|(?:aria-expanded|data-accordion)\s*[:=]/i;
  const files = ['index.html', ...readdirSync(new URL('../src/',import.meta.url))
    .filter(file => file.endsWith('.mjs')).map(file => 'src/' + file)];
  for (const file of files) {
    const content = bytes(file).toString();
    assert.doesNotMatch(content, compact,file);
    assert.doesNotMatch(content,dynamicRetractable,file);
  }
  for (const guide of audit.guides) {
    const file = 'editorial/guides/' + guide.id + '.json';
    assert.doesNotMatch(json(file).html,compact,file);
  }
});

test('esquema aceita fichas externas em modelos distintos e recusa formatos incompatíveis', () => {
  const fixtures = readdirSync(new URL('./fixtures/learning/', import.meta.url))
    .map(file => json('tests/fixtures/learning/' + file));
  const index = {schemaVersion:1, items:fixtures};
  assert.equal(decodeLearningIndex(index),index);
  assert.deepEqual(new Set(fixtures.map(fixture => fixture.model)),new Set(['language','workshop','video']));
  assert.equal(new Set(fixtures.flatMap(fixture => fixture.blocks.flatMap(block => block.exercise ? [block.exercise.type] : []))).size,8);
  for (const item of fixtures) assert.equal(decodeLearningItem(item,item.uid),item);
  const item = fixtures[0];
  assert.throws(() => decodeLearningItem({...item,schemaVersion:2},item.uid),/incompatível/);
  assert.throws(() => decodeLearningItem({...item,blocks:[{type:'javascript'}]},item.uid),/incompatível/);
  assert.throws(() => decodeLearningItem({...item,blocks:[{type:'image',src:'javascript:alert(1)',alt:'x'}]},item.uid),/incompatível/);
  assert.throws(() => decodeLearningItem({...item,blocks:[{type:'exercise',exercise:{type:'choice',id:'A',prompt:'X'}}]},item.uid),/incompatível/);
  assert.equal(safeLink('javascript:alert(1)'),null);
  assert.equal(safeLink('https://user:secret@example.com/'),null);
});
