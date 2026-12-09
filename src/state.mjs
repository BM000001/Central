import {dateAfter, localDate, season} from '../data/season.mjs';

export const storageKey = 'central-2027-v1';
export const legacyKey = 'p27deck03';
export const activityStatuses = ['Planejada', 'Iniciada', 'Pausada', 'Concluída', 'Adiada', 'Revisada'];
const transitions = {
  Planejada: ['Iniciada', 'Adiada'],
  Iniciada: ['Pausada', 'Concluída', 'Adiada'],
  Pausada: ['Iniciada', 'Adiada'],
  Concluída: ['Revisada'],
  Adiada: ['Iniciada'],
  Revisada: []
};
const points = {micro: 10, session: 20, assessment: 50, mission: 100};
const delays = [1, 3, 7, 14];
const assessments = ['objective', 'self'];

export function emptyState() {
  return {
    version: 1, activity: {}, attempts: {}, ledger: {}, notebook: {}, records: {},
    diary: [], draft: {title: '', body: '', tags: ''}, books: {}, bible: null, bibleHistory: [],
    minutes: 30, legacy: null
  };
}

const object = value => value && typeof value === 'object' && !Array.isArray(value);
const str = value => typeof value === 'string';
const dayPattern = /^\d{4}-\d{2}-\d{2}$/;
const keyPattern = /^[\p{L}\p{N} .:@/_-]+$/u;
const date = value => {
  if (!str(value) || !dayPattern.test(value)) return false;
  const parsed = new Date(value + 'T12:00:00Z');
  return Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === value;
};
const safeKey = key => key && !Object.hasOwn(Object.prototype, key) && key !== 'prototype';
const bookTitle = title => str(title) && title.trim() === title && title.length <= 300 &&
  !/[\p{Cc}\p{Cf}]/u.test(title) && safeKey(title);
const map = (value, accept, acceptsKey = key => keyPattern.test(key) && safeKey(key)) =>
  object(value) && Object.entries(value).every(([key, entry]) => acceptsKey(key) && accept(entry));
const draft = value => object(value) && str(value.title) && str(value.body) && str(value.tags);
const textEntries = value => Array.isArray(value) && value.every(entry =>
  object(entry) && str(entry.id) && date(entry.date) && str(entry.text) &&
    (entry.position === undefined || str(entry.position)) &&
    (entry.minutes === undefined || Number.isInteger(entry.minutes) && entry.minutes >= 0 && entry.minutes <= 720)
);
export const readingStatuses = ['Em andamento', 'Inacabado', 'Concluído'];
const passage = value => object(value) && str(value.book) && str(value.chapter) &&
  str(value.verse) && str(value.note);
const record = value => object(value) && str(value.id) && date(value.date) &&
  str(value.title) && str(value.amount) && str(value.notes) && str(value.type);

export function decode(input) {
  if (!object(input)) throw new Error('Backup inválido.');
  if (input.schema === 3 && object(input.state)) return migrate(input.state);

  if (input.version !== 1 || !Number.isInteger(input.minutes) || input.minutes < 0 || input.minutes > 720 ||
      !map(input.activity, item => object(item) && activityStatuses.includes(item.status) && date(item.changed) &&
        (item.replacement === undefined || str(item.replacement))) ||
      !map(input.attempts, item => object(item) && Array.isArray(item.history) && item.history.every(event =>
        object(event) && date(event.date) && typeof event.correct === 'boolean' &&
        (event.assessment === undefined || assessments.includes(event.assessment))) &&
        (item.due === null || date(item.due)) && Number.isInteger(item.streak) && item.streak >= 0) ||
      !map(input.ledger, value => Object.values(points).includes(value)) ||
      !map(input.notebook, str) || !map(input.records, rows => Array.isArray(rows) && rows.every(record)) ||
      !Array.isArray(input.diary) || !input.diary.every(entry => draft(entry) && date(entry.date) && str(entry.id)) ||
      !draft(input.draft) ||
      !map(input.books, item => object(item) && str(item.position) && textEntries(item.sessions) &&
        (item.readingStatus === undefined || ['', ...readingStatuses].includes(item.readingStatus)), bookTitle) ||
      !(input.bible === null || passage(input.bible)) ||
      (input.bibleHistory !== undefined && (!Array.isArray(input.bibleHistory) ||
        !input.bibleHistory.every(entry => passage(entry) && str(entry.id) && date(entry.date)))) ||
      !(input.legacy === null || object(input.legacy))) {
    throw new Error('Backup inválido ou de versão incompatível.');
  }
  return input;
}

export function migrate(previous) {
  if (!object(previous)) throw new Error('Registros anteriores inválidos.');
  const state = emptyState();
  state.legacy = previous;
  if (Array.isArray(previous.notes)) {
    state.diary = previous.notes.flatMap((entry, index) =>
      object(entry) && str(entry.text) && date(entry.date)
        ? [{id: 'legacy-' + index, date: entry.date, title: str(entry.title) ? entry.title : '', body: entry.text, tags: ''}]
        : []
    );
  }
  if (str(previous.book) && str(previous.page) && previous.page.trim() && bookTitle(previous.book)) {
    state.books[previous.book] = {position: previous.page, sessions: []};
  }
  if (str(previous.bible) && previous.bible.trim()) {
    const match = previous.bible.match(/^(.+?)\s+(\d+)(?::(\S+))?$/);
    state.bible = match
      ? {book: match[1], chapter: match[2], verse: match[3] ?? '', note: ''}
      : {book: '', chapter: '', verse: '', note: 'Posição anterior a confirmar — ' + previous.bible};
  }
  return decode(state);
}

export function importReadingHistory(state, history) {
  if (!object(history) || history.kind !== 'central-reading-history' || history.version !== 1 ||
      ![history.finished, history.unfinished].every(list => Array.isArray(list) && list.every(bookTitle))) {
    throw new Error('Histórico de leitura incompatível.');
  }
  const finished = new Set(history.finished);
  if (history.unfinished.some(title => finished.has(title))) {
    throw new Error('O mesmo livro aparece como concluído e inacabado.');
  }
  for (const [titles, readingStatus] of [[finished, 'Concluído'], [new Set(history.unfinished), 'Inacabado']]) {
    for (const title of titles) {
      const current = state.books[title] ?? {position: '', sessions: []};
      state.books[title] = {...current, readingStatus: current.readingStatus || readingStatus};
    }
  }
}

export function createStore(storage) {
  let current = emptyState();
  let warning = '';
  let unreadable;
  let persisted;
  try {
    persisted = storage.getItem(storageKey);
    const previous = persisted == null ? storage.getItem(legacyKey) : null;
    if (persisted != null) {
      unreadable = persisted;
      current = decode(JSON.parse(persisted));
    } else if (previous) {
      unreadable = previous;
      current = migrate(JSON.parse(previous));
    }
    unreadable = undefined;
  } catch {
    warning = 'O navegador não pôde carregar os dados. Confira a recuperação em Ajustes.';
  }

  function persist(next) {
    try {
      const payload = JSON.stringify(next);
      storage.setItem(storageKey, payload);
      persisted = payload;
      warning = '';
      unreadable = undefined;
    } catch {
      warning = 'Alterações apenas nesta sessão. Exporte o backup antes de fechar.';
    }
  }
  if (persisted == null && current.legacy) persist(current);
  return {
    get state() { return current; },
    get warning() { return warning; },
    get unreadable() { return unreadable; },
    commit(update) {
      if (unreadable !== undefined && typeof update === 'function') {
        throw new Error('Dados locais ilegíveis. Exporte o registro original ou restaure um backup em Ajustes.');
      }
      let latest = persisted;
      try { latest = storage.getItem(storageKey); } catch { /* The session still supports export. */ }
      if (latest !== persisted && typeof update === 'function') {
        throw new Error('Os dados mudaram em outra aba. Exporte esta sessão se necessário e recarregue antes de continuar.');
      }
      const next = typeof update === 'function' ? structuredClone(current) : structuredClone(decode(update));
      if (typeof update === 'function') update(next);
      decode(next);
      persist(next);
      current = next;
      return next;
    }
  };
}

export const slotKey = (day, id) => day + '/' + id;
export const statusOf = (state, key) => state.activity[key]?.status ?? 'Planejada';
export const actionsFor = (state, key) => transitions[statusOf(state, key)];
export function setActivity(state, key, next, today = localDate()) {
  if (!actionsFor(state, key).includes(next)) throw new Error('Transição indisponível.');
  state.activity[key] = {...state.activity[key], status: next, changed: today};
}

export function submitAttempt(state, id, correct, on = localDate(), assessment) {
  if (!str(id) || !keyPattern.test(id) || !safeKey(id) || typeof correct !== 'boolean' || !date(on) ||
      (assessment !== undefined && !assessments.includes(assessment))) {
    throw new Error('Tentativa inválida.');
  }
  const old = state.attempts[id] ?? {history: [], streak: 0, due: null};
  const streak = correct ? old.streak + 1 : 0;
  const interval = delays[Math.min(Math.max(streak - 1, 0), delays.length - 1)];
  const event = {date:on, correct};
  if (assessment) event.assessment = assessment;
  state.attempts[id] = {history:[...old.history, event], streak, due:dateAfter(on, interval)};
}

export function grantXP(state, id, kind) {
  if (!Object.hasOwn(points, kind)) throw new Error('Categoria de XP inválida.');
  state.ledger[id] = Math.max(state.ledger[id] ?? 0, points[kind]);
}

export function recoveryFor(state, day) {
  const eligible = season.find(entry => entry.date === day);
  if (!eligible || eligible.rest || state.minutes < 20) return null;
  return season.filter(entry => entry.date < day && entry.date >= dateAfter(day, -7) && entry.primary)
    .reverse().flatMap(entry => [entry.primary, entry.companion].filter(Boolean)
      .map(id => ({id, date: entry.date, key: slotKey(entry.date, id)})))
    .find(entry => statusOf(state, entry.key) === 'Adiada') ?? null;
}
