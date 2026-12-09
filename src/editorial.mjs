import {button, card, el, field, form, nav, normal, text} from './dom.mjs';
import {asExercise, decodeLearningIndex, decodeLearningItem, localAsset, validUid} from './learning-schema.mjs';
import {exerciseKey, reading, safeOutbound, youtubePlayer} from './learning-components.mjs';
import {exerciseBlocks, renderLearningPage, studied} from './learning-models.mjs';
import {renderExercise} from './learning-exercises.mjs';

const groups = {
  cpor:'CPOR', ingles:'Inglês', artigos:'Artigos', dossies:'Dossiês', habilidades:'Oficinas',
  literatura:'Literatura', escuta:'Episódios', cultura:'Cultura', cinema:'Cinema', missoes:'Missões'
};
const mediaKinds = {
  episódio:{tab:'Episódios', heading:'Podcasts e séries', action:'Abrir episódio na fonte', position:'Último trecho ou minuto ouvido'},
  audiolivro:{tab:'Audiolivros', heading:'Audiolivros', action:'Abrir audiolivro na fonte', position:'Último capítulo ou minuto ouvido'},
  filme:{tab:'Cinema', heading:'Filmes e documentários', action:'Consultar onde assistir', position:'Última cena ou minuto assistido'},
  audio:{tab:'Áudios', heading:'Áudios de estudo', action:'Abrir áudio na fonte', position:'Último trecho ou minuto ouvido'},
  video:{tab:'Vídeos', heading:'Vídeos de estudo', action:'Abrir vídeo na fonte', position:'Última cena ou minuto assistido'}
};
const isMedia = kind => Object.hasOwn(mediaKinds, kind);
const requests = new Map();
const itemRoute = (uid, mode) => 'acervo/' + uid + (mode ? '/' + mode : '');
const itemPath = uid => 'learning/items/' + uid.replace(':','/') + '.json';
const queueKey = 'editorial/queue';
let searchTerm = '';

export function loadEditorial(path) {
  if (!requests.has(path)) {
    requests.set(path, fetch('./editorial/' + path).then(response => {
      if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) throw Error('Invalid editorial response');
      return response.json();
    }).catch(error => {
      requests.delete(path);
      throw error;
    }));
  }
  return requests.get(path);
}

function loadLibrary() {
  return loadEditorial('library/index.json').then(decodeLearningIndex);
}

export async function loadLearningCatalog() {
  const [base, library] = await Promise.all([loadEditorial('learning/index.json').then(decodeLearningIndex), loadLibrary()]);
  return decodeLearningIndex({...base, items:[...base.items, ...library.items]});
}

export async function loadLearningMaterial(uid) {
  if (!validUid(uid)) throw new Error('Identificador de material inválido.');
  const {items} = await loadLearningCatalog();
  const library = await loadLibrary();
  const entry = items.find(item => item.uid === uid);
  if (!entry) throw new Error('Material ausente do índice.');
  const path = library.items.some(item => item.uid === uid)
    ? 'library/items/' + uid.replace(':', '/') + '.json' : itemPath(uid);
  const material = decodeLearningItem(await loadEditorial(path), uid);
  if (material.model !== entry.model || material.title !== entry.title) throw new Error('Ficha e índice de material divergem.');
  return material;
}

export function loadView(ctx, work, draw) {
  const panel = el('section', {'aria-busy':'true', tabindex:'-1'}, text('Carregando acervo…', 'muted'));
  const load = () => {
    panel.setAttribute('aria-busy', 'true');
    Promise.resolve().then(work).then(data => {
      if (!panel.isConnected) return;
      const transferFocus = panel.contains(document.activeElement) || document.activeElement === panel.closest('main');
      panel.replaceChildren(...[draw(data)].flat(Infinity).filter(Boolean));
      if (transferFocus) (panel.querySelector('h1') || panel).focus({preventScroll:true});
      if (panel.querySelector('h1')) document.title = panel.querySelector('h1').textContent + ' · Projeto 2027';
    }).catch(() => {
      if (!panel.isConnected) return;
      panel.replaceChildren(text('O material não carregou. Confira a conexão ou abra uma página já visitada.'),
        button('Tentar novamente', load));
    }).finally(() => panel.setAttribute('aria-busy', 'false'));
  };
  load();
  return panel;
}

export function readQueue(state) {
  try {
    const entries = JSON.parse(state.notebook[queueKey] || '[]');
    return Array.isArray(entries) ? [...new Set(entries.filter(uid => typeof uid === 'string'))] : [];
  } catch {
    return [];
  }
}

function updateQueue(ctx, entries) {
  return ctx.save(state => { state.notebook[queueKey] = JSON.stringify(entries); }, 'Fila atualizada.', false);
}

function queueButton(ctx, item) {
  const queued = () => readQueue(ctx.state).includes(item.uid);
  const label = () => queued() ? 'Remover da fila' : 'Adicionar à fila';
  const control = button(label(), () => {
    const entries = readQueue(ctx.state);
    if (updateQueue(ctx, queued() ? entries.filter(uid => uid !== item.uid) : [...entries, item.uid])) {
      control.textContent = label();
    }
  });
  return control;
}

const areaCards = {
  cpor: ['História, Geografia, Matemática, Português e redação.', 'base/07/assets/M07-cortes.svg'],
  ingles: ['Sessões de leitura, escuta, escrita e conversa em inglês A1.', 'base/02/assets/E01-introducao.svg'],
  artigos: ['Publicações originais e guias sobre fontes, métodos e resultados.', 'base/03/assets/A05-bioimpressao.svg'],
  dossies: ['Investigações sobre história, ciência e ideias.', 'base/07/assets/B07-manchester.jpg'],
  habilidades: ['Oficinas com demonstrações, exercícios e recursos interativos.', 'base/07/assets/F02-teclado.svg'],
  literatura: ['Guias de leitura, estante e contexto das obras.'],
  escuta: ['Podcasts, áudios e vídeos com registro de retomada.'],
  cultura: ['Museus, exposições e programação cultural.', 'complementos/assets/H01-Frans-Post.jpg'],
  cinema: ['Filmes com contexto e indicação da fonte.'],
  missoes: ['Atividades para aplicar ideias de áreas diferentes.']
};

function indexRows(items) {
  return el('ul', {class:'shelf ed-index'}, items.map(item => el('li', {},
    text([item.category, item.minutesEstimate && item.minutesEstimate + ' min'].filter(Boolean).join(' · '), 'eyebrow'),
    nav(item.title, itemRoute(item.uid)), text(item.id, 'muted'))));
}

export function explore(ctx, group) {
  const back = group ? nav('Todas as categorias', 'explorar') : null;
  return [ctx.title(group === 'fila' ? 'Fila de leitura e estudo' : groups[group] || 'Explorar'), back,
    loadView(ctx, loadLearningCatalog, ({items, coreCount}) => {
      if (group === 'fila') {
        const byId = new Map(items.map(item => [item.uid, item]));
        const list = el('div');
        function draw(focusIndex, direction) {
          const entries = readQueue(ctx.state);
          const visible = entries.filter(uid => byId.has(uid));
          function apply(next, index, intent) {
            if (updateQueue(ctx, next)) draw(index, intent);
          }
          function move(uid, neighbor, index, intent) {
            const next = [...entries];
            const from = next.indexOf(uid);
            const to = next.indexOf(neighbor);
            [next[from], next[to]] = [next[to], next[from]];
            apply(next, index, intent);
          }
          list.replaceChildren(visible.length ? el('ol', {class:'shelf'}, visible.map((uid, index) => {
            const item = byId.get(uid);
            return el('li', {}, nav(item.title, itemRoute(uid)),
              el('div', {class:'actions'},
                index > 0 && button('Subir', () => move(uid, visible[index - 1], index - 1, 'Subir')),
                index < visible.length - 1 && button('Descer', () => move(uid, visible[index + 1], index + 1, 'Descer')),
                button('Remover', () => apply(entries.filter(key => key !== uid), index, 'Remover'))));
          })) : text('Adicione um material à fila pela página de leitura ou estudo.'));
          if (focusIndex !== undefined) {
            const rows = list.querySelectorAll('li');
            const row = rows[Math.min(focusIndex, rows.length - 1)];
            const control = row && [...row.querySelectorAll('button')].find(button => button.textContent === direction);
            (control || row?.querySelector('a') || document.querySelector('main h1')).focus();
          }
        }
        draw();
        return [text('Hoje sugere o primeiro material da fila que cabe no tempo livre e ainda está pendente.'), list];
      }
      if (group === 'cpor') {
        const cporItems = items.filter(item => item.uid.startsWith('cpor:'));
        const sections = [...new Set(cporItems.map(item => item.category))];
        return [el('div', {class:'actions'}, nav('Diagnóstico', 'cpor/diagnostic/0', 'primary'),
          nav('Revisão', 'revisao'), nav('Simulado autoral', 'simulado')),
        sections.map(section => el('section', {}, el('h2', {}, section), indexRows(cporItems.filter(item => item.category === section))))];
      }
      if (group && group !== 'fila') {
        const groupItems = items.filter(item => item.uid.startsWith(group + ':'));
        const complementGuide = {literatura:'C',escuta:'D',cultura:'G',cinema:'H',missoes:'M'}[group];
        return [complementGuide && nav('Abrir guia do acervo', 'guia/' + complementGuide),
          group === 'ingles' && nav('Revisões programadas', 'revisao/ingles'),
          indexRows(groupItems)];
      }
      const categories = {...groups};
      for (const item of items) {
        const [namespace] = item.uid.split(':');
        if (!Object.hasOwn(categories, namespace)) categories[namespace] = namespace === 'biblioteca' ? 'Biblioteca' : namespace;
      }
      const results = el('div', {});
      const summary = el('p', {class:'muted', role:'status'});
      const search = el('input', {type:'search', placeholder:'Geometria, piano, A03…', value:searchTerm});
      const filterArea = el('select', {}, el('option', {value:''}, 'Todas as áreas'),
        Object.entries(categories).map(([value, label]) => el('option', {value}, label)));
      const order = el('select', {}, el('option', {value:'catalog'}, 'Ordem do acervo'),
        el('option', {value:'title'}, 'A–Z'), el('option', {value:'duration'}, 'Menor duração'));
      const areas = el('div', {class:'ed-area-grid'}, Object.entries(categories).map(([key, label]) => {
        const [description, illustration] = areaCards[key] || [];
        return el('article', {class:'ed-area-card', 'data-area':key},
          illustration && el('img', {src:'./editorial/files/' + illustration, alt:'', loading:'lazy'}),
          el('div', {class:'ed-area-body'}, el('h2', {}, nav(label, 'explorar/' + key)), description && text(description)));
      }));
      function filter() {
        searchTerm = search.value;
        const query = normal(searchTerm);
        const group = filterArea.value;
        const browsing = Boolean(query || group || order.value !== 'catalog');
        const matches = browsing ? items.filter(item => (!group || item.uid.startsWith(group + ':')) &&
          normal(item.uid + ' ' + item.id + ' ' + item.title + ' ' + item.category).includes(query)) : [];
        if (order.value === 'title') matches.sort((a,b) => a.title.localeCompare(b.title, 'pt-BR'));
        if (order.value === 'duration') matches.sort((a,b) => (a.minutesEstimate || Infinity) - (b.minutesEstimate || Infinity));
        summary.textContent = browsing ? matches.length + (matches.length === 1 ? ' resultado' : ' resultados') : coreCount + ' materiais no núcleo editorial';
        results.replaceChildren(...(matches.length ? [indexRows(matches)] : []));
        areas.hidden = browsing;
      }
      [search, filterArea, order].forEach(control => control.addEventListener('input', filter));
      filter();
      return [el('div', {class:'actions ed-index-links'}, nav('Fila', 'explorar/fila', 'primary'), nav('Revisões', 'revisao'),
        nav('Bíblia', 'guia/biblia')),
      el('div', {class:'ed-filters'}, el('label', {}, 'Buscar no acervo', search),
        el('label', {}, 'Área', filterArea), el('label', {}, 'Ordenar materiais', order)), summary, results, areas];
    })];
}

function materialLink(r) {
  if (localAsset(r.assetUrl)) return safeOutbound(r.kind === 'publicacao_original' ? 'Abrir PDF integral' : 'Abrir arquivo', r.assetUrl);
  if (r.fallbackUrl && !r.fallbackUnconfirmed && (!r.activatable || (r.accessCheck?.httpStatus && r.accessCheck.httpStatus !== 200))) {
    return safeOutbound('Abrir alternativa', r.fallbackUrl);
  }
  if (r.activatable && r.canonicalUrl && !(r.accessCheck?.httpStatus && r.accessCheck.httpStatus !== 200)) {
    const label = r.kind === 'publicacao_original' || r.kind === 'reportagem_original'
      ? 'Abrir publicação original' : mediaKinds[r.kind]?.action || 'Abrir na fonte';
    return safeOutbound(label, r.canonicalUrl);
  }
  return null;
}

function mediaIdentity(resource) {
  return resource.moduleUids?.find(uid => /^(escuta|cinema):/.test(uid)) ?? resource.id;
}

function timeLabel(seconds) {
  const whole = Math.floor(seconds);
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}

function savedSeconds(value) {
  const match = /^(?:(\d+):)?(\d+):([0-5]\d)$/.exec(value);
  return match ? Number(match[1] || 0) * 3600 + Number(match[2]) * 60 + Number(match[3]) : null;
}

function mediaProgress(ctx, resource, player) {
  const id = mediaIdentity(resource);
  const positionKey = id.startsWith('escuta:') ? 'audio/' + id.split(':')[1] : 'editorial/media/position/' + id;
  const completionKey = 'editorial/media/completed/' + id;
  const saved = ctx.state.notebook[positionKey] || '';
  const position = text(saved ? 'Retomar em ' + saved : 'Nenhuma posição registrada.', 'muted');
  const status = el('p', {class:'media-status muted'});
  const complete = button('', () => {
    const unmark = Boolean(ctx.state.notebook[completionKey]);
    if (ctx.save(state => {
      if (unmark) delete state.notebook[completionKey];
      else state.notebook[completionKey] = ctx.today;
    }, unmark ? 'Conclusão desmarcada.' : 'Conclusão registrada.', false)) {
      showCompletion();
    }
  });
  function showCompletion() {
    const done = Boolean(ctx.state.notebook[completionKey]);
    status.hidden = !done;
    status.textContent = done ? 'Concluído' : '';
    complete.textContent = done ? 'Desmarcar conclusão' : 'Marcar como concluído';
  }
  showCompletion();

  const editor = form('Guardar posição', ({position}) => savePosition(position.trim()),
    field(mediaKinds[resource.kind].position, 'position', saved, {placeholder:'Ex.: 12:40', maxlength:120}));
  function savePosition(value) {
    if (ctx.save(state => {
      if (value) state.notebook[positionKey] = value;
      else delete state.notebook[positionKey];
    }, 'Posição atualizada.', false)) {
      position.textContent = value ? 'Retomar em ' + value : 'Nenhuma posição registrada.';
      editor.elements.position.value = value;
    }
  }
  const resume = savedSeconds(saved);
  if (player && resume !== null) {
    player.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(player.duration) && resume < player.duration) player.currentTime = resume;
    }, {once:true});
  }
  return el('div', {class:'media-progress'}, status, position,
    editor,
    el('div', {class:'actions'},
      player && button('Guardar ponto do player', () => {
        if (player.readyState < 1 || player.seeking) {
          ctx.feedback('Aguarde o player carregar este ponto antes de o guardar.');
          return;
        }
        savePosition(timeLabel(player.currentTime));
      }),
      complete));
}

function resourceCard(r, {withLesson = false, ctx} = {}) {
  const media = isMedia(r.kind);
  const duration = r.durationLabel || (r.durationSeconds > 0
    ? Math.floor(r.durationSeconds / 60) + ' min ' + r.durationSeconds % 60 + ' s' : null);
  const asset = localAsset(r.assetUrl) ? r.assetUrl : null;
  const player = asset && ['audio','video','audiolivro'].includes(r.kind)
    ? el(r.kind === 'video' ? 'video' : 'audio', {
      controls:'', preload:'metadata', playsinline:'', src:asset, 'aria-label':r.title
    }) : null;
  const action = materialLink(r);
  const blocked = !asset && (!r.activatable || (r.accessCheck?.httpStatus != null && r.accessCheck.httpStatus !== 200));
  const kind = r.details?.kind?.split(' · ')[0] || r.kind;
  return el('section', {class:media ? 'audio-player' : 'card', 'data-media-kind':media ? r.kind : null},
    el('header', {}, text([kind, r.details?.year, duration].filter(Boolean).join(' · '), 'eyebrow'), el('h3', {}, r.title)),
    r.credit && text(r.credit, 'muted'), r.purpose && text(r.purpose),
    r.accessNote && text(r.accessNote, 'muted'),
    r.fallbackNote && text(r.fallbackNote, 'muted'),
    r.transcript && text('Transcrição disponível na página do editor.', 'muted'),
    player, r.kind === 'simulador' && /^\.\/editorial\/files\/recursos\/[A-Z0-9]+-[a-z-]+\.html$/.test(asset) &&
      el('iframe', {src:asset, title:r.title, loading:'lazy', sandbox:'allow-scripts', class:'simulator'}),
    youtubePlayer(r),
    el('div', {class:'actions'}, action,
      asset && r.canonicalUrl && safeOutbound('Página da publicação', r.canonicalUrl),
      r.embed?.policy === 'allowed' && !action && safeOutbound('Abrir vídeo na fonte', r.canonicalUrl),
      withLesson && r.moduleUids?.map(uid => nav('Ver atividade ' + uid.split(':')[1], itemRoute(uid)))),
    blocked && text(action ? 'O acesso direto ficou inconclusivo. A alternativa leva a uma fonte consultável.'
      : 'Acesso direto inconclusivo. Use a explicação, os exemplos ou o roteiro no material relacionado.', 'muted'),
    blocked && r.canonicalUrl && safeOutbound('Tentar abrir o recurso original', r.canonicalUrl),
    ctx && media && mediaProgress(ctx, r, player),
    r.license && text('Licença · ' + r.license, 'muted'));
}

export function listening(ctx, selected) {
  const kind = isMedia(selected) ? selected : 'episódio';
  const tabs = el('nav', {class:'listening-tabs actions', 'aria-label':'Tipos de mídia'},
    Object.entries(mediaKinds).map(([id, definition]) => el('a', {href:'#/escuta/' + encodeURIComponent(id),
      'aria-current':id === kind ? 'page' : null}, definition.tab)));
  return [ctx.title('Escuta ativa'), tabs, loadView(ctx,
    () => Promise.all([loadEditorial('resources.json'), loadLearningCatalog()]), ([{resources},{items}]) => {
    const grouped = new Map();
    for (const r of resources.filter(r => r.kind === kind)) {
      const key = r.assetUrl || r.canonicalUrl || r.id;
      const existing = grouped.get(key);
      grouped.set(key, existing ? {...existing,
        ...(r.durationSeconds && !existing.durationSeconds ? r : {}),
        id:existing.id,
        moduleUids:[...new Set([...(existing.moduleUids ?? []), ...(r.moduleUids ?? [])])]
      } : r);
    }
    const matching = [...grouped.values()];
    const inProgress = matching.filter(resource => {
      const id = mediaIdentity(resource);
      const position = id.startsWith('escuta:') ? 'audio/' + id.split(':')[1] : 'editorial/media/position/' + id;
      return ctx.state.notebook[position] && !ctx.state.notebook['editorial/media/completed/' + id];
    });
    const model = {episódio:'podcast', audiolivro:'audiobook', filme:'film', video:'video'}[kind];
    const linked = new Set(resources.flatMap(resource => resource.moduleUids || []));
    const editions = model ? items.filter(item => item.model === model && !linked.has(item.uid)) : [];
    const cards = [...inProgress, ...matching.filter(resource => !inProgress.includes(resource))]
      .map(r => resourceCard(r, {withLesson:true, ctx}));
    return el('section', {class:'media-shelf'}, el('h2', {}, mediaKinds[kind].heading), cards,
      editions.length > 0 && indexRows(editions),
      !matching.length && !editions.length &&
        text(kind === 'audiolivro' ? 'Ainda não há audiolivros aprovados no acervo.' : 'Nenhum recurso nesta categoria.'));
  })];
}

export function editorialItem(ctx, uid, mode) {
  if (!validUid(uid)) return [ctx.title('Material indisponível'), nav('Explorar', 'explorar')];
  const group = uid.split(':')[0];
  return [nav(groups[group] || 'Explorar', groups[group] ? 'explorar/' + group : 'explorar'),
    loadView(ctx, () => loadLearningMaterial(uid), item => renderLearningPage(ctx, item, mode, {
      queue:() => queueButton(ctx, item), resource:resourceCard
    }))];
}

export function editorialGuide(ctx, name) {
  if (!/^(biblia|[CDGHM])$/.test(name ?? '')) return [ctx.title('Guia indisponível')];
  return [nav('Explorar', 'explorar'),
    loadView(ctx, () => loadEditorial('guides/' + name + '.json'), guide => [
      ctx.title(name === 'biblia' ? 'Leitura bíblica' : 'Guia do acervo'),
      reading(guide.html), name === 'biblia' && nav('Retomar posição registrada', 'bible')])];
}

export function editorialReview(ctx, domain) {
  const area = domain === 'ingles' ? 'Inglês' : domain === 'acervo' ? 'Demais áreas' : 'CPOR';
  const inScope = key => domain === 'acervo'
    ? key.startsWith('editorial/') && !/^editorial\/(ingles|cpor):/.test(key)
    : key.startsWith('editorial/' + (domain === 'ingles' ? 'ingles:' : 'cpor:'));
  const keys = new Set(Object.entries(ctx.state.attempts)
    .filter(([key,info]) => inScope(key) && info.due && info.due <= ctx.today)
    .map(([key]) => key));
  async function reviewItems() {
    const uids = [...new Set([...keys].map(key => key.split('/')[1]))];
    return Promise.allSettled(uids.map(loadLearningMaterial));
  }
  return [ctx.title('Revisão espaçada', area),
    keys.size ? loadView(ctx, reviewItems, items => {
      const exercises = items.flatMap(result => {
        if (result.status !== 'fulfilled') return [];
        const item = result.value;
        return exerciseBlocks(item).map(block => block.exercise).filter(q => keys.has(exerciseKey(item, q))).map(q => [
          nav('Retomar · ' + item.title, itemRoute(item.uid)), renderExercise(ctx, asExercise(q), exerciseKey(item, q))
        ]);
      });
      return [items.some(row => row.status === 'rejected') &&
        text('Parte do acervo não está disponível nesta sessão. Seus registros continuam guardados.'),
        exercises, !exercises.length && text('Nenhuma questão disponível para revisão nesta sessão.')];
    }) : text('Nenhuma questão do acervo vence hoje.'),
    nav('Explorar', 'explorar')];
}

const examKey = 'editorial/simulado';
function currentExam(ctx) {
  try {
    const current = JSON.parse(ctx.state.notebook[examKey] || '{}');
    return Array.isArray(current.ids) && current.ids.length && current.ids.every(id => typeof id === 'string') &&
      Array.isArray(current.answers) && current.answers.every(answer => answer === null || typeof answer === 'string') &&
      typeof current.done === 'boolean' ? current : null;
  } catch {
    return null;
  }
}

export function editorialExam(ctx, step) {
  return [ctx.title('Simulado autoral', 'CPOR · 41 itens no banco'), nav('Estudo CPOR', 'explorar/cpor'),
    loadView(ctx, () => loadEditorial('exam.json'), ({questions}) => {
      const eligible = questions.filter(q => ctx.state.notebook[studied(q.moduleUid)]);
      const current = currentExam(ctx);
      const selected = current ? current.ids.map(id => questions.find(q => q.id === id)) : [];
      if (selected.some(q => !q)) return text('O simulado salvo pertence a outra edição do acervo. Exporte seus dados em Ajustes.');
      function save(data, route) {
        if (ctx.save(state => {
          if (current?.done && data !== current) {
            const archive = 'editorial/simulado/historico';
            const previous = JSON.parse(state.notebook[archive] || '[]');
            state.notebook[archive] = JSON.stringify([...previous, current]);
          }
          state.notebook[examKey] = JSON.stringify(data);
        }, '', false) && route) ctx.go(route);
      }
      if (current?.done && step === 'resultado') return [text('Compare os argumentos e cálculos. As respostas abertas pedem autocorreção.'),
        selected.map((q, i) => card(el('h2', {}, q.prompt), text(current.answers[i] || 'Em branco'),
          el('h3', {}, 'Resposta de referência'), text(q.modelAnswer),
          nav('Rever explicação', itemRoute(q.moduleUid)))), nav('Voltar ao simulado', 'simulado')];
      const position = Number(step);
      if (current && !current.done && Number.isInteger(position) && selected[position]) {
        const q = selected[position];
        const editor = form(position + 1 === selected.length ? 'Encerrar e corrigir' : 'Salvar e avançar', ({answer}) => {
          current.answers[position] = answer;
          current.done = position + 1 === selected.length;
          current.position = current.done ? position : position + 1;
          save(current, current.done ? 'simulado/resultado' : 'simulado/' + (position + 1));
        }, field('Sua resposta', 'answer', current.answers[position] || '', {multiline:true}));
        editor.addEventListener('input', () => {
          current.answers[position] = editor.elements.answer.value;
          current.position = position;
          save(current);
        });
        return [card(text('Questão ' + (position + 1) + ' de ' + selected.length, 'eyebrow'), el('h2', {}, q.prompt),
          editor),
        position > 0 && nav('Questão anterior', 'simulado/' + (position - 1))];
      }
      const unanswered = current ? selected.findIndex((_, i) => current.answers[i] == null) : -1;
      return [text('Itens autorais para praticar após estudar as aulas. A ficha oficial informa os temas do programa.'),
        text(eligible.length + ' de ' + questions.length + ' tópicos com estudo registrado.'),
        current && !current.done ? nav('Continuar simulado', 'simulado/' + Math.max(0, Math.min(selected.length - 1, Number.isInteger(current.position) ? current.position : unanswered)), 'primary')
          : eligible.length > 0 && button('Iniciar com os tópicos estudados', () => save({
            ids:eligible.map(q => q.id), answers:[], done:false, position:0
          }, 'simulado/0'), 'primary'),
        current?.done && nav('Ver a última correção', 'simulado/resultado')];
    })];
}
