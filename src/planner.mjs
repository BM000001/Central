import {loadEditorial, loadView, readQueue} from './editorial.mjs';
import {el, text, card, nav, button, form, field, dateLabel} from './dom.mjs';
import {actionsFor, recoveryFor, setActivity, slotKey, statusOf} from './state.mjs';
import {dateAfter, season} from '../data/season.mjs';
import {catalogueById} from '../data/catalog.mjs';
import {units} from '../data/english.mjs';
import {topics} from '../data/cpor.mjs';

const special = {
  plan: ['Conferir pendências acadêmicas e definir disponibilidade', 'studies', 15],
  diagnostic: ['Diagnóstico inicial CPOR', 'cpor/diagnostic/0', 20],
  simulation: ['Simulado CPOR dos tópicos estudados', 'simulado', 30],
  review: ['Revisar respostas vencidas do CPOR', 'revisao', 20],
  reflection: ['Revisão da temporada no caderno', 'today-reflection', 20]
};
const areaPrefixes = {history:'H', geo:'G', math:'M', portuguese:'P', essay:'R'};
const scheduledTopics = {
  history: ['H01','H02','H03','H04','H05','H06','H07','H08','H09'],
  geo: ['G01','G02','G03','G04','G05','G06','G07','G08','G09','G10','G11','G12'],
  math: ['M01','M02','M03','M04','M05','M06','M07','M08','M09','M10'],
  portuguese: ['P01','P02','P03','P04','P05','P06','P07'],
  essay: ['R01','R02','R03']
};
const counts = Object.fromEntries(Object.keys(areaPrefixes).map(key => [key, 0]));
export const schedule = season.map((entry, index) => {
  const code = entry.primary;
  if (!areaPrefixes[code]) return entry;
  const list = scheduledTopics[code];
  const daysLeft = season.slice(index).filter(day => day.primary === code).length;
  const remaining = list.length - counts[code];
  const amount = Math.max(1, Math.ceil(remaining / daysLeft));
  const coverage = list.slice(counts[code], counts[code] + amount);
  counts[code] += amount;
  return {...entry, checkpoints: coverage};
});

const topicRoute = id => 'acervo/cpor:' + (id.startsWith('R') ? 'CPOR-RED-' + id.slice(1) : id);
const extras = {A:'artigos', B:'dossies', C:'literatura', D:'escuta', F:'habilidades', G:'cultura', H:'cinema', M:'missoes'};

export function describe(id, day) {
  if (Object.hasOwn(special, id)) return special[id];
  if (Object.hasOwn(areaPrefixes, id)) {
    const first = day?.checkpoints?.[0];
    if (id === 'essay' && !first) {
      return day?.date === '2027-01-21'
        ? ['Redação · escrever a versão independente', topicRoute('R02'), 35]
        : ['Redação · revisar encadeamento e norma formal', topicRoute('R03'), 25];
    }
    const topic = topics.find(entry => entry.id === first);
    return [topic?.title ?? 'CPOR', topic ? topicRoute(first) : 'explorar/cpor', 25];
  }
  if (/^E\d\d\.\d$/.test(id)) {
    const [unitId, i] = id.split('.');
    const unit = units.find(unit => unit.id === unitId);
    return ['Inglês · ' + unit.sessions[Number(i) - 1][0], 'acervo/ingles:' + unitId + '/' + i, 20];
  }
  return [catalogueById[id]?.title ?? id, extras[id[0]] ? 'acervo/' + extras[id[0]] + ':' + id : 'item/' + id, 15];
}

const minutesFor = (state, date) => Number(state.notebook['time/' + date] ?? state.minutes);

function suggestRecovery(state, day, today) {
  const minutes = minutesFor(state, day.date);
  if (day.date !== today || day.rest || minutes < 20) return null;
  const claimed = state.notebook['recovery/' + today];
  if (claimed) {
    const [date, id] = claimed.split('/');
    const source = schedule.find(entry => entry.date === date && [entry.primary, entry.companion].includes(id));
    const active = ['Iniciada', 'Pausada'].includes(statusOf(state, claimed));
    return source && active ? {day:source, id} : null;
  }
  const postponed = recoveryFor({...state, minutes}, day.date);
  if (postponed) return {day:schedule.find(entry => entry.date === postponed.date), id:postponed.id};
  const previous = schedule.findLast(entry => entry.date < today && entry.date >= dateAfter(today, -3) &&
    entry.primary && entry.checkpoints?.length && !state.notebook['rest/' + entry.date] &&
    ['Planejada', 'Pausada', 'Iniciada'].includes(statusOf(state, slotKey(entry.date, entry.primary))));
  return previous ? {day:previous, id:previous.primary} : null;
}

function session(ctx, id, day, role, item) {
  const key = slotKey(day.date, id);
  const stored = ctx.state.activity[key];
  const replacement = day.companion && stored?.replacement === day.companion ? stored.replacement : null;
  const [title, route, duration] = item
    ? [item.title, 'acervo/' + item.uid, item.minutesEstimate]
    : describe(replacement ?? id, day);
  const canReplace = day.companion && statusOf(ctx.state, slotKey(day.date, day.companion)) === 'Planejada';
  const record = (next, message, refresh = true) => ctx.save(state => {
    setActivity(state, key, next, ctx.today);
    if (item) state.notebook['queue-plan/' + day.date] = item.uid;
    if (role === 'Retomada sugerida') state.notebook['recovery/' + ctx.today] = key;
  }, message, refresh);
  const allowed = actionsFor(ctx.state, key);
  const status = statusOf(ctx.state, key);
  const controls = [
    allowed.includes('Iniciada') && button(status === 'Planejada' ? 'Iniciar' : 'Continuar', () => {
      if (record('Iniciada', '', false)) ctx.go(route);
    }, 'primary'),
    status === 'Iniciada' && (role === 'Retomada sugerida'
      ? button('Continuar', () => {
        if (ctx.save(state => { state.notebook['recovery/' + ctx.today] = key; }, '', false)) ctx.go(route);
      }, 'primary')
      : nav('Continuar', route, 'primary')),
    allowed.includes('Pausada') && button('Pausar', () => record('Pausada', 'Atividade pausada.')),
    allowed.includes('Adiada') && button('Adiar', () => record('Adiada', 'Atividade adiada.')),
    allowed.includes('Concluída') && button('Concluir', () => record('Concluída', 'Conclusão registrada.')),
    allowed.includes('Revisada') && button('Marcar revisão', () => record('Revisada', 'Revisão registrada.'))
  ];
  return card(text(role, 'eyebrow'), el('h2', {}, title),
    text(duration + ' min estimados · ' + status, 'muted'),
    day.checkpoints?.length > 1 && !replacement && role === 'Prioridade' &&
      el('details', {}, el('summary', {}, 'Próximos tópicos, se tiver mais tempo'),
        el('ul', {}, day.checkpoints.slice(1).map(topicId => el('li', {},
          nav(topics.find(topic => topic.id === topicId).title, topicRoute(topicId)))))),
    el('div', {class:'actions'}, controls),
    role === 'Prioridade' && status === 'Planejada' && (replacement || canReplace) &&
      button(replacement ? 'Restaurar prioridade' : 'Substituir por ' + describe(day.companion, day)[0], () =>
        ctx.save(state => {
          state.activity[key] = {status:'Planejada', changed:ctx.today, ...(replacement ? {} : {replacement:day.companion})};
        }, 'Prioridade atualizada.')));
}

export function queueSuggestion(state, items, day, available) {
  const saved = state.notebook['queue-plan/' + day.date];
  if (saved) return items.find(item => item.uid === saved);
  const unavailable = new Set([...day.optional.map(id => describe(id, day)[1]), ...((day.checkpoints ?? []).map(topicRoute))]);
  for (const id of [day.primary, day.companion].filter(Boolean)) {
    unavailable.add(describe(id, day)[1].split('/').slice(0, 2).join('/'));
  }
  return readQueue(state).map(uid => items.find(item => item.uid === uid)).find(item =>
    item && item.minutesEstimate > 0 && item.minutesEstimate <= available &&
    !unavailable.has('acervo/' + item.uid) &&
    !Object.entries(state.activity).some(([key, entry]) => key.endsWith('/queue:' + item.uid) &&
      ['Concluída', 'Revisada'].includes(entry.status)));
}

export function planner(ctx, mode, value) {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value ?? '') ? value : ctx.today;
  const day = schedule.find(entry => entry.date === date);
  if (mode === 'calendar') return [ctx.title('Agenda', '59 dias · 4 de dezembro a 31 de janeiro'),
    el('ol', {class:'calendar'}, schedule.map(entry => el('li', {},
      nav(dateLabel(entry.date), 'today/' + entry.date),
      text(entry.rest || describe(entry.primary, entry)[0]))))];
  if (!day) return [ctx.title('Hoje', dateLabel(date)), text('A primeira temporada vai de 04/12/2026 a 31/01/2027.'),
    nav('Abrir a agenda da temporada', 'calendar')];
  const recovery = suggestRecovery(ctx.state, day, ctx.today);
  const minutes = minutesFor(ctx.state, date);
  const isRest = day.rest || ctx.state.notebook['rest/' + date];
  const commitmentKey = 'commitment/' + date;
  const commitment = ctx.state.notebook[commitmentKey] ?? '';
  const primaryKey = day.primary && slotKey(date, day.primary);
  const recoveryKey = 'ignore-recovery/' + date;
  const recovered = !isRest && !ctx.state.notebook[recoveryKey] && recovery;
  const activeBudget = (source, id, asRecovery = false) => {
    const data = ctx.state.activity[slotKey(source.date, id)];
    return ['Concluída', 'Revisada'].includes(data?.status) || (!asRecovery && data?.status === 'Adiada')
      ? 0 : describe(data?.replacement ?? id, source)[2];
  };
  const hasReplacement = ctx.state.activity[primaryKey]?.replacement === day.companion && Boolean(day.companion);
  const remaining = minutes - (day.primary ? activeBudget(day, day.primary) : 0) -
    (day.companion && !hasReplacement ? activeBudget(day, day.companion) : 0) -
    (recovered ? activeBudget(recovered.day, recovered.id, true) : 0);
  const queue = !isRest && (ctx.state.notebook['queue-plan/' + date] || (remaining > 0 && readQueue(ctx.state).length)) &&
    loadView(ctx, () => loadEditorial('index.json'), ({items}) => {
      const item = queueSuggestion(ctx.state, items, day, remaining);
      return item ? session(ctx, 'queue:' + item.uid, day, 'Sugestão da fila', item) : [];
    });
  return [ctx.title(date === ctx.today ? 'Hoje' : 'Plano do dia', dateLabel(date)),
    isRest ? card(el('h2', {}, day.rest || 'Descanso escolhido'), text('Seu tempo livre permanece disponível.'),
      !day.rest && button('Voltar ao plano', () => ctx.save(state => { delete state.notebook['rest/' + date]; }))) :
    [commitment && text('Se o compromisso ocupar o bloco de estudo, substitua a prioridade ou escolha descanso.'),
      minutes < 20 && text('Tempo curto. Você pode trocar a prioridade, abrir só a explicação ou descansar.'),
      recovered ? [
        session(ctx, recovered.id, recovered.day, 'Retomada sugerida'),
        button('Seguir o plano de hoje', () => ctx.save(state => { state.notebook[recoveryKey] = 'sim'; })),
        el('details', {}, el('summary', {}, 'Ver a prioridade original'), session(ctx, day.primary, day, 'Prioridade'))
      ] : session(ctx, day.primary, day, 'Prioridade'),
      day.companion && !hasReplacement && session(ctx, day.companion, day, 'Complemento'),
      button('Reservar o dia para descanso', () => ctx.save(state => { state.notebook['rest/' + date] = 'sim'; }))],
    queue,
    el('details', {'data-section':'date'}, el('summary', {}, 'Escolher outra data'),
      nav('Agenda completa', 'calendar'),
      form('Ir para a data', ({day}) => ctx.go('today/' + day), field('Data', 'day', date, {type:'date',required:''}))),
    el('details', {'data-section':'commitment'}, el('summary', {}, commitment ? 'Compromisso · ' + commitment : 'Registrar compromisso confirmado'),
      form('Guardar compromisso', ({commitment}) => ctx.save(state => {
        if (commitment.trim()) state.notebook[commitmentKey] = commitment.trim();
        else delete state.notebook[commitmentKey];
      }, 'Compromisso atualizado.'), field('Compromisso', 'commitment', commitment)),
      text('A seleção do CPOR só entra no calendário após confirmação.')),
    !day.rest && el('details', {'data-section':'time'}, el('summary', {}, 'Tempo disponível · ' + minutes + ' min'),
      form('Guardar tempo para esta data', ({minutes}) => ctx.save(state => {
        if (minutes === '') delete state.notebook['time/' + date];
        else state.notebook['time/' + date] = minutes;
      }, 'Tempo do dia atualizado.'), field('Minutos para este dia', 'minutes', ctx.state.notebook['time/' + date] ?? '', {type:'number',min:0,max:720,placeholder:String(ctx.state.minutes)}))),
    day.optional.length > 0 && card(el('h2', {}, 'Se sobrar tempo'),
      el('ul', {}, day.optional.map(id => el('li', {}, nav(describe(id, day)[0], describe(id, day)[1])))))];
}
