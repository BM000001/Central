import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import {describe, schedule} from '../src/planner.mjs';

const root = new URL('../editorial/', import.meta.url);
const file = name => new URL(name, root);
const json = name => JSON.parse(readFileSync(file(name), 'utf8'));
const catalog = json('catalog.json');
const index = json('index.json');
const exam = json('exam.json');
const audit = json('audit.json');

test('núcleo, complementos, calendário e 41 tópicos sem colisões', () => {
  assert.equal(catalog.materials, 89);
  assert.equal(catalog.pending.length, 0);
  const modules = new Set(catalog.modules.map(row => row.uid));
  assert.equal(modules.size, 89);
  assert.equal(index.items.length, 122);
  assert.equal(new Set(index.items.map(row => row.uid)).size, index.items.length);
  assert.equal(exam.questions.length, 41);
  const cpor = new Set([...modules].filter(uid => uid.startsWith('cpor:')));
  assert.deepEqual(new Set(exam.questions.map(q => q.moduleUid)), cpor);
  assert.deepEqual(new Set([...schedule].flatMap(day => (day.checkpoints ?? []).map(id =>
    'cpor:' + (id.startsWith('R') ? 'CPOR-RED-' + id.slice(1) : id)))), cpor);
  const byUid = new Set(index.items.map(row => row.uid));
  for (const day of schedule) {
    for (const id of [day.primary, day.companion, ...day.optional].filter(Boolean)) {
      const [, route] = describe(id, day);
      if (route.startsWith('acervo/')) assert.ok(byUid.has(route.split('/')[1]), day.date + ' ' + route);
    }
  }
  assert.deepEqual(audit.brokenInline, []);
});

test('preservação dos arquivos, aulas, questões e originais aprovados', () => {
  const {assets} = json('assets.json');
  assert.equal(assets.length, 95);
  assert.equal(assets.filter(row => row.mime === 'application/pdf').length, 6);
  for (const {path, sha256, bytes} of assets) {
    const data = readFileSync(file(path));
    assert.equal(data.length, bytes, path);
    assert.equal(createHash('sha256').update(data).digest('hex'), sha256, path);
  }
  for (const row of index.items) {
    const item = json('items/' + row.uid.replace(':','/') + '.json');
    assert.equal(row.uid, item.uid);
    if (item.markdown) {
      assert.ok(item.html.length > 100);
      assert.ok(existsSync(file('sources/' + item.markdown)));
    }
    if (row.uid.startsWith('ingles:')) {
      for (const session of [1,2,3]) {
        assert.ok(item.questions.some(q => q.session === session), row.uid);
      }
    }
    const ids = new Set();
    for (const question of item.questions ?? []) {
      assert.ok(!ids.has(question.id), row.uid + ' ' + question.id);
      ids.add(question.id);
      if (question.options?.length) {
        assert.ok(Number.isInteger(question.answerIndex) && question.answerIndex >= 0 && question.answerIndex < question.options.length, question.id);
      } else {
        assert.ok(question.modelAnswer, question.id);
      }
    }
  }
  const resources = json('resources.json').resources;
  assert.equal(new Set(resources.map(x => x.id)).size, resources.length);
  assert.ok(resources.find(r => r.id === 'PUB-A03').assetUrl.endsWith('/A03-PLoS-original.pdf'));
  assert.match(resources.find(r => r.id === 'PUB-A09').canonicalUrl, /^https:\/\/revistapesquisa\.fapesp\.br\//);
  assert.match(resources.find(r => r.id === 'PUB-A09-GENTRY').canonicalUrl, /^https:\/\/www\.cs\.cmu\.edu\//);
});
