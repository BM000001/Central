import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catalogue} from '../data/catalog.mjs';
import {topics} from '../data/cpor.mjs';
import {units} from '../data/english.mjs';
import {dateAfter, season, seasonStart, seasonEnd} from '../data/season.mjs';
import {schedule, describe} from '../src/planner.mjs';
import {decode, emptyState, createStore, legacyKey, storageKey, grantXP, setActivity, statusOf, submitAttempt, recoveryFor, slotKey} from '../src/state.mjs';

test('catálogo, temporadas e cobertura oficial', () => {
  assert.equal(catalogue.length, 81);
  assert.equal(new Set(catalogue.map(row => row.id)).size, 81);
  assert.ok(!catalogue.some(row => ['D01','D02'].includes(row.id)));
  assert.match(catalogue.find(row => row.id === 'A05').source, /0189428/);
  assert.equal(catalogue.find(row => row.id === 'A09').status, 'Proposto');
  assert.equal(season.length, 59);
  assert.equal(season.at(-1).date, seasonEnd);
  season.forEach(({date, rest}, i) => {
    assert.equal(date, dateAfter(seasonStart, i));
    const weekday = new Date(date + 'T12:00Z').getUTCDay();
    if (weekday === 0 || weekday === 6) assert.ok(rest);
  });
  assert.deepEqual(new Set(schedule.flatMap(day => day.checkpoints ?? [])), new Set(topics.map(topic => topic.id)));
  assert.deepEqual(new Set(season.flatMap(day => day.companion ? [day.companion] : [])),
    new Set(units.flatMap(unit => unit.sessions.map((session, i) => unit.id + '.' + (i + 1)))));
  assert.equal(describe('E01.1')[1], 'acervo/ingles:E01/1');
  assert.ok(topics.every(topic => topic.theory && topic.example && topic.questions.length === 2));
});

test('estado da atividade, limite de retomada e fins de semana protegidos', () => {
  const state = emptyState();
  const key = slotKey('2026-12-07', 'diagnostic');
  assert.equal(statusOf(state, key), 'Planejada');
  assert.throws(() => setActivity(state, key, 'Concluída', '2026-12-07'));
  setActivity(state, key, 'Iniciada', '2026-12-07');
  setActivity(state, key, 'Pausada', '2026-12-07');
  setActivity(state, key, 'Adiada', '2026-12-07');
  assert.equal(recoveryFor(state, '2026-12-08').key, key);
  assert.equal(recoveryFor(state, '2026-12-12'), null);
  assert.equal(recoveryFor(state, '2026-12-15'), null);
  setActivity(state, key, 'Iniciada', '2026-12-08');
  setActivity(state, key, 'Concluída', '2026-12-08');
  setActivity(state, key, 'Revisada', '2026-12-09');
  assert.equal(statusOf(state, key), 'Revisada');
});

test('revisão preserva tentativa original e XP deduplicado', () => {
  const state = emptyState();
  const key = 'EN/E01.1/1';
  submitAttempt(state, key, false, '2026-12-07');
  submitAttempt(state, key, true, '2026-12-08');
  submitAttempt(state, key, true, '2026-12-09');
  assert.deepEqual(state.attempts[key].history.map(row => row.correct), [false, true, true]);
  assert.equal(state.attempts[key].due, '2026-12-12');
  grantXP(state, 'F01', 'micro');
  grantXP(state, 'F01', 'micro');
  assert.deepEqual(state.ledger, {F01:10});
  assert.equal(decode(state), state);
});

test('migração conserva o original e expõe diário e posições confirmadas', () => {
  const old = {notes:[{date:'2026-12-04', text:'nota', title:'Antiga'}], book:'Frankenstein', page:'23', bible:'Êxodo 7:2', done:{example:{xp:20}}};
  const data = new Map([[legacyKey, JSON.stringify(old)]]);
  const storage = {getItem:key => data.get(key), setItem:(key, value) => data.set(key, value)};
  const store = createStore(storage);
  assert.deepEqual(store.state.legacy, old);
  assert.equal(store.state.diary[0].body, 'nota');
  assert.equal(store.state.books.Frankenstein.position, '23');
  assert.equal(store.state.bible.chapter, '7');
  store.commit(state => {state.minutes = 45;});
  assert.equal(decode(JSON.parse(data.get(storageKey))).minutes, 45);
  assert.throws(() => store.commit({version:1}));
  assert.throws(() => decode({...emptyState(), records:{finance:[{amount:100}]}}));
});

test('falha de armazenamento ainda deixa exportar a sessão em memória', () => {
  const store = createStore({getItem(){return null;},setItem(){throw Error();}});
  store.commit(state => {state.minutes = 40;});
  assert.equal(store.state.minutes, 40);
  assert.match(store.warning, /backup/);
});

test('preserva armazenamento ilegível até restauração explícita', () => {
  let value = '{"version":';
  const store = createStore({getItem:key => key === storageKey ? value : null, setItem:(_, next) => {value = next;}});
  assert.equal(store.unreadable, value);
  assert.throws(() => store.commit(state => {state.minutes = 90;}), /ilegíveis/);
  assert.equal(value, '{"version":');
  store.commit({...emptyState(), minutes:45});
  assert.equal(decode(JSON.parse(value)).minutes, 45);
  assert.equal(store.unreadable, undefined);
});

test('uma aba desatualizada não sobrescreve o outro registro', () => {
  const data = new Map();
  const storage = {getItem:key => data.get(key), setItem:(key, value) => data.set(key, value)};
  const first = createStore(storage);
  const second = createStore(storage);
  first.commit(state => {state.draft.body = 'Rascunho';});
  assert.throws(() => second.commit(state => {state.minutes = 80;}), /outra aba/);
  assert.equal(createStore(storage).state.draft.body, 'Rascunho');
});

test('recupera um complemento adiado sem abrir os descansos', () => {
  const state = emptyState();
  const key = slotKey('2026-12-07', 'E01.1');
  setActivity(state, key, 'Adiada', '2026-12-07');
  assert.equal(recoveryFor(state, '2026-12-08').key, key);
  assert.equal(recoveryFor(state, '2026-12-12'), null);
});
