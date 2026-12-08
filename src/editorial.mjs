import {button, card, el, field, form, nav, normal, outbound, text} from './dom.mjs';
import {submitAttempt} from './state.mjs';

const groups = {
  cpor:'CPOR', ingles:'Inglês', artigos:'Artigos', dossies:'Dossiês', habilidades:'Oficinas',
  literatura:'Literatura', escuta:'Episódios', cultura:'Cultura', cinema:'Cinema', missoes:'Missões'
};
const audioKinds = new Set(['audio','video','episódio','filme']);
const requests = new Map();
const itemRoute = (uid, mode) => 'acervo/' + uid + (mode ? '/' + mode : '');
const itemPath = uid => 'items/' + uid.replace(':','/') + '.json';
const attemptId = (item, question) => 'editorial/' + item.uid + '/' + question.id;
const studied = uid => 'editorial/studied/' + uid;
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

function indexRows(items) {
  return el('ul', {class:'shelf'}, items.map(item => el('li', {}, nav(item.title, itemRoute(item.uid)),
    text([item.id, item.minutesEstimate && item.minutesEstimate + ' min'].filter(Boolean).join(' · '), 'muted'))));
}

export function explore(ctx, group) {
  const back = group ? nav('Todas as categorias', 'explorar') : null;
  return [ctx.title(group === 'fila' ? 'Fila de leitura e estudo' : groups[group] || 'Explorar'), back,
    loadView(ctx, () => loadEditorial('index.json'), ({items, coreCount}) => {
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
      if (groups[group]) {
        const groupItems = items.filter(item => item.uid.startsWith(group + ':'));
        const complementGuide = {literatura:'C',escuta:'D',cultura:'G',cinema:'H',missoes:'M'}[group];
        return [complementGuide && nav('Abrir guia do acervo', 'guia/' + complementGuide),
          group === 'ingles' && nav('Revisões programadas', 'revisao/ingles'),
          indexRows(groupItems)];
      }
      const results = el('div', {});
      const summary = text('', 'muted');
      summary.setAttribute('role', 'status');
      const search = el('input', {type:'search', placeholder:'Ex.: geometria, piano, A03', value:searchTerm});
      function filter() {
        searchTerm = search.value;
        const query = normal(searchTerm);
        const matches = query ? items.filter(item => normal(item.uid + ' ' + item.id + ' ' + item.title + ' ' + item.category).includes(query)) : [];
        summary.textContent = query ? matches.length + (matches.length === 1 ? ' resultado' : ' resultados') : coreCount + ' materiais no núcleo editorial';
        results.replaceChildren(...(matches.length ? [indexRows(matches)] : []));
      }
      search.addEventListener('input', filter);
      filter();
      return [el('div', {class:'actions'}, nav('Fila', 'explorar/fila'), nav('Revisões', 'revisao'),
        nav('Bíblia', 'guia/biblia')),
      el('label', {}, 'Buscar no acervo', search), summary, results,
      el('nav', {class:'group-grid', 'aria-label':'Categorias do acervo'}, Object.entries(groups)
        .map(([key, label]) => nav(label, 'explorar/' + key)))];
    })];
}

function materialLink(r) {
  if (r.assetUrl) return outbound(r.kind === 'publicacao_original' ? 'Abrir PDF integral' : 'Abrir arquivo', r.assetUrl);
  if (r.fallbackUrl && !r.fallbackUnconfirmed && (!r.activatable || (r.accessCheck?.httpStatus && r.accessCheck.httpStatus !== 200))) {
    return outbound('Abrir alternativa', r.fallbackUrl);
  }
  if (r.activatable && r.canonicalUrl && !(r.accessCheck?.httpStatus && r.accessCheck.httpStatus !== 200)) {
    return outbound(r.kind === 'publicacao_original' || r.kind === 'reportagem_original' ? 'Abrir publicação original' : 'Abrir na fonte', r.canonicalUrl);
  }
  return null;
}

function resourceCard(r, withLesson = false, ctx) {
  const duration = r.durationLabel || (r.durationSeconds > 0
    ? Math.floor(r.durationSeconds / 60) + ' min ' + r.durationSeconds % 60 + ' s' : null);
  const player = r.assetUrl && (r.kind === 'audio' || r.kind === 'video')
    ? el(r.kind === 'audio' ? 'audio' : 'video', {controls:'', preload:'metadata', playsinline:'', src:r.assetUrl, 'aria-label':r.title})
    : null;
  const action = materialLink(r);
  const blocked = !r.assetUrl && (!r.activatable || (r.accessCheck?.httpStatus != null && r.accessCheck.httpStatus !== 200));
  return el('section', {class:audioKinds.has(r.kind) ? 'audio-player' : 'card'},
    text([r.kind, duration].filter(Boolean).join(' · '), 'eyebrow'), el('h3', {}, r.title),
    r.credit && text(r.credit, 'muted'), r.purpose && text(r.purpose),
    r.accessNote && text(r.accessNote, 'muted'),
    r.fallbackNote && text(r.fallbackNote, 'muted'),
    r.transcript && text('Transcrição disponível na página do editor.', 'muted'),
    player, r.kind === 'simulador' && r.assetUrl && el('iframe', {src:r.assetUrl, title:r.title, loading:'lazy', sandbox:'allow-scripts', class:'simulator'}),
    el('div', {class:'actions'}, action,
      r.assetUrl && r.canonicalUrl && outbound('Página da publicação', r.canonicalUrl),
      withLesson && r.moduleUids?.map(uid => nav('Ver atividade ' + uid.split(':')[1], itemRoute(uid)))),
    blocked && text(action ? 'O acesso direto ficou inconclusivo. A alternativa leva a uma fonte consultável.'
      : 'Acesso direto inconclusivo. Use a explicação, os exemplos ou o roteiro no material relacionado.', 'muted'),
    blocked && r.canonicalUrl && el('details', {}, el('summary', {}, 'Endereço original'),
      outbound('Tentar abrir o recurso original', r.canonicalUrl)),
    ctx && listeningPosition(ctx, r.moduleUids.find(uid => uid.startsWith('escuta:'))),
    r.license && el('details', {}, el('summary', {}, 'Crédito e acesso'), text(r.license)));
}

export function listening(ctx, selected) {
  return [ctx.title('Escuta ativa'), loadView(ctx, () => loadEditorial('resources.json'), ({resources}) => {
    const grouped = new Map();
    for (const r of resources.filter(r => audioKinds.has(r.kind))) {
      const key = r.assetUrl || r.canonicalUrl || r.id;
      const existing = grouped.get(key);
      grouped.set(key, existing ? {...existing,
        ...(r.durationSeconds && !existing.durationSeconds ? r : {}),
        moduleUids:[...new Set([...(existing.moduleUids ?? []), ...(r.moduleUids ?? [])])]
      } : r);
    }
    const media = [...grouped.values()];
    const kinds = [['episódio','Episódios'],['audio','Áudios'],['video','Vídeos'],['filme','Cinema']];
    const kind = kinds.some(([id]) => id === selected) ? selected : 'episódio';
    const tabs = el('nav', {class:'actions', 'aria-label':'Tipos de mídia'},
      kinds.map(([id, label]) => el('a', {href:'#/escuta/' + encodeURIComponent(id),
        'aria-current':id === kind ? 'page' : null}, label)));
    const matching = media.filter(r => r.kind === kind);
    return [tabs, matching.length ? matching.map(r =>
      resourceCard(r, true, r.moduleUids?.some(uid => uid.startsWith('escuta:')) ? ctx : null))
      : text('Nenhum recurso nesta categoria.')];
  })];
}

function reading(fragment) {
  // The release build permits only inert editorial markup with validated asset references.
  const node = el('article', {class:'reading'});
  node.innerHTML = fragment || '';
  return node;
}

function englishSession(fragment, number) {
  const node = reading(fragment);
  if (!number) return node;
  const article = node.firstElementChild;
  if (!article) return node;
  const children = [...article.children];
  const matches = children.flatMap((child, i) =>
    child.tagName === 'H2' && /\bSessão [123]\b/i.test(child.textContent) ? [i] : []);
  if (matches.length !== 3) return node;
  const start = matches[number - 1];
  const end = matches[number] ?? children.length;
  const supplements = number === 3 ? [] : children.slice(matches[2] + 1).filter(child =>
    child.tagName === 'H2' && /escuta|fontes|mídias|revisão|conversação/i.test(child.textContent));
  const afterSessions = supplements[0] ? children.slice(children.indexOf(supplements[0])) : [];
  article.replaceChildren(...children.slice(0, matches[0]), ...children.slice(start, end), ...afterSessions);
  return node;
}

function exercise(ctx, item, question) {
  const id = attemptId(item, question);
  const previous = ctx.state.attempts[id];
  const output = el('p', {class:'feedback', role:'status', tabindex:'-1'});
  const followUp = text(previous?.due ? 'Revisão prevista para ' + previous.due.split('-').reverse().join('/') : '', 'muted');
  const response = (correct, message) => {
    if (!ctx.save(state => submitAttempt(state, id, correct), '', false)) return;
    output.textContent = message;
    followUp.textContent = 'Revisão prevista para ' + ctx.state.attempts[id].due.split('-').reverse().join('/');
    output.focus();
  };
  const note = question.difficulty && text('Dificuldade · ' + question.difficulty, 'eyebrow');
  const hint = question.reviewSection && text('Retome · ' + question.reviewSection, 'muted');
  if (question.options?.length && Number.isInteger(question.answerIndex)) {
    return card(note, el('h3', {}, question.prompt), el('div', {class:'answer-list'},
      question.options.map((label, i) => button(label, () => {
        const correct = i === question.answerIndex;
        response(correct, (correct ? 'Correto. ' : 'Resposta de referência: ' + question.options[question.answerIndex] + '. ') +
          (question.feedback ?? ''));
      }))), output, hint, followUp);
  }
  if (!question.modelAnswer) return null;
  return card(note, el('h3', {}, question.prompt), text('Resolva no caderno e compare o raciocínio.'),
    el('details', {}, el('summary', {}, 'Conferir resposta comentada'),
      text(question.modelAnswer), question.feedback && text(question.feedback),
      el('div', {class:'actions'}, button('Meu raciocínio corresponde', () => response(true, 'Autoavaliação registrada.')),
        button('Preciso revisar', () => response(false, 'Questão incluída na revisão.')))), output, hint,
    followUp);
}

function completeSession(ctx, key) {
  return ctx.state.notebook[key]
    ? text('Estudo registrado.', 'muted')
    : button('Registrar estudo da explicação', () => ctx.save(state => { state.notebook[key] = ctx.today; },
      'Estudo registrado. A prática independente está disponível.'), 'primary');
}

function objectives(item) {
  return Boolean(item.objectives?.length) && card(el('h2', {}, 'Objetivos'), el('ul', {}, item.objectives.map(value => el('li', {}, value))));
}

function sources(item) {
  const refs = [...new Map([...(item.sources ?? []), ...item.references].filter(ref => ref.url).map(ref => [ref.url, ref])).values()];
  return refs.length > 0 && el('details', {}, el('summary', {}, 'Fontes e licenças'), el('ul', {}, refs.map(ref => el('li', {},
    outbound(ref.title || ref.url, ref.url), ref.license && text(ref.license, 'muted')))));
}

function listeningPosition(ctx, uid) {
  // Keep the same position as the original episode screen.
  const key = 'audio/' + uid.split(':')[1];
  const saved = ctx.state.notebook[key] || '';
  const position = text(saved ? 'Retomar em ' + saved : 'Nenhuma posição registrada.', 'muted');
  return el('div', {}, position,
    form('Guardar posição', ({position: value}) => {
      value = value.trim();
      if (ctx.save(state => { state.notebook[key] = value; }, 'Posição atualizada.', false)) {
        position.textContent = value ? 'Retomar em ' + value : 'Nenhuma posição registrada.';
      }
    }, field('Último trecho ou minuto ouvido', 'position', saved, {placeholder:'Ex.: 12:40'})));
}

function complementaryItem(ctx, item) {
  const detail = item.details ?? {};
  return [item.context && text(item.context), detail.description && !item.media.some(r => r.purpose === detail.description) && text(detail.description),
    [detail.location, detail.when,
      !item.media.some(r => r.durationLabel === detail.duration) && detail.duration,
      !item.media.some(r => r.accessNote === detail.access) && detail.access].filter(Boolean).map(value => text(value, 'muted')),
    item.evidence && card(el('h2', {}, 'Resultado da missão'), text(item.evidence)),
    item.media.length ? item.media.map(r => resourceCard(r)) : item.source && outbound('Abrir referência', item.source),
    item.uid.startsWith('escuta:') && listeningPosition(ctx, item.uid),
    detail.related?.map(([label, url]) => el('p', {}, outbound(label, url))),
    item.group === 'C' && text('Use o exemplar físico se já o tiver. Registre a posição real e as impressões no caderno.')];
}

export function editorialItem(ctx, uid, mode) {
  if (!/^[a-z]+:[A-Z0-9-]+$/.test(uid ?? '')) return [ctx.title('Material indisponível'), nav('Explorar', 'explorar')];
  const group = uid.split(':')[0];
  const number = /^[123]$/.test(mode) && group === 'ingles' ? Number(mode) : null;
  return [nav(groups[group] || 'Explorar', 'explorar/' + group),
    loadView(ctx, () => loadEditorial(itemPath(uid)), item => {
      const key = studied(uid + (number ? '/' + number : ''));
      const practice = item.questions?.filter(q => !number || q.session === number);
      const isCourse = group === 'cpor' || group === 'ingles';
      const resources = item.media.filter(r => !['diagrama','mapa','publicacao_original','reportagem_original','aprofundamento'].includes(r.kind));
      return [ctx.title(item.title, [item.category, item.officialTopic && 'Ficha oficial · ' + item.officialTopic,
        number && 'Sessão ' + number + ' de 3'].filter(Boolean).join(' · ')),
      el('div', {class:'actions'}, queueButton(ctx, item)),
      !item.html ? complementaryItem(ctx, item) : [
        group === 'artigos' && item.media.filter(r => ['publicacao_original','reportagem_original'].includes(r.kind)).map(r => resourceCard(r)),
        group === 'ingles' && el('nav', {class:'actions', 'aria-label':'Sessões de inglês'},
          [1,2,3].map(n => el('a', {href:'#/' + itemRoute(uid, n), 'aria-current':n === number ? 'page' : null}, 'Sessão ' + n))),
        objectives(item),
        mode !== 'pratica' && (group === 'ingles' ? englishSession(item.html, number) : reading(item.html)),
        item.supplementalHtml && mode !== 'pratica' && el('details', {}, el('summary', {}, 'Guia complementar'), reading(item.supplementalHtml)),
        isCourse && el('div', {class:'actions'},
          mode !== 'pratica' && (group !== 'ingles' || number) && completeSession(ctx, key),
          group === 'cpor' && (mode === 'pratica' ? nav('Voltar à explicação', itemRoute(uid)) : nav('Prática independente', itemRoute(uid, 'pratica'))),
          nav('Revisões programadas', group === 'ingles' ? 'revisao/ingles' : 'revisao')),
        (group === 'cpor' && mode === 'pratica' || group === 'ingles' && number) && ctx.state.notebook[key] && Boolean(practice?.length) &&
          el('section', {}, el('h2', {}, 'Exercícios com feedback'), practice.map(q => exercise(ctx, item, q))),
        group === 'cpor' && mode === 'pratica' && !ctx.state.notebook[key] &&
          text('Leia a explicação e os exemplos antes de começar os exercícios.'),
        group === 'ingles' && number && nav(number === 3 ? 'Voltar à unidade' : 'Próxima sessão', itemRoute(uid, number === 3 ? null : number + 1)),
        group === 'artigos' && item.media.filter(r => r.kind === 'aprofundamento').map(r => resourceCard(r)),
        resources.length > 0 && mode !== 'pratica' && el('section', {}, el('h2', {}, 'Recursos da atividade'), resources.map(r => resourceCard(r))),
        sources(item)
      ]];
    })];
}

export function editorialGuide(ctx, name) {
  if (!/^(biblia|[CDGHM])$/.test(name ?? '')) return [ctx.title('Guia indisponível')];
  return [nav('Explorar', 'explorar'),
    loadView(ctx, () => loadEditorial('guides/' + name + '.json'), guide => [
      ctx.title(name === 'biblia' ? 'Leitura bíblica' : 'Guia do acervo'),
      reading(guide.html), name === 'biblia' && nav('Retomar posição registrada', 'bible')])];
}

export function editorialReview(ctx, domain) {
  const prefix = 'editorial/' + (domain === 'ingles' ? 'ingles:' : 'cpor:');
  const keys = Object.entries(ctx.state.attempts).filter(([key, info]) => key.startsWith(prefix) && info.due && info.due <= ctx.today);
  return [ctx.title('Revisão espaçada', domain === 'ingles' ? 'Inglês' : 'CPOR'),
    keys.length ? loadView(ctx, () => Promise.all([...new Set(keys.map(([key]) => key.split('/')[1]))]
      .map(uid => loadEditorial(itemPath(uid)))), items => items.flatMap(item =>
        (item.questions ?? []).filter(q => keys.some(([key]) => key === attemptId(item, q))).map(q => [
          nav('Retomar · ' + item.title, itemRoute(item.uid)), exercise(ctx, item, q)
        ]))) : text('Nenhuma questão do acervo vence hoje.'),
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
          el('details', {}, el('summary', {}, 'Ver resposta de referência'), text(q.modelAnswer)),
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
