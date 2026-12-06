import {el, card, text, nav, outbound, form, field} from './dom.mjs';
import {catalogue, catalogueById, groups} from '../data/catalog.mjs';
import {dossiers} from '../data/dossiers.mjs';
import {publications} from '../data/publications.mjs';
import {projects} from '../data/experiences.mjs';
import {note, practiceEvidence} from './personal.mjs';

const cinemaContexts = {
  H01: 'Observe a relação entre intuição, demonstração e as instituições que formam comunidades matemáticas.',
  H02: 'A dramatização aborda criptografia e trabalho em equipe em contexto de guerra. Compare o problema matemático com a versão narrada no filme.',
  H03: 'Considere como dúvidas, preconceitos e qualidade da evidência influenciam uma deliberação coletiva.',
  H04: 'Explore a ligação entre curiosidade técnica, experimentação e oportunidades de formação.',
  H05: 'Compare a explicação científica com o uso de imagens para representar escalas que não observamos diretamente.',
  H06: 'Observe tensões entre tradição, autonomia e ensino.'
};
const audioContexts = {
  D04: ['Ciência Suja', 'Investigue como a divulgação de um suposto tratamento se relaciona com qualidade de evidência e decisões públicas.'],
  D05: ['Fronteiras no Tempo · César Agenor e Marcelo Silva', 'Relacione o contexto de Canudos com conflitos rurais na Primeira República.'],
  D06: ['Naruhodo · Ken Fujioka e Altay de Souza', 'Ouça como os apresentadores distinguem perguntas sobre sono, memória e sonho.'],
  D08: ['BibleProject', 'Use a série como apoio para reconhecer gêneros e estrutura literária.']
};
function listGroup(ctx, group) {
  if (!groups[group]) return [ctx.title('Acervo', 'Escolha a experiência'), el('div', {class:'group-grid'},
    Object.entries(groups).map(([id, name]) => nav(name, 'catalog/' + id)))];
  return [ctx.title(groups[group], 'Acervo da temporada'),
    el('ul', {class:'shelf'}, catalogue.filter(entry => entry.group === group).map(entry =>
      el('li', {}, nav(entry.title, 'item/' + entry.id), text(entry.kind ?? entry.status, 'muted'))))];
}
function audioDetail(ctx, entry) {
  const details = entry.details ?? {};
  const [fallbackProducer, fallbackDescription] = audioContexts[entry.id] ?? ['', 'A seleção precisa de confirmação do episódio ou da fonte.'];
  const producer = details.producer ?? fallbackProducer;
  const description = details.description ?? fallbackDescription;
  const key = 'audio/' + entry.id;
  return [ctx.title(entry.title, 'Escuta em plataforma externa'), nav('Voltar à seleção', 'catalog/D'),
    el('section', {class:'audio-player'},
      el('p', {class:'audio-mark', 'aria-hidden':'true'}, '◖♩◗'),
      el('h2', {}, producer || entry.title), text(description),
      text([details.kind, details.duration, details.access, details.published].filter(Boolean).join(' · '), 'muted'),
      details.related?.map(([label, url]) => el('p', {}, outbound(label, url))),
      entry.source ? outbound('Abrir episódio ou série na fonte', entry.source) : text('Link direto ainda em verificação.'),
      form('Guardar posição', ({position}) => ctx.save(state => { state.notebook[key] = position; }, 'Posição guardada.'),
        field('Último trecho ou minuto ouvido', 'position', ctx.state.notebook[key] ?? '', {placeholder:'Ex.: 12:40'}))),
    note(ctx, entry.id, 'Impressões da escuta (opcional)')];
}
function publication(ctx, entry) {
  const guide = publications[entry.id];
  const proposed = entry.id === 'A09' && entry.status === 'Proposto';
  return [ctx.title(entry.title, entry.kind ?? 'Publicação original'), nav('Voltar às publicações', 'catalog/A'),
    card(el('h2', {}, 'Leia a publicação original'),
      proposed ? text('Substituição proposta. Aguardando aprovação individual para entrar na temporada.') :
        entry.source ? el('p', {}, outbound('Abrir a publicação no site da fonte', entry.source)) : text('A correspondência com a publicação original ainda precisa de verificação.'),
      guide?.pdf && el('p', {}, outbound('Abrir PDF original integral' + (guide.pdfSize ? ' · ' + guide.pdfSize : ''), guide.pdf)),
      guide?.authors && text(guide.authors),
      guide?.institutions && text(guide.institutions, 'muted'),
      guide?.reference && text(guide.reference),
      guide?.license && text(guide.license)),
    guide && el('article', {class:'reading'},
      el('h2', {}, 'Guia de leitura'), text(guide.preparation),
      entry.id === 'A05' && el('figure', {}, el('ol', {class:'diagram'},
        ['Grade bioimpressa', 'Comparação de quatro grupos', 'Modelo animal: 30 e 60 dias', 'Cortes e marcadores de matriz'].map(step => el('li', {}, step))),
        el('figcaption', {}, 'Mapa conceitual do estudo de Apelgren et al. Os detalhes experimentais estão no artigo.')),
      entry.id === 'A05' && el('figure', {class:'results-chart'},
        el('figcaption', {}, el('strong', {}, 'Como mudou a densidade média de condrócitos?'),
          text('Células/mm² em cortes histológicos. Visualização própria com dados da Fig. 4 do artigo, sem substituir a figura original.')),
        [['Condrócitos · 30 dias', 63.5, '63,5 ± 86,2'], ['Condrócitos · 60 dias', 269.6, '269,6 ± 78,8'],
          ['Mistura · 30 dias', 33.2, '33,2 ± 39,1'], ['Mistura · 60 dias', 166.8, '166,8 ± 40,3']]
          .map(([label, value, result]) => el('div', {},
            el('span', {}, label, ' · ', result),
            el('meter', {min:0, max:300, value, 'aria-label':label})))),
      guide.glossary && el('details', {}, el('summary', {}, 'Glossário'),
        el('dl', {}, guide.glossary.map(([term, meaning]) => [el('dt', {}, term), el('dd', {}, meaning)]))),
      guide.sections.map(([heading, paragraph]) => el('section', {}, el('h3', {}, heading), text(paragraph))),
      guide.activity && el('section', {}, el('h3', {}, 'Atividade opcional'), text(guide.activity))),
    note(ctx, entry.id)];
}
function dossier(ctx, entry) {
  const content = dossiers[entry.id];
  return [ctx.title(entry.title, 'Dossiê interdisciplinar'), nav('Voltar aos dossiês', 'catalog/B'),
    el('article', {class:'reading'}, text(content.question, 'lead'),
      content.diagram && el('figure', {class:'dossier-map'},
        el('figcaption', {}, el('strong', {}, content.diagram.title), text(content.diagram.description)),
        el('ol', {class:'diagram'}, content.diagram.steps.map(([label, detail]) =>
          el('li', {}, el('strong', {}, label), text(detail))))),
      content.sections.map(([heading, paragraph]) => el('section', {}, el('h2', {}, heading), text(paragraph))),
      card(el('h2', {}, 'Explore por conta própria'), text(content.action)),
      content.connections?.length && el('section', {}, el('h2', {}, 'Conexões na Central'),
        el('ul', {}, content.connections.map(([label, route]) => el('li', {}, nav(label, route))))),
      el('section', {}, el('h2', {}, 'Fontes e aprofundamento'),
        el('ul', {}, content.sources.map(([label, url]) => el('li', {}, outbound(label, url)))))),
    note(ctx, entry.id)];
}
export function contentPage(ctx, route, id) {
  if (route === 'catalog') return listGroup(ctx, id);
  const entry = Object.hasOwn(catalogueById, id) ? catalogueById[id] : null;
  if (!entry) return [ctx.title('Conteúdo não encontrado'), nav('Voltar ao acervo', 'catalog')];
  if (entry.group === 'A') return publication(ctx, entry);
  if (entry.group === 'B') return dossier(ctx, entry);
  if (entry.group === 'C') return [ctx.title(entry.title, entry.id === 'C06' ? 'Obra para explorar' : 'Leitura física'), nav('Abrir registro do livro', 'library/' + encodeURIComponent(entry.title), 'primary')];
  if (entry.group === 'D') return audioDetail(ctx, entry);
  if (entry.group === 'E') return [ctx.title(entry.title, 'Inglês A1'), nav('Começar sessão 1', 'english/' + entry.id + '.1', 'primary')];
  if (entry.group === 'F' || entry.group === 'M') {
    const [title, guide, evidence, url] = projects[entry.id];
    return [ctx.title(entry.title, groups[entry.group]), nav('Voltar à trilha', 'catalog/' + entry.group),
      el('article', {class:'workbench'}, el('h2', {}, title), text(guide), url && outbound('Abrir recurso de apoio', url)),
      practiceEvidence(ctx, entry.id, evidence, entry.group === 'M' ? 'mission' : 'micro')];
  }
  return [ctx.title(entry.title, groups[entry.group]), nav('Voltar ao catálogo', 'catalog/' + entry.group),
    card(text(entry.details?.description ?? cinemaContexts[entry.id] ?? 'Verifique programação oficial, acessibilidade, deslocamento e custo antes de sair.'),
      text([entry.details?.location, entry.details?.year, entry.details?.duration, entry.details?.when, entry.details?.access].filter(Boolean).join(' · '), 'muted'),
      entry.details?.related?.map(([label, url]) => el('p', {}, outbound(label, url))),
      entry.source ? outbound(entry.group === 'H' ? 'Conferir opções legais no Brasil' : 'Consultar a instituição e a programação', entry.source) :
        text(entry.group === 'H' ? 'Disponibilidade legal em verificação. A Central registra a impressão quando você assistir.' : 'Programação específica em verificação.')),
    note(ctx, entry.id, 'Impressões (opcional)')];
}

export function extras(ctx) {
  const rows = ctx.state.records.extras ?? [];
  return [ctx.title('Atividades práticas', 'Trilhas e atividades próprias'),
    el('div', {class:'actions'}, nav('Trilhas práticas', 'catalog/F'), nav('Missões interdisciplinares', 'catalog/M')),
    card(form('Adicionar atividade', ({title, notes}) => ctx.save(state => {
      (state.records.extras ??= []).push({title, notes, amount:'', type:'Personalizada', date:ctx.today, id:Date.now().toString(36)});
    }, 'Atividade adicionada.'), field('Nome da atividade', 'title', '', {required:''}),
      field('Objetivo ou próximo passo', 'notes', '', {multiline:true}))),
    rows.map(entry => card(el('h2', {}, entry.title), text(entry.notes),
      practiceEvidence(ctx, 'extra/' + entry.id, 'O que você demonstrou?', 'micro')))];
}
