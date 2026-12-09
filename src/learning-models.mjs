import {button, el, nav, text} from './dom.mjs';
import {renderBlock} from './learning-components.mjs';
import {models} from './learning-schema.mjs';

const itemRoute = (uid, mode) => 'acervo/' + uid + (mode ? '/' + mode : '');
export const studied = uid => 'editorial/studied/' + uid;
export const exerciseBlocks = item => item.blocks.filter(block => ['exercise','assessment'].includes(block.type));

const templates = Object.freeze({
  dossier:{contents:true},
  lesson:{contents:true, study:true, practice:true},
  language:{contents:true, study:true, sessions:true},
  workshop:{contents:true},
  exercise:{contents:true},
  exam:{contents:true},
  video:{},
  audiobook:{},
  podcast:{},
  film:{},
  article:{contents:true},
  challenge:{contents:true}
});

function readingIndex(ctx, body, key) {
  const headings = [...body.querySelectorAll('.reading h2, .reading h3, .lesson-copy > h2, .lesson-list > h2')];
  if (headings.length < 2) return null;
  const bookmark = 'editorial/bookmark/' + key;
  const label = heading => heading.textContent.trim();
  const find = () => headings.find(heading => label(heading) === ctx.state.notebook[bookmark]);
  function jump(heading) {
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
    heading.scrollIntoView({block:'start'});
  }
  const resume = button('Retomar leitura', () => jump(find()));
  const current = text('', 'muted');
  function refresh() {
    const position = find();
    resume.hidden = !position;
    current.hidden = !position;
    current.textContent = position ? 'Ponto guardado · ' + label(position) : '';
  }
  refresh();
  const index = el('ol', {class:'lesson-index'}, headings.map(heading => el('li', {},
    button(label(heading), () => {
      if (ctx.save(state => { state.notebook[bookmark] = label(heading); }, '', false)) refresh();
      jump(heading);
    }))));
  return {resume:el('div', {class:'lesson-resume'}, resume, current),
    index:el('nav', {class:'reader-navigation','aria-label':'Nesta leitura'}, el('h2', {}, 'Nesta leitura'), index)};

}

function progressAction(ctx, key) {
  return ctx.state.notebook[key] ? text('Estudo registrado.', 'muted')
    : button('Registrar estudo da explicação', () => ctx.save(state => {
      state.notebook[key] = ctx.today;
    }, 'Estudo registrado.'), 'primary');
}

function offlineAction(body) {
  const assets = [...new Set([...body.querySelectorAll('img[src], audio[src], video[src], iframe.simulator[src], a[href]')]
    .map(node => node.getAttribute(node.tagName === 'A' ? 'href' : 'src'))
    .filter(path => path?.startsWith('./editorial/files/') && /\.(?:jpe?g|png|webp|svg|gif|mp4|wav|mp3|m4a|ogg|webm|pdf|html)$/i.test(path)))];
  if (!assets.length || !navigator.serviceWorker || !window.isSecureContext) return null;
  const status = el('p', {class:'muted',role:'status'});
  const save = button('Guardar mídias locais para uso offline', () => {
    const worker = navigator.serviceWorker.controller;
    if (!worker) {
      status.textContent = 'O modo offline ainda está sendo preparado. Tente novamente em instantes.';
      return;
    }
    save.disabled = true;
    status.textContent = 'Guardando arquivos deste material…';
    const channel = new MessageChannel();
    const timeout = setTimeout(() => finish('Nem todos os arquivos responderam. Confira a conexão e tente novamente.'), 90_000);
    function finish(message) {
      clearTimeout(timeout);
      channel.port1.close();
      save.disabled = false;
      status.textContent = message;
    }
    channel.port1.onmessage = ({data}) => finish(data.saved === data.total
      ? 'Mídias locais disponíveis offline.' : data.saved + ' de ' + data.total + ' arquivos foram guardados. Confira a conexão.');
    worker.postMessage({type:'central-cache-assets',paths:assets}, [channel.port2]);
  });
  return el('div', {class:'lesson-offline'}, save, status);
}

export function renderLearningPage(ctx, item, mode, runtime) {
  const {uid, model} = item;
  const group = uid.split(':')[0];
  const template = templates[model];
  const total = template.sessions ?
    (Array.isArray(item.sessions) ? item.sessions.length : item.sessions ||
      Math.max(0, ...item.blocks.map(block => block.session || 0))) : 0;
  const position = /^[1-9]\d?$/.test(mode ?? '') ? Number(mode) : 0;
  const session = position && position <= total ? position : 0;
  const isPractice = template.practice && mode === 'pratica';
  const key = uid + (session ? '/' + session : '');
  const blocks = item.blocks.filter(block => (!session || !block.session || block.session === session) &&
    (!isPractice || ['exercise','assessment'].includes(block.type)));
  const body = el('div', {class:'lesson-flow'}, blocks.map(block => renderBlock(block, {...runtime,ctx,item})));
  const contents = template.contents ? readingIndex(ctx, body, key) : null;
  return el('article', {'data-learning-model':model, class:'learning-page'},
    el('header', {class:'lesson-header', 'data-category':group},
      ctx.title(item.title, [item.category || models[model], item.officialTopic && 'Ficha oficial · ' + item.officialTopic,
        session && 'Sessão ' + session + ' de ' + total].filter(Boolean).join(' · ')),
      el('div', {class:'actions'}, runtime.queue(item),
        item.minutesEstimate > 0 && text(item.minutesEstimate + ' min estimados', 'muted'))),
    total > 0 && el('nav', {class:'lesson-steps actions','aria-label':'Sessões de idioma'},
      Array.from({length:total}, (_, i) => {
        const step = i + 1;
        const done = Boolean(ctx.state.notebook[studied(uid + '/' + step)]);
        return el('a', {href:'#/' + itemRoute(uid, step), 'aria-current':step === session ? 'page' : null,
          'aria-label':done ? 'Sessão ' + step + ', estudada' : null},
          'Sessão ' + step, done && el('span', {'aria-hidden':'true'}, ' ✓'));
      })),
    template.practice && el('nav', {class:'lesson-steps actions', 'aria-label':'Etapas de estudo'},
      isPractice ? nav('Voltar à explicação', itemRoute(uid)) : nav('Prática independente', itemRoute(uid, 'pratica')),
      ...(group === 'cpor' ? [nav('Revisões programadas', 'revisao')] : [])),
    item.objectives?.length > 0 && el('section', {class:'lesson-objectives'},
      el('h2', {}, 'Objetivos'), el('ul', {}, item.objectives.map(objective => el('li', {}, objective)))),
    contents?.resume,
    body,
    !isPractice && offlineAction(body),
    !isPractice && template.study && (!total || session > 0) && progressAction(ctx, studied(key)),
    session > 0 && nav(session === total ? 'Voltar à unidade' : 'Próxima sessão',
      itemRoute(uid, session === total ? null : session + 1)),
    template.sessions && group === 'ingles' && el('p', {}, nav('Revisões programadas', 'revisao/ingles')), contents?.index);
}
