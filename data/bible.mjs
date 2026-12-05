// Ordem e códigos USFM usados pela edição NVI do YouVersion.
const divisions = [
  ['Pentateuco', 'Gênesis:GEN:50|Êxodo:EXO:40|Levítico:LEV:27|Números:NUM:36|Deuteronômio:DEU:34'],
  ['Livros históricos', 'Josué:JOS:24|Juízes:JDG:21|Rute:RUT:4|1 Samuel:1SA:31|2 Samuel:2SA:24|1 Reis:1KI:22|2 Reis:2KI:25|1 Crônicas:1CH:29|2 Crônicas:2CH:36|Esdras:EZR:10|Neemias:NEH:13|Ester:EST:10'],
  ['Poesia e sabedoria', 'Jó:JOB:42|Salmos:PSA:150|Provérbios:PRO:31|Eclesiastes:ECC:12|Cânticos:SNG:8'],
  ['Profetas', 'Isaías:ISA:66|Jeremias:JER:52|Lamentações:LAM:5|Ezequiel:EZK:48|Daniel:DAN:12|Oseias:HOS:14|Joel:JOL:3|Amós:AMO:9|Obadias:OBA:1|Jonas:JON:4|Miqueias:MIC:7|Naum:NAM:3|Habacuque:HAB:3|Sofonias:ZEP:3|Ageu:HAG:2|Zacarias:ZEC:14|Malaquias:MAL:4'],
  ['Evangelhos e Atos', 'Mateus:MAT:28|Marcos:MRK:16|Lucas:LUK:24|João:JHN:21|Atos:ACT:28'],
  ['Cartas', 'Romanos:ROM:16|1 Coríntios:1CO:16|2 Coríntios:2CO:13|Gálatas:GAL:6|Efésios:EPH:6|Filipenses:PHP:4|Colossenses:COL:4|1 Tessalonicenses:1TH:5|2 Tessalonicenses:2TH:3|1 Timóteo:1TI:6|2 Timóteo:2TI:4|Tito:TIT:3|Filemom:PHM:1|Hebreus:HEB:13|Tiago:JAS:5|1 Pedro:1PE:5|2 Pedro:2PE:3|1 João:1JN:5|2 João:2JN:1|3 João:3JN:1|Judas:JUD:1'],
  ['Literatura apocalíptica', 'Apocalipse:REV:22']
];

export const bibleGroups = divisions.map(([label, entries]) => ({
  label,
  books: entries.split('|').map(entry => {
    const [name, code, chapters] = entry.split(':');
    return {name, code, chapters: Number(chapters)};
  })
}));

export const bibleBooks = bibleGroups.flatMap(group => group.books);

export function bibleReference(book, chapter, verse = '') {
  const selected = bibleBooks.find(item => item.name === book);
  const number = Number(chapter);
  const [start, end] = verse.split('-').map(Number);
  if (!selected || !/^[1-9]\d*$/.test(chapter) || number > selected.chapters ||
      (verse && (!/^[1-9]\d*(?:-[1-9]\d*)?$/.test(verse) || end < start))) return null;
  return `https://www.bible.com/pt/bible/129/${selected.code}.${chapter}${verse ? '.' + verse : ''}.NVI`;
}

export const bibleContexts = {
  Gênesis: {
    outline: 'Gênesis 1–11 reúne narrativas das origens. Gênesis 12–50 acompanha Abraão, seus descendentes e a família de José. Genealogias e promessas conectam os episódios.',
    geography: 'As narrativas ligam a Mesopotâmia, Canaã e o Egito. Identifique a direção das viagens e a razão de cada deslocamento.',
    reading: 'Compare o motivo da terra e da descendência no chamado de Abraão e no desfecho da narrativa de José. Indique as diferenças de cenário antes da comparação.'
  },
  Êxodo: {
    outline: 'O livro passa pela opressão no Egito, a saída, a jornada, a aliança no Sinai e o tabernáculo. Narrativa, leis e instruções para o culto ocupam etapas diferentes.',
    geography: 'Egito, deserto e Sinai organizam o deslocamento narrado. Localizações e rotas propostas para vários episódios permanecem debatidas.',
    reading: 'A palavra “aliança” ajuda a conectar Êxodo 19–24 às promessas narradas em Gênesis. Diferencie o papel literário do lugar e a possibilidade de localizá-lo no mapa moderno.'
  },
  Salmos: {
    outline: 'Coleção em cinco livros, com gêneros como lamento, louvor, ação de graças e sabedoria. Um mesmo poema pode mudar de pedido para confiança.',
    geography: 'Topônimos como Sião podem funcionar como referência física ou como imagem poética. O contexto de cada salmo orienta a leitura.',
    reading: 'Procure paralelismos em duas linhas sucessivas. Compare se a segunda linha repete, amplia ou contrasta com a primeira.'
  },
  Isaías: {
    outline: 'O livro combina poesia profética, oráculos sobre povos e passagens narrativas. Leia as mudanças de interlocutor, tom e horizonte.',
    geography: 'Jerusalém e Judá aparecem em relação à Assíria e à Babilônia. Compare os lugares nomeados com o público a que cada passagem se dirige.',
    reading: 'Uma cópia manuscrita de Isaías está entre os achados de Qumran. Compare a história material do manuscrito com o estudo literário e a interpretação religiosa do livro.'
  },
  Lucas: {
    outline: 'O prólogo explicita o propósito narrativo. O Evangelho organiza cenas na Galileia, um percurso a Jerusalém e episódios decisivos na cidade.',
    geography: 'Observe onde uma cena fica na progressão Galileia–Jerusalém e como a localização afeta a leitura do episódio.',
    reading: 'Compare o prólogo de Lucas com a abertura de Atos. Identifique as referências compartilhadas antes de sugerir uma continuidade temática.'
  },
  Atos: {
    outline: 'Atos combina discursos, relatos de viagem e conflitos entre pessoas e comunidades. O movimento a partir de Jerusalém estrutura a narrativa.',
    geography: 'Da Judeia e Samaria ao Mediterrâneo oriental e a Roma, os deslocamentos conectam cidades, autoridades e comunidades distintas.',
    reading: 'Diferencie o que o narrador descreve da interpretação enunciada num discurso. Trace dois destinos no mapa e explique a ligação entre eles.'
  }
};
