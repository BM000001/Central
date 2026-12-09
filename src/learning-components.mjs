import {button, el, outbound, text} from './dom.mjs';
import {asExercise, localAsset, safeLink} from './learning-schema.mjs';
import {renderExercise} from './learning-exercises.mjs';

const allowedTags = new Set((
  'a abbr audio b blockquote br caption cite code dd div dl dt em figcaption figure h2 h3 h4 h5 h6 ' +
  'hr i img kbd li mark ol p pre s section small source span strong sub sup table tbody td th thead tr u ul video'
).split(' '));
const discarded = new Set(['script','style','iframe','object','embed','svg','math','template','form','input','button','select','textarea']);
const textAttributes = new Set(['abbr','alt','aria-label','title']);
const cellAttributes = new Set(['colspan','rowspan','scope']);
const scrollTable = node => el('div', {class:'table-scroll',tabindex:'0',role:'region','aria-label':'Tabela de estudo'}, node);

export function safeOutbound(label, value) {
  const link = safeLink(value);
  return link ? outbound(label, link) : null;
}

export function reading(html) {
  const source = document.createElement('template');
  source.innerHTML = html;
  const article = el('article', {class:'reading'});
  const anchors = new Map();
  function copy(node) {
    if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.data);
    if (node.nodeType !== Node.ELEMENT_NODE) return null;
    const original = node.localName;
    if (node.namespaceURI !== 'http://www.w3.org/1999/xhtml' || discarded.has(original)) return null;
    const tag = original === 'summary' || original === 'h1' ? 'h2' : original === 'details' ? 'section' : original;
    const children = [...node.childNodes].map(copy).filter(Boolean);
    if (!allowedTags.has(tag)) return el('span', {}, children);
    const attrs = {};
    for (const {name,value} of node.attributes) {
      if (textAttributes.has(name) || (['td','th'].includes(tag) && cellAttributes.has(name))) attrs[name] = value;
    }
    if (tag === 'div' && node.classList.contains('table-scroll')) {
      Object.assign(attrs, {class:'table-scroll',tabindex:'0',role:'region','aria-label':'Tabela de estudo'});
    }
    if (['img','audio','video','source'].includes(tag)) {
      const asset = node.getAttribute('src');
      if (!localAsset(asset)) return tag === 'img' && attrs.alt ? text(attrs.alt, 'muted') : null;
      attrs.src = asset;
      if (tag === 'img') attrs.loading = 'lazy';
      if (tag === 'audio' || tag === 'video') Object.assign(attrs, {controls:'',playsinline:'',preload:'none'});
      if (tag === 'video' && localAsset(node.getAttribute('poster'))) attrs.poster = node.getAttribute('poster');
    }
    if (tag === 'a') {
      const href = node.getAttribute('href');
      if (href?.startsWith('#')) {
        attrs.href = href;
        attrs.onclick = event => {
          event.preventDefault();
          const target = anchors.get(href.slice(1));
          if (target) {
            target.tabIndex = -1;
            target.focus({preventScroll:true});
            target.scrollIntoView({block:'start'});
          }
        };
      } else {
        const link = safeLink(href);
        if (!link) return el('span', {}, children);
        Object.assign(attrs, {href:link,target:'_blank',rel:'noopener noreferrer'});
      }
    }
    const element = el(tag, attrs, children);
    const originalId = node.getAttribute('id');
    if (originalId) anchors.set(originalId, element);
    return tag === 'table' && !node.parentElement?.classList.contains('table-scroll') ? scrollTable(element) : element;
  }
  article.append(...[...source.content.childNodes].map(copy).filter(Boolean));
  return article;
}

export function youtubePlayer(resource) {
  const embed = resource.embed;
  if (embed?.provider !== 'youtube' || !/^[A-Za-z0-9_-]{11}$/.test(embed.videoId)) return null;
  if (embed.policy !== 'allowed') return text('A incorporação deste vídeo não foi confirmada. Use a alternativa ou a fonte indicada abaixo.', 'muted');
  const panel = el('div', {class:'lesson-embed'});
  const open = button('Reproduzir vídeo incorporado', () => {
    const frame = el('iframe', {
      title:resource.title,
      src:'https://www.youtube-nocookie.com/embed/' + embed.videoId + '?playsinline=1&rel=0',
      referrerpolicy:'strict-origin-when-cross-origin',
      allow:'encrypted-media; picture-in-picture; fullscreen',
      allowfullscreen:'',
      class:'lesson-video'
    });
    panel.replaceChildren(frame);
    frame.focus();
  }, 'primary');
  panel.append(open, text('Ao reproduzir, a Central se conecta ao YouTube. Se o player estiver indisponível, use o link da fonte.', 'muted'));
  return panel;
}

function illustration(block) {
  return el('figure', {class:'lesson-figure'}, el('img', {src:block.src,alt:block.alt,loading:'lazy'}),
    block.caption && el('figcaption', {}, block.caption));
}

function list(block, ordered = false) {
  return el('section', {class:'lesson-list'}, block.title && el('h2', {}, block.title),
    el(ordered ? 'ol' : 'ul', {}, block.items.map(item => el('li', {}, item))));
}

function checklist(block, {ctx,item}) {
  return el('fieldset', {class:'lesson-checklist'}, el('legend', {}, block.title || 'Checklist de execução'),
    block.items.map((label, i) => {
      const key = 'editorial/checklist/' + item.uid + '/' + block.id + '/' + i;
      const input = el('input', {type:'checkbox',checked:ctx.state.notebook[key] ? '' : null});
      input.addEventListener('change', () => {
        const checked = input.checked;
        if (!ctx.save(state => {
          if (checked) state.notebook[key] = ctx.today;
          else delete state.notebook[key];
        }, '', false)) input.checked = !checked;
      });
      return el('label', {}, input, label);
    }));
}

function references(block) {
  return el('section', {class:'lesson-references'}, el('h2', {}, block.title || 'Fontes e licenças'),
    el('ul', {}, block.entries.map(ref => el('li', {},
      safeOutbound(ref.title || ref.url, ref.url) || text(ref.title),
      ref.license && text(ref.license, 'muted')))));
}

export const exerciseKey = (item, exercise) => 'editorial/' + item.uid + '/' + exercise.id;
const activity = ({exercise}, {ctx,item}) => renderExercise(ctx, asExercise(exercise), exerciseKey(item, exercise));
const resource = (block, runtime, kind = block.resource.kind) =>
  runtime.resource({...block.resource,kind}, {ctx:runtime.ctx});

const components = Object.freeze({
  richText: block => el('section', {class:'lesson-copy'}, block.title && el('h2', {}, block.title), reading(block.html)),
  image:illustration,
  diagram:illustration,
  map:illustration,
  video:(block, runtime) => resource(block, runtime, 'video'),
  audio:(block, runtime) => resource(block, runtime, 'audio'),
  resource,
  references,
  quote:block => el('figure', {class:'lesson-quote'}, el('blockquote', {}, text(block.text)),
    block.credit && el('figcaption', {}, block.credit)),
  example:block => el('section', {class:'lesson-example'}, el('h2', {}, block.title || 'Exemplo resolvido'),
    text(block.text), block.solution && text(block.solution)),
  timeline:block => el('section', {class:'lesson-timeline'}, el('h2', {}, block.title || 'Linha do tempo'),
    el('ol', {}, block.entries.map(row => el('li', {}, el('strong', {}, row.when), text(row.text))))),
  table:block => scrollTable(el('table', {}, el('caption', {}, block.title || 'Dados de estudo'),
    el('thead', {}, el('tr', {}, block.columns.map(column => el('th', {scope:'col'}, column)))),
    el('tbody', {}, block.rows.map(row => el('tr', {}, row.map(cell => el('td', {}, cell))))))),
  materials:(block) => list({...block,title:block.title || 'Materiais necessários'}),
  steps:(block) => list({...block,title:block.title || 'Etapas'}, true),
  checklist,
  simulation:(block, runtime) => resource(block, runtime, 'simulador'),
  exercise:activity,
  assessment:activity
});

export function renderBlock(block, runtime) {
  return el('div', {'data-learning-block':block.type}, components[block.type](block, runtime));
}
