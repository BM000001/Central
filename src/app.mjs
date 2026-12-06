import {el, nav, text, card} from './dom.mjs';
import {createStore} from './state.mjs';
import {planner} from './planner.mjs';
import {english, cpor, englishReview} from './learning.mjs';
import {contentPage, extras} from './content.mjs';
import {bible, library, diary, settings, recordPage} from './personal.mjs';
import {explore, editorialItem, editorialGuide, editorialReview, editorialExam, listening} from './editorial.mjs';
import {localDate} from '../data/season.mjs';

const main = document.querySelector('main');
const output = document.querySelector('#status');
const themes = {estudio:'Estúdio', papel:'Papel', pulso:'Pulso'};
const theme = new URL(location.href).searchParams.get('tema') || 'estudio';
if (Object.hasOwn(themes, theme)) {
  document.documentElement.dataset.theme = theme;
  document.getElementById('theme-name').textContent = themes[theme] + ' · PROPOSTA';
}
let storage;
try { storage = localStorage; } catch { storage = {getItem(){throw Error();}, setItem(){throw Error();}}; }
const store = createStore(storage);
const deck = [
  ['▷', 'Hoje', 'today'], ['◇', 'Explorar', 'explorar'], ['♫', 'Escuta ativa', 'escuta'],
  ['↗', 'Progresso', 'progress']
];

const title = (name, subtitle) => el('div', {class:'heading'},
  subtitle && text(subtitle, 'eyebrow'), el('h1', {tabindex:'-1'}, name));
const ctx = {
  get state() { return store.state; },
  get today() { return localDate(); },
  title,
  render,
  feedback(message) { output.textContent = message; },
  save(update, message = '', refresh = true) {
    try { store.commit(update); }
    catch (error) { ctx.feedback(error.message); return; }
    if (refresh) render();
    ctx.feedback([message, store.warning].filter(Boolean).join(' '));
  },
  go(route) {
    const hash = '#/' + route;
    if (location.hash === hash) render();
    else location.hash = hash;
  }
};

function home() {
  return [el('div', {class:'deck-shell'},
    title('Mesa de comandos', 'Temporada 01 · Dezembro e janeiro'),
    el('nav', {class:'deck', 'aria-label':'Comandos da Central'}, deck.map(([mark, label, route]) =>
      el('a', {href:'#/' + route, class:'key' + (route === 'today' ? ' key-primary' : '')},
        el('span', {class:'key-symbol', 'aria-hidden':'true'}, mark), el('span', {}, label))))),
    el('nav', {class:'preview-rail', 'aria-label':'Trocar identidade de prévia'},
      Object.entries(themes).map(([name, label]) => el('a', {href:'?tema=' + name + '#/', 'aria-current':theme === name ? 'page' : null}, label)))
  ];
}

function progress() {
  const attempts = Object.values(ctx.state.attempts);
  const first = attempts.filter(item => item.history[0]?.correct).length;
  const points = Object.values(ctx.state.ledger).reduce((total, xp) => total + xp, 0);
  const completed = Object.values(ctx.state.activity).filter(entry => ['Concluída','Revisada'].includes(entry.status)).length;
  return [title('Evolução', 'Participação, prática e evidências'),
    card(el('h2', {}, 'Participação'), text(completed + ' atividades registradas como concluídas ou revisadas.')),
    card(el('h2', {}, 'Prática independente'), text(first + ' acertos na primeira tentativa em ' + attempts.length + ' itens praticados.'),
      nav('Revisar Inglês', 'revisao/ingles'), ' · ', nav('Revisar CPOR', 'revisao')),
    card(el('h2', {}, 'Evidências'), text(points + ' XP simbólico. Respostas e aplicação são registradas separadamente de XP.')),
    ctx.state.legacy && card(el('h2', {}, 'Registros anteriores'), text('O acervo da versão 0.4 foi preservado no backup da Central.'))];
}

function route(parts) {
  const [screen, arg, third] = parts;
  switch (screen) {
    case 'today-reflection': return [title('Revisão da temporada'), nav('Hoje', 'today'),
      card(el('h2', {}, 'No caderno'), text('Escolha uma evidência de aprendizagem, uma dificuldade que ainda merece tempo e uma atividade que deseja manter. Escreva o próximo passo que cabe na sua rotina.'))];
    case 'explorar': return explore(ctx, arg);
    case 'escuta': return listening(ctx);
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
  const view = route(parts);
  main.replaceChildren(...view.flat(Infinity).filter(Boolean));
  main.dataset.route = location.hash || '#/';
  main.dataset.screen = parts[0] || 'home';
  document.title = (main.querySelector('h1')?.textContent ?? 'Central') + ' · Projeto 2027';
  if (moveFocus) {
    (main.querySelector('h1') || main).focus({preventScroll:true});
    window.scrollTo(0, 0);
  }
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

if (navigator.serviceWorker && window.isSecureContext) navigator.serviceWorker.register('./sw.js').catch(() => {});
