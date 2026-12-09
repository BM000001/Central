import {el, text, card, button, nav, outbound, form, field} from './dom.mjs';
import {localDate} from '../data/season.mjs';
import {topics} from '../data/cpor.mjs';
import {guided, speakingExample, units} from '../data/english.mjs';
import {diagnostic} from '../data/legacy.mjs';
import {submitAttempt} from './state.mjs';
import {matchesAnswer, renderExercise} from './learning-exercises.mjs';
import {note, practiceEvidence} from './personal.mjs';
import {catalogueById} from '../data/catalog.mjs';

function answerField(ctx, {id, prompt, answer, hint, strict = false}, index) {
  const exercise = renderExercise(ctx, {type:'short', prompt, answers:[answer], feedback:hint, strict}, id);
  exercise.prepend(text('Questão ' + (index + 1), 'muted'));
  return exercise;
}

function playEnglish(ctx, value) {
  if (!('speechSynthesis' in window)) {
    ctx.feedback('A voz do dispositivo não está disponível. Veja a transcrição ou use a escuta do British Council.');
    return;
  }
  const utterance = new SpeechSynthesisUtterance(value);
  utterance.lang = 'en-GB';
  utterance.rate = 0.82;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

function guidedActivity(ctx, activity) {
  const itemTitle = {order:'Organizar palavras', meaning:'Relacionar sentido e expressão',
    dialogue:'Interpretar o diálogo', audio:'Identificar o detalhe ouvido'}[activity.kind];
  const exercise = activity.kind === 'order'
    ? {type:'ordering', prompt:'Escolha as palavras na ordem da frase.', items:activity.words, feedback:activity.why}
    : {type:'choice', prompt:activity.cue, options:activity.choices, answerIndex:activity.answer, feedback:activity.why};
  return [
    el('h3', {}, itemTitle),
    activity.kind === 'audio' && button('Ouvir o diálogo do dispositivo', () => playEnglish(ctx, activity.lines.join(' '))),
    activity.kind === 'audio' && el('section', {class:'lesson-transcript'}, el('h4', {}, 'Transcrição'), text(activity.lines.join(' '))),
    activity.kind === 'dialogue' && el('blockquote', {lang:'en'}, activity.lines.map(line => text(line))),
    renderExercise(ctx, exercise)
  ];
}

export function english(ctx, lesson) {
  const [id, position] = (lesson ?? '').split('.');
  const unit = units.find(value => value.id === id);
  const index = Number(position || 1) - 1;
  const session = unit?.sessions[index];
  if (!session) return [
    ctx.title('Inglês', 'Oito unidades A1 · 24 sessões'),
    el('ol', {class:'lesson-map'}, units.map(entry => el('li', {}, el('h2', {}, catalogueById[entry.id].title),
      entry.sessions.map(([title], i) => nav((i + 1) + ' · ' + title, 'english/' + entry.id + '.' + (i + 1))))))
  ];
  const [title, theory, model, prompt, answer, application] = session;
  const conversation = 'Pratique inglês A1 por voz sobre "' + title + '". Use a situação: ' + application +
    ' Comece com um exemplo curto, faça uma pergunta por vez e dê feedback em português. Não presuma que ouviu áudio anterior.';
  const progressKey = 'study/' + lesson;
  const guide = guided[id];
  const speech = button('Ouvir exemplo do dispositivo', () => playEnglish(ctx, model));
  const read = card(el('h2', {}, '1 · Entender e pronunciar'), text(theory),
    el('blockquote', {lang:'en'}, model), speech, text(guide.pronunciation),
    el('section', {class:'lesson-vocabulary'}, el('h3', {}, 'Vocabulário em contexto'), el('dl', {},
      guide.words.map(([word, explanation]) => [el('dt', {lang:'en'}, word), el('dd', {}, explanation)]))));
  const practise = card(el('h2', {}, '2 · Praticar com apoio'), guidedActivity(ctx, guide.activities[index]));
  const listen = card(el('h2', {}, '3 · Escutar em contexto'), text(unit.listeningTask),
    outbound('Abrir atividade específica do British Council', unit.source));
  const speak = card(el('h2', {}, '4 · Falar e escrever'), text(application),
    text('Fale sua resposta primeiro. Depois escreva e confira se a construção da frase segue o exemplo.'),
    id === 'E01' && outbound('British Council · Conhecer outras pessoas', speakingExample),
    el('section', {class:'lesson-resource'}, el('h3', {}, 'Instrução opcional para conversar por voz'),
      el('textarea', {'aria-label':'Instrução para ChatGPT', readonly:'', value:conversation}),
      button('Copiar instrução', async () => {
        try {
          await navigator.clipboard.writeText(conversation);
          ctx.feedback('Instrução copiada.');
        } catch {
          ctx.feedback('Selecione o texto da instrução para copiar no dispositivo.');
        }
      }),
      outbound('Abrir ChatGPT em outra aba', 'https://chatgpt.com/')));
  const confirm = ctx.state.notebook[progressKey] || button('Registrar que estudei a explicação', () =>
    ctx.save(state => { state.notebook[progressKey] = localDate(); }, 'Prática independente liberada.'));
  return [ctx.title(title, catalogueById[id].title + ' · Sessão ' + (index + 1) + ' de 3'), nav('Todas as unidades', 'english'),
    read, practise, listen, speak,
    typeof confirm === 'string'
      ? answerField(ctx, {id:'EN/' + lesson + '/1', prompt, answer, hint:theory}, 0)
      : confirm,
    practiceEvidence(ctx, 'EN/' + lesson + '/evidence', 'Sua produção escrita e o que conseguiu dizer', 'session'),
    index === 2 && card(el('h2', {}, 'Aplicação de fim de unidade'), text(application),
      text('Sem ler o modelo, escreva a resposta e depois diga o mesmo em voz alta. Compartilhe qual informação recuperou da escuta e explique o diálogo com suas palavras.'),
      text('Use a autoavaliação: sentido da mensagem, gramática do tema, clareza ao falar e informações reconhecidas na escuta.')),
    index < 2 && nav('Próxima sessão', 'english/' + id + '.' + (index + 2))];
}

const diagLink = (subset, number) => 'cpor/' + subset + '/' + number;
const cporPracticeKey = topic => 'CPOR/' + topic.id;
const practiceItems = topic => [...topic.questions, ...(topic.extraQuestions ?? [])];
const strictAnswer = topic => ['P06', 'P07'].includes(topic.id);
const taughtKey = topic => cporPracticeKey(topic) + '/learned';
const availableTopics = ctx => topics.filter(topic => ctx.state.notebook[taughtKey(topic)]);
function choiceCard(ctx, question, key, index, total, next) {
  const order = question.options.map((_, i) => (i + index) % question.options.length);
  const exercise = renderExercise(ctx, {
    type:'choice', prompt:question.ask, options:order.map(n => question.options[n]),
    answerIndex:order.indexOf(0), feedback:question.why, heading:'h2'
  }, key);
  exercise.prepend(text('Questão ' + (index + 1) + ' de ' + total, 'muted'));
  exercise.append(next);
  return exercise;
}
function cporMatrix(ctx) {
  const areas = [...new Set(topics.map(topic => topic.area))];
  return areas.map(area => card(el('h2', {}, area), el('ol', {class:'topic-list'},
    topics.filter(topic => topic.area === area).map(topic => el('li', {},
      nav(topic.title, 'cpor/topic/' + topic.id),
      text('Ficha p. ' + topic.sourcePage + ' · teoria, exemplo e ' + practiceItems(topic).length + ' práticas · revisão por tentativa · item inédito no simulado', 'muted'))))));
}

export function cpor(ctx, mode, id) {
  const back = nav('Visão geral do CPOR', 'cpor');
  if (mode === 'topic') {
    const topic = topics.find(entry => entry.id === id);
    if (!topic) return [ctx.title('Tópico indisponível'), back];
    const learned = ctx.state.notebook[taughtKey(topic)];
    const practice = learned ? practiceItems(topic).map(([prompt, answer, explanation], i) =>
      answerField(ctx, {id:cporPracticeKey(topic) + '/' + i, prompt, answer,
        hint:explanation ?? (i ? topic.theory : topic.example), strict:strictAnswer(topic)}, i)) :
      button('Registrar estudo e abrir prática', () => ctx.save(state => {
        state.notebook[taughtKey(topic)] = localDate();
      }, 'Prática disponível.'));
    return [ctx.title(topic.title, topic.area + ' · Ficha oficial, p. ' + topic.sourcePage), back,
      card(el('h2', {}, 'Entenda o conteúdo'), text(topic.theory)),
      topic.sections?.map(([heading, paragraph]) => card(el('h2', {}, heading), text(paragraph))),
      topic.diagram && card(el('h2', {}, topic.diagram.title), text(topic.diagram.description),
        el('div', {class:'table-scroll', tabindex:'0', 'aria-label':topic.diagram.title}, el('table', {},
          el('thead', {}, el('tr', {}, topic.diagram.columns.map(column => el('th', {scope:'col'}, column)))),
          el('tbody', {}, topic.diagram.rows.map(row => el('tr', {}, row.map(cell => el('td', {}, cell)))))))),
      card(el('h2', {}, 'Exemplo resolvido'), text(topic.example)),
      topic.sources?.length && el('section', {class:'lesson-resource'}, el('h2', {}, 'Fontes de contextualização'),
        el('ul', {}, topic.sources.map(([label, url]) => el('li', {}, outbound(label, url))))),
      practice, topic.area === 'Produção textual' && nav('Praticar redação', 'cpor/essay')];
  }
  if (mode === 'diagnostic') {
    const index = Math.min(diagnostic.length - 1, Math.max(0, Math.trunc(Number(id)) || 0));
    const question = diagnostic[index];
    const next = index + 1 < diagnostic.length ? nav('Próxima questão →', diagLink(mode, index + 1), 'primary') : nav('Encerrar diagnóstico', 'cpor', 'primary');
    return [ctx.title('Diagnóstico CPOR', 'Questões autorais · sondagem antes do ensino'), back,
      choiceCard(ctx, question, 'DIAG/' + question.id, index, diagnostic.length, next)];
  }
  if (mode === 'review') {
    const today = localDate();
    const due = topics.flatMap(topic => practiceItems(topic).map(([prompt, answer, explanation], i) => ({
      id:cporPracticeKey(topic) + '/' + i, prompt, answer, hint:explanation ?? topic.theory,
      strict:strictAnswer(topic), title:topic.title
    }))).filter(question => ctx.state.attempts[question.id]?.due && ctx.state.attempts[question.id].due <= today);
    return [ctx.title('Revisar CPOR', 'Recuperação espaçada'), back, due.length
      ? due.slice(0, 6).map((question, i) => [el('h2', {}, question.title), answerField(ctx, question, i)])
      : text('Sem revisões vencidas. As tentativas da prática programam as próximas revisões.')];
  }
  if (mode === 'simulation') return simulation(ctx, id, back);
  if (mode === 'essay') return [ctx.title('Redação CPOR', id === 'write' ? 'Produção independente' :
    id === 'revision' ? 'Revisão do próprio texto' : 'Proposta autoral e revisão de texto'), back,
    card(el('h2', {}, 'Antes de escrever'), text('Formule uma tese diretamente ligada ao tema. Use um parágrafo por argumento. Em cada um, associe uma evidência ao argumento, explique a ligação e indique uma consequência.'),
      nav('Estudar macroestrutura e microestrutura', 'cpor/topic/R02'), ' · ', nav('Estudar coesão e coerência', 'cpor/topic/R03')),
    card(el('h2', {}, 'Tema: acesso a espaços culturais públicos'), text('Escreva uma proposta argumentativa sobre como ampliar esse acesso respeitando diferenças de horário e mobilidade. Na revisão, confira tema, tese, conexão de cada argumento, precisão dos conectores e norma formal.')),
    id === 'revision' && card(el('h2', {}, 'Revisão em duas passagens'),
      text('Primeiro sublinhe a tese, a evidência de cada argumento e a interpretação. Na segunda leitura, confira progressão entre parágrafos, concordância e pontuação. Preserve a versão anterior em um backup local se quiser comparar.')),
    note(ctx, 'cpor-essay', 'Rascunho de redação')];
  return [ctx.title('CPOR', 'Cobertura da ficha oficial por tópico'), el('div', {class:'actions'},
    nav('Diagnóstico', 'cpor/diagnostic/0', 'primary'), nav('Revisar erros', 'cpor/review'),
    nav('Simulado', 'cpor/simulation'), nav('Redação', 'cpor/essay')),
    text('Questões autorais. A ficha não define a data, o formato, os pesos ou a aprovação.'),
    cporMatrix(ctx)];
}

export function englishReview(ctx) {
  const questions = units.flatMap(unit => unit.sessions.map(([title, theory, , prompt, answer], i) => ({
    id:'EN/' + unit.id + '.' + (i + 1) + '/1', title, prompt, answer, hint:theory
  }))).filter(question => ctx.state.attempts[question.id]?.due && ctx.state.attempts[question.id].due <= localDate());
  return [ctx.title('Revisar inglês', 'Recuperação espaçada'), nav('Voltar às unidades', 'english'),
    questions.length ? questions.slice(0, 6).map((question, i) => [el('h2', {}, question.title), answerField(ctx, question, i)])
      : text('Sem revisões vencidas. Verificar uma resposta de prática programa uma retomada.')];
}

const simulationKey = 'CPOR/simulation';
function readSimulation(ctx) {
  try {
    const session = JSON.parse(ctx.state.notebook[simulationKey]);
    if (Array.isArray(session.ids) && session.ids.length && Array.isArray(session.answers) &&
        session.ids.every(id => topics.some(topic => topic.id === id)) &&
        session.answers.every(value => value === null || typeof value === 'string')) return session;
  } catch {}
  return null;
}

function simulation(ctx, id, back) {
  const current = readSimulation(ctx);
  const taught = availableTopics(ctx);
  const items = current?.ids.map(id => topics.find(topic => topic.id === id)) ?? [];
  const answered = current?.answers.filter(response => typeof response === 'string').length ?? 0;
  const open = !current?.done && items.length > 0;
  const heading = ctx.title('Simulado autoral', 'Sessão sobre tópicos estudados, sem pesos ou aprovação oficial');
  const index = Math.max(0, Math.trunc(Number(id)) || 0);
  if (id === 'results' && current?.done) {
    const count = items.filter((topic, i) => current.answers[i] != null &&
      matchesAnswer(current.answers[i], topic.simulation[1], strictAnswer(topic))).length;
    return [heading, back, card(el('h2', {}, 'Resultado da sessão'),
      text(count + ' acertos em ' + answered + ' respostas; ' + (items.length - answered) + ' em branco.'),
      text('Use os tópicos abaixo para decidir o que retomar.')),
      items.map((topic, i) => card(el('h3', {}, topic.title),
        text(topic.simulation[0]), text('Sua resposta: ' + (current.answers[i] || 'em branco')),
        text('Resposta de referência: ' + topic.simulation[1] + '. ' + topic.theory),
        nav('Rever teoria e exemplos', 'cpor/topic/' + topic.id))),
      nav('Voltar à área do simulado', 'cpor/simulation', 'primary')];
  }
  if (id === undefined || !open || !items[index]) {
    const nextUnanswered = items.findIndex((topic, i) => current.answers[i] == null);
    return [heading, back, card(el('h2', {}, 'Simular sem apoio'),
      text(taught.length ? taught.length + ' tópicos estudados. As respostas aparecem só após a entrega.' :
        'Estude pelo menos um tópico para iniciar o simulado.'),
      open && nav('Continuar simulado', 'cpor/simulation/' + Math.max(0, nextUnanswered), 'primary'),
      current?.done && nav('Ver último resultado', 'cpor/simulation/results'),
      !open && taught.length > 0 && button('Iniciar uma nova sessão', () => {
        ctx.save(state => { state.notebook[simulationKey] = JSON.stringify({ids:taught.map(topic => topic.id), answers:[], done:false}); }, '', false);
        ctx.go('cpor/simulation/0');
      }, 'primary'))];
  }
  const topic = items[index];
  const next = index + 1 < items.length;
  const finish = state => {
    current.done = true;
    state.notebook[simulationKey] = JSON.stringify(current);
    items.forEach((entry, i) => {
      const response = current.answers[i];
      if (typeof response === 'string') {
        submitAttempt(state, 'SIM/' + entry.id, matchesAnswer(response, entry.simulation[1], strictAnswer(entry)), ctx.today, 'objective');
      }
    });
  };
  return [heading, back, card(text('Questão ' + (index + 1) + ' de ' + items.length + ' · ' + topic.area, 'muted'),
    el('h2', {}, topic.simulation[0]),
    form(next ? 'Guardar resposta e avançar' : 'Entregar simulado', ({response}) => {
      current.answers[index] = response.trim() || null;
      ctx.save(state => {
        if (next) state.notebook[simulationKey] = JSON.stringify(current);
        else finish(state);
      }, '', false);
      ctx.go('cpor/simulation/' + (next ? index + 1 : 'results'));
    }, field('Sua resposta', 'response', current.answers[index] ?? '')),
    index > 0 && nav('Voltar uma questão', 'cpor/simulation/' + (index - 1)))];
}
