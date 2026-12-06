import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bibleBooks, bibleReference} from '../data/bible.mjs';
import {books} from '../data/legacy.mjs';
import {decode, emptyState, importReadingHistory, grantXP} from '../src/state.mjs';

test('the physical shelf and authorized reader have no assumed progress', () => {
  assert.equal(books.length, 22);
  assert.ok(!books.includes('Dr. Stone'));
  assert.equal(bibleBooks.length, 66);
  const state = emptyState();
  assert.deepEqual(state.books, {});
  assert.equal(state.bible, null);
  assert.deepEqual(state.bibleHistory, []);
});

test('Scripture links use the recorded edition, chapter and range', () => {
  assert.equal(bibleReference('Gênesis', '1', '1-5'), 'https://www.bible.com/pt/bible/129/GEN.1.1-5.NVI');
  assert.equal(bibleReference('1 Samuel', '1'), 'https://www.bible.com/pt/bible/129/1SA.1.NVI');
  assert.equal(bibleReference('Gênesis', '51'), null);
  assert.equal(bibleReference('Gênesis', '1', '5-1'), null);
});

test('private reading import does not replace existing status, position or session', () => {
  const state = emptyState();
  const existing = {
    position: '87',
    sessions: [{id: 'example', date: '2026-12-04', text: 'Example'}],
    readingStatus: 'Em andamento'
  };
  state.books.Frankenstein = existing;
  importReadingHistory(state, {
    kind: 'central-reading-history', version: 1,
    finished: ['Frankenstein', 'Exemplo: A & B'], unfinished: ['Outro']
  });
  assert.deepEqual(state.books.Frankenstein, existing);
  assert.deepEqual(state.books['Exemplo: A & B'], {position:'', sessions:[], readingStatus:'Concluído'});
  assert.deepEqual(state.books.Outro, {position:'', sessions:[], readingStatus:'Inacabado'});
  assert.equal(decode(state), state);
});

test('private reading import rejects conflicting statuses and forbidden object keys', () => {
  const state = emptyState();
  for (const [finished, unfinished] of [[['Mesmo'], ['Mesmo']], [['__proto__'], []], [['toString'], []]]) {
    assert.throws(() => importReadingHistory(state, {kind:'central-reading-history',version:1,finished,unfinished}));
    assert.deepEqual(state.books, {});
  }
});

test('earlier version 1 backups remain valid without a passage history', () => {
  const {bibleHistory, ...legacy} = emptyState();
  assert.equal(decode(legacy), legacy);
  assert.throws(() => decode({...legacy, bibleHistory: [{date: '2026-12-04'}]}));
});

test('one evidence can receive only the highest assigned XP category', () => {
  const state = emptyState();
  grantXP(state, 'evidence', 'micro');
  grantXP(state, 'evidence', 'assessment');
  grantXP(state, 'evidence', 'session');
  assert.deepEqual(state.ledger, {evidence: 50});
  assert.throws(() => grantXP(state, 'evidence', 'toString'));
});
