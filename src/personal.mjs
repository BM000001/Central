import {el, text, card, button, nav, outbound, form, field, normal, dateLabel} from './dom.mjs';
import {decode, grantXP, importReadingHistory, readingStatuses} from './state.mjs';
import {localDate} from '../data/season.mjs';
import {books} from '../data/legacy.mjs';
import {bookContexts} from '../data/experiences.mjs';
import {bibleBooks, bibleContexts, bibleGroups, bibleReference} from '../data/bible.mjs';

const uid = () => globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2);
const labelDate = () => localDate();
const weekdays = [
  ['studies', 'Faculdade e carreira', ['Disciplina', 'Nota', 'Pendência', 'Monitoria', 'Iniciação científica', 'Extensão', 'Optativa', 'Intercâmbio', 'Evento', 'Contato', 'Portfólio', 'Currículo', 'Estágio']],
  ['health', 'Saúde e movimento', ['Sono', 'Corrida', 'Musculação', 'Alimentação', 'Recuperação']],
  ['finance', 'Orçamento', ['Receita realizada', 'Despesa realizada', 'Despesa prevista', 'Receita prevista', 'Meta de economia']]
];
const select = (label, name, values, selected) => {
  const input = el('select', {name}, values.map(value => el('option', {value}, value || 'Selecione')));
  input.value = selected;
  return el('label', {}, el('span', {}, label), input);
};

const labelPassage = ({book, chapter, verse}) => book + ' ' + chapter + (verse ? ':' + verse : '');

export function bible(ctx) {
  const saved = ctx.state.bible;
  const current = saved ?? {book: '', chapter: '', verse: '', note: ''};
  const url = bibleReference(current.book, current.chapter, current.verse);
  const context = Object.hasOwn(bibleContexts, current.book) && bibleContexts[current.book];
  const history = ctx.state.bibleHistory ?? [];
  const byBook = new Map();
  for (const entry of history) {
    if (!bibleReference(entry.book, entry.chapter, entry.verse)) continue;
    if (!byBook.has(entry.book)) byBook.set(entry.book, new Set());
    byBook.get(entry.book).add(entry.chapter);
  }
  const selectBook = el('select', {id: 'bible-book', name: 'book', required: ''},
    el('option', {value: ''}, 'Selecione o livro'),
    bibleGroups.map(group => el('optgroup', {label: group.label},
      group.books.map(book => el('option', {value: book.name}, book.name)))));
  selectBook.value = bibleBooks.some(book => book.name === current.book) ? current.book : '';

  const selectedIndex = bibleBooks.findIndex(book => book.name === current.book);
  const chapter = Number(current.chapter);
  const next = url && !current.verse && (chapter < bibleBooks[selectedIndex].chapters
    ? [current.book, String(chapter + 1)]
    : bibleBooks[selectedIndex + 1] && [bibleBooks[selectedIndex + 1].name, '1']);

  return [
    ctx.title('Bíblia', 'Leitura sequencial e estudo das passagens'),
    card(el('h2', {}, url ? labelPassage(current) : 'Qual foi sua última passagem?'),
      url && outbound('Reabrir a passagem em NVI no YouVersion', url),
      next && text(outbound('Abrir o próximo capítulo em NVI', bibleReference(...next))),
      !url && saved && current.book && text('Posição anterior a confirmar · ' + labelPassage(current)),
      form('Confirmar passagem lida', values => {
        const verse = values.verse.replace(/\s*[-–]\s*/g, '-').trim();
        const entry = {book: values.book, chapter: values.chapter, verse, note: values.note.trim()};
        if (!bibleReference(entry.book, entry.chapter, entry.verse)) {
          ctx.feedback('Confira o livro, o número do capítulo e a ordem do intervalo de versículos.');
          return;
        }
        ctx.save(state => {
          state.bible = entry;
          const sessions = (state.bibleHistory ??= []);
          if (!sessions.length || !Object.keys(entry).every(key => entry[key] === sessions[0][key])) {
            sessions.unshift({...entry, id: uid(), date: labelDate()});
          }
        }, 'Passagem registrada.');
      },
      el('label', {for: 'bible-book'}, 'Livro'), selectBook,
      field('Capítulo', 'chapter', current.chapter, {required: '', inputmode: 'numeric', pattern: '[1-9][0-9]*'}),
      field('Versículo ou intervalo lido', 'verse', current.verse, {placeholder: '12–18'}),
      text('Deixe os versículos em branco quando leu o capítulo inteiro.'),
      field('Anotações e perguntas pessoais', 'note', current.note, {multiline: true}))),
    card(el('h2', {}, 'Contexto da leitura'),
      context ? el('dl', {},
        el('dt', {}, 'Estrutura literária'), el('dd', {}, context.outline),
        el('dt', {}, 'História e geografia'), el('dd', {}, context.geography),
        el('dt', {}, 'Uma conexão para explorar'), el('dd', {}, context.reading))
        : text('Ao ler, observe o gênero do texto, os lugares nomeados, a voz que narra e as palavras que se repetem.'),
      el('ul', {},
        el('li', {}, outbound('Panoramas dos livros e interpretação religiosa · BibleProject', 'https://bibleproject.com/videos/')),
        el('li', {}, nav('Como a Bíblia chegou até nós?', 'item/B01')),
        el('li', {}, nav('Como a tecnologia recupera manuscritos antigos?', 'item/B15')),
        el('li', {}, nav('A formação do cânon do Novo Testamento', 'item/A02')))),
    card(el('h2', {}, 'Mapa dos registros'),
      byBook.size
        ? el('ul', {}, bibleBooks.filter(book => byBook.has(book.name)).map(book =>
          el('li', {}, book.name, ' · capítulos com registros: ',
            [...byBook.get(book.name)].sort((a, b) => Number(a) - Number(b)).join(', '))))
        : text('O mapa será preenchido com as passagens que você confirmar aqui.'),
      history.length > 0 && el('section', {}, el('h3', {}, 'Histórico de passagens e anotações'),
        el('ol', {class: 'journal-list'}, history.map(entry => {
          const link = bibleReference(entry.book, entry.chapter, entry.verse);
          return el('li', {}, el('time', {datetime: entry.date}, dateLabel(entry.date)),
            link ? outbound(labelPassage(entry), link) : text(labelPassage(entry)),
            entry.note && text(entry.note));
        }))))
  ];
}

export function library(ctx, target) {
  const exploration = 'Dr. Stone';
  const recorded = Object.keys(ctx.state.books).filter(title => !books.includes(title) && title !== exploration);
  const status = title => ctx.state.books[title]?.readingStatus;
  const position = title => ctx.state.books[title]?.position;
  const listing = titles => el('ul', {class: 'shelf'}, titles.map(title => el('li', {},
    nav(title, 'library/' + encodeURIComponent(title)),
    status(title) && text(status(title), 'muted'),
    position(title) && text(position(title), 'muted'))));
  const physical = books.includes(target);
  const exploring = target === exploration;
  const book = physical || exploring || recorded.includes(target) ? target : '';
  if (!book) return [
    ctx.title('Literatura', 'Biblioteca física, exploração e histórico pessoal'),
    card(el('h2', {}, 'Estante física'), listing(books)),
    card(el('h2', {}, 'Obra para explorar'), listing([exploration])),
    card(el('h2', {}, 'Histórico de outras obras'), recorded.length ? listing(recorded) : text('Nenhum título registrado neste histórico.'),
      nav('Importar histórico de leitura em Ajustes', 'settings'))
  ];

  const saved = ctx.state.books[book] ?? {position: '', sessions: []};
  return [ctx.title(book, physical ? 'Leitura em formato físico' : exploring ? 'Exploração literária' : 'Histórico pessoal'),
    nav('Voltar à estante', 'library'),
    card(el('h2', {}, 'Antes de abrir o livro'),
      text(bookContexts[book] ?? 'Observe a voz que narra e descreva uma passagem que chamou sua atenção.'),
      exploring && nav('Seria possível reconstruir a civilização como em Dr. Stone?', 'item/B05'),
      book === 'Frankenstein' && nav('O moderno Frankenstein', 'item/M01')),
    card(el('h2', {}, 'Retomar leitura'),
      text(saved.position ? 'Última posição registrada: ' + saved.position : 'Nenhuma página ou capítulo registrado.'),
      form('Guardar sessão', ({position, note, minutes, readingStatus}) => {
        position = position.trim();
        note = note.trim();
        const changed = position !== saved.position || readingStatus !== (saved.readingStatus ?? '');
        if (!changed && !note && !minutes) {
          ctx.feedback('Registre a posição, a duração, uma impressão ou uma mudança na situação da leitura.');
          return;
        }
        ctx.save(state => {
          const current = state.books[book] ?? {position: '', sessions: []};
          const session = {id: uid(), date: labelDate(), text: note, position,
            ...(minutes && {minutes: Number(minutes)})};
          state.books[book] = {position, readingStatus, sessions: [...current.sessions, session]};
        }, 'Sessão de leitura guardada.');
      },
        field('Página ou capítulo', 'position', saved.position),
        select('Situação da leitura', 'readingStatus', ['', ...readingStatuses], saved.readingStatus ?? ''),
        field('Duração da sessão em minutos', 'minutes', '', {type: 'number', min: '1', max: '720', step: '1'}),
        field('Impressão ou pergunta', 'note', '', {multiline: true})),
      saved.sessions.slice().reverse().map(session => el('div', {class: 'history'},
        el('time', {datetime: session.date}, dateLabel(session.date)),
        session.position && text(session.position),
        session.minutes && text(session.minutes + ' min'),
        session.text && text(session.text)))
    )
  ];
}

export function diary(ctx, id) {
  const old = ctx.state.diary.find(entry => entry.id === id);
  const model = old ?? ctx.state.draft;
  const editor = form(old ? 'Atualizar entrada' : 'Guardar entrada', ({title, body, tags}) => {
    const saved = ctx.save(state => {
      const entry = {id: old?.id ?? uid(), date: old?.date ?? labelDate(), title, body, tags};
      state.diary = old ? state.diary.map(row => row.id === id ? entry : row) : [entry, ...state.diary];
      if (!old) state.draft = {title: '', body: '', tags: ''};
    }, 'Entrada guardada.', false);
    if (!saved) return;
    if (old) ctx.go('diary');
    else ctx.render();
  }, field('Título', 'title', model.title), field('Tags', 'tags', model.tags),
    field('Entrada', 'body', model.body, {multiline: true, required: ''}));
  if (!old) editor.addEventListener('input', () => {
    ctx.save(state => { state.draft = Object.fromEntries(new FormData(editor)); }, '', false);
  });
  const entries = el('ol', {class: 'journal-list'});
  const show = query => {
    entries.replaceChildren(...ctx.state.diary.filter(row => normal(row.title + ' ' + row.tags + ' ' + row.body).includes(normal(query)))
      .map(row => el('li', {},
        el('time', {datetime: row.date}, dateLabel(row.date)),
        nav(row.title || 'Entrada de diário', 'diary/' + encodeURIComponent(row.id)),
        text(row.tags, 'muted'), text(row.body))));
    if (!entries.children.length) entries.append(el('li', {}, 'Nenhuma entrada encontrada.'));
  };
  show('');
  const search = field('Buscar no diário', 'search', '', {type:'search'});
  search.addEventListener('input', event => show(event.target.value));
  return [ctx.title('Diário', 'Suas entradas ficam neste navegador.'),
    card(editor, old && nav('Voltar ao diário', 'diary')),
    !old && el('section', {class:'ed-journal-prompts'}, el('h2', {}, 'Perguntas para revisão semanal ou mensal'),
      text('O que vivi? O que aprendi? Qual dificuldade se repete? O que quero mudar, preservar ou deixar para depois?')),
    !old && card(el('h2', {}, 'Entradas'), search, entries)];
}

export function note(ctx, key, label = 'Minhas anotações') {
  return card(form('Guardar anotação', ({note}) => ctx.save(state => { state.notebook[key] = note; }, 'Anotação guardada.'),
    field(label, 'note', ctx.state.notebook[key] ?? '', {multiline: true})));
}

export function recordPage(ctx, key) {
  const [, title, types] = weekdays.find(item => item[0] === key);
  const rows = ctx.state.records[key] ?? [];
  const realized = rows.reduce((sum, row) => sum + (row.type === 'Receita realizada' ? Number(row.amount) : row.type === 'Despesa realizada' ? -Number(row.amount) : 0), 0);
  const projected = rows.reduce((sum, row) => sum + (row.type === 'Receita prevista' ? Number(row.amount) : row.type === 'Despesa prevista' ? -Number(row.amount) : 0), 0);
  return [ctx.title(title, 'Registro local'),
    key === 'finance' && card(text('Saldo realizado: ' + realized.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})),
      text('Movimentos previstos: ' + projected.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}))),
    key === 'studies' && card(outbound('Iniciação científica na PUC Minas', 'https://www.pucminas.br/ics/Paginas/INICIACAO-CIENTIFICA.aspx')),
    card(form('Adicionar registro', ({type, title, amount, notes, date}) => ctx.save(state => {
      (state.records[key] ??= []).unshift({id: uid(), title, type, amount, notes, date});
    }, 'Registro guardado.'), select('Categoria', 'type', types, types[0]),
    field('Título', 'title', '', {required: ''}), field('Data', 'date', labelDate(), {type:'date',required:''}),
    field(key === 'finance' ? 'Valor em reais' : 'Nota, duração ou medida', 'amount', '', key === 'finance' ? {type: 'number', min: 0, step: '.01', required: ''} : {}),
    field('Observação ou próximo passo', 'notes', '', {multiline: true}))),
    el('ol', {class:'journal-list'}, rows.map(row => el('li', {}, el('time', {}, dateLabel(row.date)), ' · ', row.type,
      el('h3', {}, row.title), text([row.amount, row.notes].filter(Boolean).join(' · ')))))
  ];
}

export function practiceEvidence(ctx, id, prompt, kind) {
  return card(form('Guardar resultado', ({evidence}) => ctx.save(state => {
    if (!evidence.trim()) return;
    state.notebook[id] = evidence;
    grantXP(state, id, kind);
  }, 'Resultado guardado.'), field(prompt, 'evidence', ctx.state.notebook[id] ?? '', {multiline:true,required:''})));
}

function readImport(file, ctx) {
  if (!file) return;
  file.text().then(content => {
    const imported = JSON.parse(content);
    if (imported?.kind === 'central-reading-history') {
      ctx.save(state => importReadingHistory(state, imported), 'Histórico importado. Posições, sessões e situações já registradas foram preservadas.');
      return;
    }
    const backup = decode(imported);
    if (window.confirm('Substituir os dados locais pelo backup selecionado?')) ctx.save(backup, 'Backup restaurado.');
  }).catch(error => ctx.feedback(error.message || 'Arquivo inválido.'));
}

export function settings(ctx) {
  const download = (contents, name) => {
    const url = URL.createObjectURL(new Blob([contents], {type: 'application/json'}));
    const link = el('a', {href:url, download:'central-' + name + '-' + labelDate() + '.json'});
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return [ctx.title('Ajustes', 'Tempo disponível e dados locais'),
    card(el('h2', {}, 'Aparência'), form('Aplicar aparência', ({appearance}) => ctx.setAppearance(appearance.toLowerCase()),
      select('Tema', 'appearance', ['Sistema', 'Claro', 'Escuro'],
        ({claro:'Claro', escuro:'Escuro'})[ctx.state.notebook['preferences/appearance']] || 'Sistema'))),
    card(el('h2', {}, 'Planejamento'), nav('Planejar um dia', 'planejamento'),
      form('Guardar disponibilidade', ({minutes}) => ctx.save(state => { state.minutes = Number(minutes); }, 'Disponibilidade atualizada.'),
      field('Minutos disponíveis em dia útil', 'minutes', ctx.state.minutes, {type:'number',min:0,max:720,required:''}))),
    card(el('h2', {}, 'Backup e histórico'),
      text('Diário, finanças e progresso ficam no navegador. A prévia e a versão publicada têm armazenamentos independentes. Guarde o arquivo exportado em local privado.'),
      button('Exportar dados', () => download(JSON.stringify(ctx.state, null, 2), 'backup')),
      ctx.unreadable !== undefined && button('Exportar registro original', () => download(ctx.unreadable, 'recuperacao')),
      el('label', {}, 'Importar backup ou histórico privado', el('input', {type:'file', accept:'.json,application/json', onchange:event => {
        const input = event.target;
        const file = input.files[0];
        input.value = '';
        readImport(file, ctx);
      }}))),
    card(el('h2', {}, 'Registros pessoais'), el('div', {class:'actions'},
      [['Diário','diary'],['Estante','library'],['Bíblia','bible'],['Faculdade','studies'],['Saúde','health'],
        ['Finanças','finance'],['Atividades próprias','extras']].map(([label, route]) => nav(label, route))))
  ];
}
