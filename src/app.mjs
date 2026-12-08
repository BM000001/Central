import {el, nav, text, card} from './dom.mjs';
import {createStore} from './state.mjs';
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
const deck = [
  ['▷', 'Hoje', 'today'], ['◇', 'Explorar', 'explorar'], ['♫', 'Escuta ativa', 'escuta'],
  ['↗', 'Progresso', 'progress']
];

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
    else location.hash = hash;
  }
};

function home() {
  return [el('section', {class:'ed-cover'},
    el('div', {class:'ed-cover-copy'}, title('Sua temporada de estudos', 'Dezembro e janeiro'),
      text('Siga o plano do dia ou escolha o que vai ler, praticar e ouvir.')),
    el('figure', {class:'ed-cover-art'}, el('img', {
      src:'./editorial/files/complementos/assets/H01-Frans-Post.jpg',
      alt:'Paisagem do Brasil colonial pintada por Frans Post'
    }), el('figcaption', {}, 'Frans Post · Referência do acervo de História'))),
    el('nav', {class:'deck', 'aria-label':'Comandos da Central'}, deck.map(([mark, label, route]) =>
      el('a', {href:'#/' + route, class:'key' + (route === 'today' ? ' key-primary' : '')},
        el('span', {class:'key-symbol', 'aria-hidden':'true'}, mark), el('span', {}, label))))
  ];
}

function progress() {
  const attempts = Object.entries(ctx.state.attempts).filter(([, item]) => item.history.length);
  const first = attempts.filter(([, item]) => item.history[0].correct).length;
  const studied = Object.keys(ctx.state.notebook).filter(key => key.startsWith('editorial/studied/')).length;
  const due = attempts.filter(([, item]) => item.due && item.due <= ctx.today).length;
  const mediaCompleted = Object.keys(ctx.state.notebook).filter(key => key.startsWith('editorial/media/completed/')).length;
  const points = Object.values(ctx.state.ledger).reduce((total, xp) => total + xp, 0);
  const completed = Object.entries(ctx.state.activity).filter(([, entry]) => ['Concluída','Revisada'].includes(entry.status));
  const areas = [
    ['CPOR', attempts.filter(([key]) => /^(editorial\/cpor:|CPOR\/)/i.test(key))],
    ['Inglês', attempts.filter(([key]) => /^(editorial\/ingles:|EN\/)/i.test(key))]
  ];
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
      text(first + ' primeiras tentativas registradas como corretas em ' + attempts.length + ' itens praticados.'),
      areas.map(([name, records]) => {
        const hits = records.filter(([, item]) => item.history[0].correct).length;
        return el('div', {class:'ed-meter-row'}, el('h3', {}, name),
          records.length ? [el('meter', {min:0,max:records.length,value:hits,'aria-label':name + ' · primeiras tentativas corretas'}),
            text(hits + ' de ' + records.length, 'muted')] : text('Nenhuma tentativa nesta área.', 'muted'));
      }), el('div', {class:'actions'}, nav('Revisar Inglês', 'revisao/ingles'), nav('Revisar CPOR', 'revisao'), nav('Simulado autoral','simulado'))),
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
    case 'today': case 'calendar': return planner(ctx, screen, arg);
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
    case '': return home();
    default: return [title('Página indisponível'), nav('Voltar para a mesa', '')];
  }
}

function render(moveFocus = false) {
  let parts;
  try { parts = location.hash.startsWith('#/') ? location.hash.slice(2).split('/').map(decodeURIComponent) : ['']; }
  catch { parts = ['']; }
  const active = document.activeElement;
  const control = !moveFocus && main.contains(active) ? active : null;
  const label = control?.textContent;
  const name = control?.getAttribute('name');
  const openSections = !moveFocus
    ? [...main.querySelectorAll('details[open][data-section]')].map(node => node.dataset.section)
    : [];
  const view = route(parts);
  main.replaceChildren(...[view].flat(Infinity).filter(Boolean));
  main.dataset.route = location.hash || '#/';
  main.dataset.screen = parts[0] || 'home';
  document.title = (main.querySelector('h1')?.textContent ?? 'Central') + ' · Projeto 2027';
  if (moveFocus) {
    (main.querySelector('h1') || main).focus({preventScroll:true});
    window.scrollTo(0, 0);
  }
  main.querySelectorAll('details[data-section]').forEach(node => {
    node.open = openSections.includes(node.dataset.section);
  });
  if (control) {
    const equivalent = [...main.querySelectorAll(control.tagName)].find(node =>
      name ? node.getAttribute('name') === name : node.textContent === label);
    (equivalent || main.querySelector('h1') || main).focus({preventScroll:true});
  }
  document.querySelector('.sections').hidden = !parts[0];
  document.querySelectorAll('.sections a').forEach((link, i) => {
    if (parts[0] === deck[i][2]) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (store.warning) ctx.feedback(store.warning);
}
window.addEventListener('hashchange', () => {
  if (location.hash !== '#central-main') {
    ctx.feedback('');
    render(true);
  }
});
document.querySelector('.skip').addEventListener('click', event => { event.preventDefault(); main.focus(); });
render();

if (navigator.serviceWorker && window.isSecureContext) navigator.serviceWorker.register('./sw.js').catch(() => ctx.feedback('O modo offline não pôde ser preparado.'));
