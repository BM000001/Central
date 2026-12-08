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
const theme = new URL(location.href).searchParams.get('tema');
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
  get unreadable() { return store.unreadable; },
  get today() { return localDate(); },
  title,
  render,
  feedback(message) { output.textContent = message; },
  save(update, message = '', refresh = true) {
    try { store.commit(update); }
    catch (error) { ctx.feedback(error.message); return false; }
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
  const studied = Object.keys(ctx.state.notebook).filter(key => key.startsWith('editorial/studied/')).length;
  const due = attempts.filter(item => item.due && item.due <= ctx.today).length;
  const points = Object.values(ctx.state.ledger).reduce((total, xp) => total + xp, 0);
  const completed = Object.values(ctx.state.activity).filter(entry => ['Concluída','Revisada'].includes(entry.status)).length;
  return [title('Progresso'),
    card(el('h2', {}, 'Participação'), text(completed === 1 ? '1 atividade concluída ou revisada.' : completed + ' atividades concluídas ou revisadas.'), text(studied + ' estudos no acervo.')),
    card(el('h2', {}, 'Prática e revisão'), text(first + ' primeiras tentativas registradas como corretas em ' + attempts.length + ' itens praticados.'),
      text(due + ' questões com revisão disponível.'),
      nav('Revisar Inglês', 'revisao/ingles'), ' · ', nav('Revisar CPOR', 'revisao')),
    card(el('h2', {}, 'Evidências'), text(points + ' XP de participação.')),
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
  main.replaceChildren(...view.flat(Infinity).filter(Boolean));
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
