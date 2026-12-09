import {loadEditorial, loadLearningCatalog, loadView, readQueue} from './editorial.mjs';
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
const areas = {
  history:['historia', 'História'],
  geo:['geografia', 'Geografia'],
  math:['matematica', 'Matemática'],
  portuguese:['portugues', 'Português'],
  essay:['redacao', 'Redação']
};
const specialDescription = {
  plan:'Consulte as pendências de faculdade e ajuste o tempo que você tem para estudar.',
  diagnostic:'Responda às questões de sondagem para identificar os assuntos que merecem atenção no estudo.',
  simulation:'Pratique com questões autorais dos tópicos do CPOR que você já registrou como estudados.',
  review:'Volte às questões com revisão prevista até hoje e tente refazer o raciocínio.',
  reflection:'Escolha uma evidência do que aprendeu e registre no diário o próximo passo.'
};
const featuredSources = {
  'cpor:H01':['complementos/assets/H01-Frans-Post.jpg', 'Vista da ilha de Itamaracá · Frans Post'],
  'cpor:H07':['base/07/assets/H07-ferrez-terreiro.jpg', 'Terreiro de café · Marc Ferrez'],
  'cpor:G05':['base/07/assets/G05-USGS-Auburn.jpg', 'Carta topográfica de Auburn · USGS'],
  'cpor:M07':['base/07/assets/M07-kheops.jpg', 'Pirâmide de Quéops']
};
const dayFormatter = new Intl.DateTimeFormat('pt-BR', {
  weekday:'long', day:'numeric', month:'long', timeZone:'UTC'
});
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

function sessionContext(id, route, item) {
  if (item) return [item.uid.split(':')[0], item.category];
  const english = route.match(/^acervo\/ingles:(E\d{2})\/([123])$/);
  if (english) {
    return ['ingles', 'Inglês', units.find(unit => unit.id === english[1])?.sessions[Number(english[2]) - 1]?.[1]];
  }
  if (Object.hasOwn(areas, id)) {
    const topic = topics.find(entry => topicRoute(entry.id) === route);
    const description = topic?.id === 'M01'
      ? 'Veja como conjuntos agrupam elementos e como ler união, interseção e diferença.'
      : topic?.theory;
    return [...areas[id], description];
  }
  const label = ['diagnostic', 'simulation', 'review'].includes(id) ? 'CPOR'
    : id === 'reflection' ? 'Diário' : 'Faculdade';
  return ['formacao', label, specialDescription[id]];
}

function sessionVisual(route, featured) {
  const uid = route.match(/^acervo\/([a-z]+:[A-Z0-9-]+)/)?.[1];
  if (!uid) return null;
  const figure = el('figure', {class:featured ? 'ed-session-visual' : 'ed-session-thumb', hidden:''});
  function show(src, alt, caption, photo, fallback) {
    const picture = el('img', {alt, decoding:'async'});
    figure.classList.toggle('ed-session-photo', photo);
    picture.addEventListener('load', () => { figure.hidden = false; }, {once:true});
    if (fallback) picture.addEventListener('error', fallback, {once:true});
    figure.replaceChildren(picture, ...(caption ? [el('figcaption', {}, caption)] : []));
    picture.src = src;
  }
  function loadOriginal() {
    const [source, caption] = featuredSources[uid] ?? [];
    loadEditorial('items/' + uid.replace(':', '/') + '.json').then(item => {
      const src = source ? './editorial/files/' + source : item.visualUrl;
      if (!figure.isConnected || !src?.startsWith('./editorial/files/')) return;
      const fragment = document.createElement('template');
      fragment.innerHTML = item.html ?? '';
      const original = [...fragment.content.querySelectorAll('img')]
        .find(image => image.getAttribute('src') === src);
      show(src, original?.alt || 'Ilustração da aula ' + item.title, caption, Boolean(source));
    }).catch(() => {
      // Previously unopened figures may be unavailable offline; the plan still works.
    });
  }
  if (uid === 'cpor:M01') {
    show('./editorial/prototype/conjuntos.webp', 'Colagem de um diagrama de Venn e diagramas matemáticos em papel', null, true, loadOriginal);
  } else if (!featured && uid.startsWith('ingles:')) {
    show('./editorial/prototype/ingles-londres.webp', 'Colagem da torre do relógio de Westminster e da bandeira britânica', null, true, loadOriginal);
  } else {
    loadOriginal();
  }
  return figure;
}

function studyLink(ctx, label, route, date) {
  const link = nav(label, route);
  link.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    ctx.openStudy(route, date);
  });
  return link;
}

function session(ctx, id, day, role, item, planDate = day.date) {
  const key = slotKey(day.date, id);
  const stored = ctx.state.activity[key];
  const replacement = day.companion && stored?.replacement === day.companion ? stored.replacement : null;
  const [title, route, duration] = item
    ? [item.title, 'acervo/' + item.uid, item.minutesEstimate]
    : describe(replacement ?? id, day);
  const [area, category, description] = sessionContext(replacement ?? id, route, item);
  const featured = role === 'Prioridade' || role === 'Retomada sugerida';
  const canReplace = day.companion && statusOf(ctx.state, slotKey(day.date, day.companion)) === 'Planejada';
  const record = (next, message, refresh = true) => ctx.save(state => {
    setActivity(state, key, next, ctx.today);
    if (item) state.notebook['queue-plan/' + day.date] = item.uid;
    if (role === 'Retomada sugerida') state.notebook['recovery/' + ctx.today] = key;
  }, message, refresh);
  const allowed = actionsFor(ctx.state, key);
  const status = statusOf(ctx.state, key);
  const controls = [
    allowed.includes('Iniciada') && button(status === 'Planejada' ? (featured ? 'Começar estudo' : 'Iniciar') : 'Continuar', () => {
      if (record('Iniciada', '', false)) ctx.openStudy(route, planDate, key);
    }, 'primary'),
    status === 'Iniciada' && button('Continuar', () => {
      if (role !== 'Retomada sugerida' ||
          ctx.save(state => { state.notebook['recovery/' + ctx.today] = key; }, '', false)) {
        ctx.openStudy(route, planDate, key);
      }
    }, 'primary'),
    allowed.includes('Concluída') && button('Concluir', () => record('Concluída', 'Conclusão registrada.')),
    allowed.includes('Revisada') && button('Marcar revisão', () => record('Revisada', 'Revisão registrada.'))
  ].filter(Boolean);
  const options = [
    allowed.includes('Pausada') && button('Pausar', () => record('Pausada', 'Atividade pausada.')),
    allowed.includes('Adiada') && button('Adiar', () => record('Adiada', 'Atividade adiada.')),
    role === 'Prioridade' && status === 'Planejada' && (replacement || canReplace) &&
      button(replacement ? 'Restaurar prioridade' : 'Substituir por ' + describe(day.companion, day)[0], () =>
        ctx.save(state => {
          state.activity[key] = {status:'Planejada', changed:ctx.today, ...(replacement ? {} : {replacement:day.companion})};
        }, 'Prioridade atualizada.'))
  ].filter(Boolean);
  const topicsList = day.checkpoints?.length > 1 && !replacement && role === 'Prioridade' &&
    el('section', {class:'ed-session-topics'}, el('h3', {}, 'Próximos tópicos'),
      el('ul', {}, day.checkpoints.slice(1).map(topicId => el('li', {},
        studyLink(ctx, topics.find(topic => topic.id === topicId).title, topicRoute(topicId), planDate)))));
  return el('section', {class:'card ' + (featured ? 'ed-day-hero' : 'ed-session-row'), 'data-area':area},
    (featured || role === 'Complemento') && sessionVisual(route, featured),
    el('div', {class:'ed-session-content'},
      role !== 'Prioridade' && text(role, 'eyebrow'),
      el('div', {class:'ed-session-kicker'},
        text(category, 'ed-category'), text(duration + ' min', 'ed-session-duration')),
      el(featured ? 'h2' : 'h3', {}, title),
      featured && description && text(description, 'ed-session-description'),
      status !== 'Planejada' && text(status, 'ed-session-meta'),
      controls.length > 0 && el('div', {class:'actions ed-session-actions'}, controls),
      options.length > 0 && el('div', {class:'actions ed-session-option-actions'}, options)),
    topicsList);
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

function dayPlanning(ctx, date, day) {
  const timeKey = 'time/' + date;
  const restKey = 'rest/' + date;
  const commitmentKey = 'commitment/' + date;
  const commitment = ctx.state.notebook[commitmentKey] ?? '';
  const dayName = dayFormatter.format(new Date(date + 'T12:00:00Z'));
  return [ctx.title('Planejamento do dia', el('time', {datetime:date}, dayName)),
    el('div', {class:'actions ed-plan-links'}, nav('Voltar ao plano', 'today/' + date),
      nav('Agenda completa', 'calendar'), nav('Disponibilidade geral', 'settings')),
    card(el('h2', {}, 'Escolher outra data'),
      form('Ir para a data', values => ctx.go('planejamento/' + values.day), field('Data', 'day', date, {type:'date', required:''}))),
    day && card(el('h2', {}, 'Compromisso confirmado'),
      form('Guardar compromisso', values => ctx.save(state => {
        const chosen = values.commitment.trim();
        if (chosen) state.notebook[commitmentKey] = chosen;
        else delete state.notebook[commitmentKey];
      }, 'Compromisso atualizado.'), field('Compromisso', 'commitment', commitment)),
      text('A seleção do CPOR só entra no calendário após confirmação.')),
    day && !day.rest && card(el('h2', {}, 'Tempo disponível'),
      text(minutesFor(ctx.state, date) + ' min para esta data', 'muted'),
      form('Guardar tempo para esta data', values => ctx.save(state => {
        if (values.minutes === '') delete state.notebook[timeKey];
        else state.notebook[timeKey] = values.minutes;
      }, 'Tempo do dia atualizado.'),
      field('Minutos para este dia', 'minutes', ctx.state.notebook[timeKey] ?? '',
        {type:'number', min:0, max:720, placeholder:String(ctx.state.minutes)}))),
    day && !day.rest && card(el('h2', {}, 'Descanso'),
      ctx.state.notebook[restKey]
        ? button('Voltar ao plano', () => ctx.save(state => { delete state.notebook[restKey]; }, 'Dia de estudo restaurado.'))
        : button('Reservar o dia para descanso', () => ctx.save(state => { state.notebook[restKey] = 'sim'; }, 'Descanso reservado.')))];
}

export function planner(ctx, mode, value) {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value ?? '') &&
      Number.isFinite(Date.parse(value + 'T12:00:00Z')) ? value : ctx.today;
  const day = schedule.find(entry => entry.date === date);
  if (mode === 'calendar') return [ctx.title('Agenda', '59 dias · 4 de dezembro a 31 de janeiro'),
    el('ol', {class:'calendar ed-calendar'}, schedule.map(entry => el('li', {},
      nav(dateLabel(entry.date), 'today/' + entry.date),
      text(entry.rest || describe(entry.primary, entry)[0]))))];
  if (mode === 'planejamento') return dayPlanning(ctx, date, day);
  if (!day) return [ctx.title('Hoje', dateLabel(date)), text('A primeira temporada vai de 04/12/2026 a 31/01/2027.'),
    nav('Abrir a agenda da temporada', 'calendar')];
  const recovery = suggestRecovery(ctx.state, day, ctx.today);
  const minutes = minutesFor(ctx.state, date);
  const isRest = day.rest || ctx.state.notebook['rest/' + date];
  const commitment = ctx.state.notebook['commitment/' + date];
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
  const companion = !isRest && day.companion && !hasReplacement;
  const queue = !isRest && (ctx.state.notebook['queue-plan/' + date] || (remaining > 0 && readQueue(ctx.state).length)) &&
    loadView(ctx, loadLearningCatalog, ({items}) => {
      const item = queueSuggestion(ctx.state, items, day, remaining);
      return item ? [!companion && el('h2', {}, 'Próximas atividades'), session(ctx, 'queue:' + item.uid, day, 'Sugestão da fila', item)] : [];
    });
  const dayName = dayFormatter.format(new Date(date + 'T12:00:00Z'));
  return [el('div', {class:'ed-day'},
    el('div', {class:'ed-day-intro'},
      ctx.title(date === ctx.today ? 'O que vamos aprender hoje?' : 'Plano do dia', el('time', {datetime:date}, dayName))),
    commitment && text(commitment, 'ed-day-commitment'),
    isRest ? el('section', {class:'card ed-day-rest'}, el('h2', {}, day.rest || 'Descanso escolhido'), text('Seu tempo livre permanece disponível.'),
      !day.rest && button('Voltar ao plano', () => ctx.save(state => { delete state.notebook['rest/' + date]; }))) :
    [recovered ? [
        session(ctx, recovered.id, recovered.day, 'Retomada sugerida', null, date),
        el('section', {class:'ed-day-recovery'}, el('h2', {}, 'Prioridade original'),
          button('Seguir o plano de hoje', () => ctx.save(state => { state.notebook[recoveryKey] = 'sim'; })),
          session(ctx, day.primary, day, 'Prioridade'))
    ] : session(ctx, day.primary, day, 'Prioridade'),
    minutes < 20 && text('Tempo curto. Você pode trocar a prioridade, abrir só a explicação ou descansar.', 'ed-day-note')],
    (companion || queue) && el('section', {class:'ed-day-next'},
      companion && el('h2', {}, 'Próximas atividades'),
      companion && session(ctx, day.companion, day, 'Complemento'),
      queue),
    day.optional.length > 0 && el('section', {class:'ed-day-optional'}, el('h2', {}, 'Se sobrar tempo'),
      el('ul', {class:'ed-day-optional-list'}, day.optional.map(id => {
        const [title, route] = describe(id, day);
        return el('li', {}, studyLink(ctx, title, route, date));
      }))),
    el('div', {class:'actions ed-day-plan-links'}, nav('Planejar dia', 'planejamento/' + date), nav('Agenda completa', 'calendar')))];
}
