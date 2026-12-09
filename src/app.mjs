import {el, nav, text, card, button} from './dom.mjs';
import {actionsFor, createStore, setActivity} from './state.mjs';
import {planner} from './planner.mjs';
import {english, cpor, englishReview} from './learning.mjs';
import {contentPage, extras} from './content.mjs';
import {bible, library, diary, settings, recordPage} from './personal.mjs';
import {explore, editorialItem, editorialGuide, editorialReview, editorialExam, listening} from './editorial.mjs';
import {localDate, season} from '../data/season.mjs';

const main = document.querySelector('main');
const output = document.querySelector('#status');
const themes = {estudio:'Estúdio', papel:'Papel', pulso:'Pulso'};
let theme = new URL(location.href).searchParams.get('tema');
const appearances = ['claro', 'escuro'];
if (Object.hasOwn(themes, theme)) document.documentElement.dataset.theme = theme;
let storage;
try { storage = localStorage; } catch { storage = {getItem(){throw Error();}, setItem(){throw Error();}}; }
const store = createStore(storage);
const preferred = matchMedia('(prefers-color-scheme: dark)');
function applyAppearance() {
  const saved = store.state.notebook['preferences/appearance'];
  const appearance = appearances.includes(theme) ? theme : appearances.includes(saved) ? saved : preferred.matches ? 'escuro' : 'claro';
  document.documentElement.dataset.appearance = appearance;
  document.querySelector('meta[name=theme-color]').content = appearance === 'escuro' ? '#172635' : '#f7f0e3';
}
preferred.addEventListener('change', applyAppearance);
applyAppearance();
const sections = ['today', 'explorar', 'escuta', 'progress'];
const studyScreens = new Set([
  'acervo', 'cpor', 'english', 'item', 'guia', 'revisao', 'review', 'simulado', 'today-reflection', 'studies', 'diary'
]);
const calendarDate = /^\d{4}-\d{2}-\d{2}$/;

function readRoute(hash = location.hash) {
  if (!hash || hash === '#/') return ['today'];
  if (!hash.startsWith('#/')) return ['today'];
  try {
    const parts = hash.slice(2).split('/').map(decodeURIComponent);
    return parts[0] === 'mesa' ? ['today'] : parts;
  }
  catch { return ['unavailable']; }
}

function planOrigin() {
  const origin = history.state?.centralPlan;
  return calendarDate.test(origin?.date ?? '') ? origin : null;
}

function currentPlanActivity(parts, origin) {
  if (!origin?.slot || !origin.route) return false;
  const [screen, item, step] = readRoute('#/' + origin.route);
  if (parts[0] !== screen) return false;
  if (screen === 'acervo') return parts[1] === item && (!/^[1-3]$/.test(step ?? '') || parts[2] === step);
  if (screen === 'cpor') return parts[1] === item;
  return !item || parts[1] === item;
}

function planCompletion(parts, origin) {
  if (!currentPlanActivity(parts, origin) || !actionsFor(ctx.state, origin.slot).includes('Concluída')) return null;
  return el('section', {class:'ed-return-actions', 'aria-label':'Atividade do plano'},
    button('Concluir atividade no plano', () => {
      if (ctx.save(state => setActivity(state, origin.slot, 'Concluída', ctx.today), '', false)) {
        ctx.go('today/' + origin.date);
      }
    }, 'primary'));
}

function visit(route, origin) {
  const url = new URL(location.href);
  url.hash = '/' + route;
  history.pushState({centralPlan: origin}, '', url);
  ctx.feedback('');
  render(true);
}

const title = (name, subtitle) => el('div', {class:'heading'},
  subtitle && text(subtitle, 'eyebrow'), el('h1', {tabindex:'-1'}, name));
const ctx = {
  get state() { return store.state; },
  get unreadable() { return store.unreadable; },
  get today() { return localDate(); },
  title,
  render,
  setAppearance(value) {
    const url = new URL(location.href);
    url.searchParams.delete('tema');
    if (ctx.save(state => {
      state.notebook['preferences/appearance'] = value;
    }, 'Aparência atualizada.', false)) {
      history.replaceState(history.state, '', url);
      theme = null;
      applyAppearance();
      // An explicit comparison URL remains authoritative until the preference is chosen.
      document.documentElement.dataset.theme = 'neutral';
      render();
    }
  },
  feedback(message) { output.textContent = message; },
  save(update, message = '', refresh = true) {
    try { store.commit(update); }
    catch (error) { ctx.feedback(error.message); return false; }
    applyAppearance();
    if (refresh) render();
    ctx.feedback(store.warning || message);
    return true;
  },
  go(route) {
    const hash = '#/' + route;
    if (location.hash === hash) render();
    else if (planOrigin() && studyScreens.has(readRoute(hash)[0])) visit(route, planOrigin());
    else location.hash = hash;
  },
  openStudy(route, date, slot) {
    const url = new URL(location.href);
    // Pin the page the study was launched from, so Back can survive midnight.
    url.hash = '/today/' + date;
    history.replaceState(history.state, '', url);
    visit(route, {date, slot, route});
  }
};

function progress() {
  const attempts = Object.entries(ctx.state.attempts).filter(([, item]) => item.history.length);
  const objective = attempts.filter(([, item]) => item.history[0].assessment === 'objective');
  const first = objective.filter(([, item]) => item.history[0].correct).length;
  const self = attempts.filter(([, item]) => item.history[0].assessment === 'self').length;
  const older = attempts.length - objective.length - self;
  const studied = Object.keys(ctx.state.notebook).filter(key => key.startsWith('editorial/studied/')).length;
  const due = attempts.filter(([, item]) => item.due && item.due <= ctx.today).length;
  const mediaCompleted = Object.keys(ctx.state.notebook).filter(key => key.startsWith('editorial/media/completed/')).length;
  const points = Object.values(ctx.state.ledger).reduce((total, xp) => total + xp, 0);
  const completed = Object.entries(ctx.state.activity).filter(([, entry]) => ['Concluída','Revisada'].includes(entry.status));
  const measurements = new Map([['cpor',[]],['ingles',[]]]);
  const areaLabels = {cpor:'CPOR',ingles:'Inglês',dossies:'Dossiês',artigos:'Artigos',habilidades:'Oficinas',
    literatura:'Literatura',escuta:'Escuta',cultura:'Cultura',cinema:'Cinema',missoes:'Missões',biblioteca:'Biblioteca'};
  for (const entry of objective) {
    const [key] = entry;
    const area = /^(?:CPOR|SIM)\//i.test(key) ? 'cpor' :
      /^EN\//i.test(key) ? 'ingles' : /^editorial\/([a-z0-9-]+):/.exec(key)?.[1] || 'outros';
    if (!measurements.has(area)) measurements.set(area, []);
    measurements.get(area).push(entry);
  }
  const areas = [...measurements].map(([area, records]) => [Object.hasOwn(areaLabels, area) ? areaLabels[area] : area, records]);
  const timeline = season.map(({date}) => ({date, count:attempts.reduce((n, [, item]) =>
    n + item.history.filter(event => event.date === date).length, 0)})).filter(day => day.count);
  const peak = Math.max(1, ...timeline.map(day => day.count));
  const captions = value => value.split('-').reverse().slice(0, 2).join('/');
  return [title('Progresso', 'Sua temporada'),
    el('section', {class:'ed-stat-strip', 'aria-label':'Resumo do progresso'},
      card(el('h2', {}, 'Atividades'), el('strong', {}, completed.length), text(completed.length === 1
        ? '1 atividade concluída ou revisada.' : completed.length + ' atividades concluídas ou revisadas.')),
      card(el('h2', {}, 'Estudos'), el('strong', {}, studied), text('Registros no acervo')),
      card(el('h2', {}, 'Revisões'), el('strong', {}, due), text('Questões disponíveis'))),
    el('section', {class:'ed-progress-panel'}, el('h2', {}, 'Desempenho por área'),
      text(first + ' acertos em ' + objective.length + ' primeiras tentativas com correção objetiva.'),
      self > 0 && text(self + (self === 1 ? ' primeira tentativa autoavaliada.' : ' primeiras tentativas autoavaliadas.'), 'muted'),
      older > 0 && text(older + (older === 1 ? ' primeira tentativa de versões anteriores.' : ' primeiras tentativas de versões anteriores.'), 'muted'),
      areas.map(([name, records]) => {
        const hits = records.filter(([, item]) => item.history[0].correct).length;
        return el('div', {class:'ed-meter-row'}, el('h3', {}, name),
          records.length ? [el('meter', {min:0,max:records.length,value:hits,'aria-label':name + ' · primeiras tentativas corretas'}),
            text(hits + ' de ' + records.length, 'muted')] : text('Sem respostas com correção objetiva nesta área.', 'muted'));
      }), el('div', {class:'actions'}, nav('Revisar Inglês', 'revisao/ingles'), nav('Revisar CPOR', 'revisao'), nav('Revisar demais áreas', 'revisao/acervo'), nav('Simulado autoral','simulado'))),
    el('section', {class:'ed-progress-panel'}, el('h2', {}, 'Prática ao longo da temporada'),
      timeline.length ? el('ol', {class:'ed-timeline'}, timeline.map(({date,count}) => el('li', {},
        el('time', {datetime:date}, captions(date)),
        el('meter', {min:0,max:peak,value:count,'aria-label':count + ' tentativas em ' + captions(date)}), String(count))))
        : text('As respostas registradas nas datas da temporada aparecem aqui.')),
    el('section', {class:'ed-progress-panel'}, el('h2', {}, 'Histórico de atividades'), text(points + ' XP de participação.'),
      text(mediaCompleted === 1 ? '1 conclusão na Escuta.' : mediaCompleted + ' conclusões na Escuta.'),
      completed.length ? el('ol', {class:'shelf'}, completed.sort((a,b) => b[1].changed.localeCompare(a[1].changed))
        .slice(0, 12).map(([key, entry]) => el('li', {}, nav('Plano de ' + captions(key.split('/')[0]), 'today/' + key.split('/')[0]), text(entry.status, 'muted'))))
        : text('Nenhuma atividade concluída ou revisada.')),
    ctx.state.legacy && card(el('h2', {}, 'Registros anteriores'), text('Os registros da versão 0.4 foram preservados no backup da Central.'))];
}

function route(parts) {
  const [screen, arg, third] = parts;
  switch (screen) {
    case 'today-reflection': return [title('Revisão da temporada'), nav('Hoje', 'today'),
      card(el('h2', {}, 'No caderno'), text('Escolha uma evidência de aprendizagem, uma dificuldade que ainda merece tempo e uma atividade que deseja manter. Escreva o próximo passo que cabe na sua rotina.'), nav('Abrir diário', 'diary'))];
    case 'explorar': return explore(ctx, arg);
    case 'escuta': return listening(ctx, arg);
    case 'acervo': return editorialItem(ctx, arg, third);
    case 'guia': return editorialGuide(ctx, arg);
    case 'revisao': return editorialReview(ctx, arg);
    case 'simulado': return editorialExam(ctx, arg);
    case 'today': case 'calendar': case 'planejamento': return planner(ctx, screen, arg);
    case 'english': return english(ctx, arg);
    case 'review': return englishReview(ctx);
    case 'cpor': return cpor(ctx, arg, third);
    case 'catalog': case 'item': return contentPage(ctx, screen, arg);
    case 'bible': return bible(ctx);
    case 'library': return library(ctx, arg);
    case 'diary': return diary(ctx, arg);
    case 'extras': return extras(ctx);
    case 'studies': case 'health': case 'finance': return recordPage(ctx, screen);
    case 'settings': return settings(ctx);
    case 'progress': return progress();
    default: return [title('Página indisponível'), nav('Voltar para Hoje', 'today')];
  }
}

let renderedDate;
function render(moveFocus = false) {
  const parts = readRoute();
  const active = document.activeElement;
  const control = !moveFocus && main.contains(active) ? active : null;
  const label = control?.textContent;
  const name = control?.getAttribute('name');
  const origin = studyScreens.has(parts[0]) && planOrigin();
  const view = route(parts);
  main.replaceChildren(...[
    origin && nav('Voltar ao plano', 'today/' + origin.date, 'ed-return-plan'), view, planCompletion(parts, origin)
  ].flat(Infinity).filter(Boolean));
  main.dataset.route = location.hash || '#/';
  main.dataset.screen = parts[0];
  renderedDate = ctx.today;
  document.title = (main.querySelector('h1')?.textContent ?? 'Central') + ' · Projeto 2027';
  if (moveFocus) {
    (main.querySelector('h1') || main).focus({preventScroll:true});
    window.scrollTo(0, 0);
  }
  if (control) {
    const equivalent = [...main.querySelectorAll(control.tagName)].find(node =>
      name ? node.getAttribute('name') === name : node.textContent === label);
    (equivalent || main.querySelector('h1') || main).focus({preventScroll:true});
  }
  const [screen, item] = parts;
  const activeSection = origin ? 'today'
    : ({calendar:'today', planejamento:'today', 'today-reflection':'today'})[screen] ??
      (screen === 'acervo' && /^(escuta|cinema):/.test(item ?? '') ? 'escuta'
        : studyScreens.has(screen) && screen !== 'diary' && screen !== 'studies' ? 'explorar' : screen);
  document.querySelectorAll('.sections a').forEach((link, i) => {
    if (activeSection === sections[i]) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (store.warning) ctx.feedback(store.warning);
}

// Keep a dated return link when following chapters, exercises and related studies.
main.addEventListener('click', event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const origin = planOrigin();
  const route = event.target.closest?.('a')?.getAttribute('href');
  if (!origin || !route?.startsWith('#/') || !studyScreens.has(readRoute(route)[0])) return;
  if (route === location.hash) return;
  event.preventDefault();
  visit(route.slice(2), origin);
});

let rollover;
function refreshCalendar() {
  clearTimeout(rollover);
  const now = new Date();
  if (localDate(now) !== renderedDate && readRoute()[0] === 'today') render();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  rollover = setTimeout(refreshCalendar, Math.max(1, Math.min(midnight - now + 10, 60_000)));
}

window.addEventListener('hashchange', () => {
  if (location.hash !== '#central-main') {
    ctx.feedback('');
    render(true);
  }
});
window.addEventListener('pageshow', refreshCalendar);
window.addEventListener('focus', refreshCalendar);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') refreshCalendar();
});
document.querySelector('.skip').addEventListener('click', event => { event.preventDefault(); main.focus(); });
render();
refreshCalendar();

if (navigator.serviceWorker && window.isSecureContext) navigator.serviceWorker.register('./sw.js').catch(() => ctx.feedback('O modo offline não pôde ser preparado.'));
