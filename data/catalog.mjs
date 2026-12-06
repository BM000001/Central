export const catalogueVersion = 1;

export const groups = {
  A: 'Publicações originais', B: 'Dossiês', C: 'Livros físicos', D: 'Escuta',
  E: 'Inglês', F: 'Trilhas práticas', G: 'Cultura', H: 'Cinema', M: 'Missões'
};

const selections = {
  A: [
    ['Amém! Múltiplos derivados, o mesmo conceito', 'https://revistas.seminariodosul.com.br/index.php/teologica/article/view/172', 'Artigo de teologia'],
    ['A formação do cânon do Novo Testamento', 'https://www.nucleodoconhecimento.com.br/ciencia-da-religiao/canon', 'Artigo'],
    ['A descoberta dos Manuscritos do Mar Morto'],
    ['Frankenstein: quando a Ficção Científica questiona a Ciência', 'https://doi.org/10.1590/1516-731320200051', 'Artigo científico'],
    ['Chondrocytes and stem cells in 3D-bioprinted structures create human cartilage in vivo', 'https://doi.org/10.1371/journal.pone.0189428', 'Artigo científico · Bioimpressão 3D'],
    ['Riquezas subterrâneas do Brasil imperial', 'https://revistapesquisa.fapesp.br/riquezas-subterraneas-do-brasil-imperial/', 'Reportagem histórica'],
    ['A ciência está mais inteligente ou mais artificial com a IA?', 'https://revistapesquisa.fapesp.br/a-ciencia-esta-mais-inteligente-ou-mais-artificial-com-a-ia/', 'Reportagem científica'],
    ['Robô elimina plantas invasoras e insetos-praga que prejudicam a lavoura', 'https://revistapesquisa.fapesp.br/robo-elimina-plantas-invasoras-e-insetos-praga-que-prejudicam-a-lavoura/', 'Reportagem científica'],
    ['A criptografia que promete esconder dados até da nuvem', 'https://revistapesquisa.fapesp.br/a-criptografia-que-promete-esconder-dados-ate-da-nuvem/', 'Reportagem científica'],
    ['Fatores associados à qualidade do sono de estudantes universitários', 'https://www.scielo.br/j/csc/a/qwsHGYZ7cxqV8J9QWQhgCrJ/?lang=pt', 'Artigo científico'],
    ['Desenvolvimento da autorregulação da aprendizagem em estudantes universitários: um estudo qualitativo', 'https://www.periodicos.uem.br/ojs/index.php/PsicolEstud/article/view/47501', 'Artigo científico'],
    ['Descobertas e eventos que marcaram a ciência em 2026', 'https://revistapesquisa.fapesp.br/descobertas-e-eventos-que-marcaram-a-ciencia-em-2026/', 'Retrospectiva jornalística']
  ],
  B: [
    'Como a Bíblia chegou até nós?', 'O que existia nas bibliotecas da Antiguidade?',
    'A origem dos alfabetos', 'Como surgiu a eletricidade?',
    'Seria possível reconstruir a civilização como em Dr. Stone?', 'Como os antigos calculavam o tempo?',
    'Como surgiram os computadores?', 'Como uma inteligência artificial aprende?',
    'Como funcionam a criptografia e os códigos secretos?', 'O que é justiça?',
    'Como funciona a democracia brasileira?', 'Como a música se transforma em matemática?',
    'A química escondida na cozinha', 'Como a memória humana funciona?',
    'Como a tecnologia recupera manuscritos antigos?', 'O que diferencia ciência de pseudociência?'
  ],
  C: ['Frankenstein', 'O Guia do Mochileiro das Galáxias', 'O Mundo de Sofia', 'O Príncipe', 'O Processo', 'Dr. Stone'],
  D: [
    ['História FM #108 — Independência do Brasil', 'https://podcasts.apple.com/br/podcast/108-independ%C3%AAncia-do-brasil-a-hist%C3%B3ria-da-separa%C3%A7%C3%A3o/id1465480973?i=1000578366398'],
    ['Ciência Suja — A farsa da pílula do câncer', 'https://www.cienciasuja.com.br/temporada-1/a-farsa-da-p%C3%ADlula-do-c%C3%A2ncer'],
    ['Fronteiras no Tempo — Guerra de Canudos', 'https://fronteirasnotempo.com/ep8-guerra-de-canudos/'],
    ['Naruhodo #83 — O que são sonhos?', 'https://www.b9.com.br/naruhodo/naruhodo-83-o-que-sao-sonhos/'],
    ['USP — A sociedade das Minas Gerais, parte 2', 'https://eaulas.usp.br/portal/skins/video.action?idPlaylist=7672'],
    ['BibleProject — Como ler a Bíblia: O que é a Bíblia?', 'https://bibleproject.com/pt-br/videos/o-que-e-a-biblia/']
  ],
  E: ['Minha identidade', 'Minha rotina', 'Universidade e trabalho', 'Tempo, lugares e direções', 'Compras e alimentação', 'Experiências passadas', 'Planos e objetivos', 'Tecnologia e interesses'],
  F: ['Culinária', 'Piano', 'Eletrônica', 'Robótica', 'Reparos e manutenção', 'Desenho', 'Programação', 'Cibersegurança', 'Oratória', 'Escrita', 'Nutrição', 'Corrida'],
  G: [
    ['Exposição sobre astronomia', 'https://www.ufmg.br/espacodoconhecimento/noticia/programacao-de-dezembro-2026/'],
    ['Museu de mineralogia', 'https://mmgerdau.org.br/visita-presencial/'], ['História de Belo Horizonte', 'https://prefeitura.pbh.gov.br/fundacao-municipal-de-cultura/museus/mhab'],
    ['Teatro', 'https://prefeitura.pbh.gov.br/noticias/17o-fit-bh-tera-ato-1-com-programacao-gratuita-de-11-16-de-dezembro'],
    ['Apresentação de música clássica', 'https://filarmonica.art.br/event/concertos-para-a-juventude-8-2026/'],
    ['Exposição de arte', 'https://prefeitura.pbh.gov.br/noticias/exposicao-e-espetaculos-gratuitos-marcam-formaturas-da-escola-livre-de-artes-arena-da'],
    ['Palestra científica', 'https://www.ufmg.br/espacodoconhecimento/noticia/programacao-de-dezembro-2026/'],
    ['Biblioteca pública', 'https://www.bibliotecapublica.mg.gov.br/conheca-os-servicos-da-biblioteca-publica-estadual-de-minas-gerais/'], ['Cinema clássico', 'https://www.cinehumbertomauromais.com/programacao'], ['Patrimônio histórico de Minas Gerais', 'https://visite.museus.gov.br/instituicoes/casa-da-cultura-nair-mendes-moreira-museu-historico-de-contagem-2/']
  ],
  H: [['O Homem que Viu o Infinito', 'https://www.justwatch.com/br/filme/the-man-who-knew-infinity'], ['O Jogo da Imitação', 'https://www.justwatch.com/br/filme/o-jogo-da-imitacao'], ['12 Homens e uma Sentença', 'https://www.justwatch.com/br/filme/12-homens-e-uma-sentenca'], ['O Céu de Outubro', 'https://www.justwatch.com/br/filme/october-sky'], ['Cosmos', 'https://www.justwatch.com/br/serie/cosmos-a-spacetime-odyssey'], ['Sociedade dos Poetas Mortos', 'https://www.justwatch.com/br/filme/sociedade-dos-poetas-mortos']],
  M: ['O moderno Frankenstein', 'O caminho das Escrituras', 'Minas antes de nós', 'Operação Dr. Stone', 'O código secreto']
};

const checkedOn = '2026-12-05';
const detailsById = {
  D03: {
    producer: 'Icles Rodrigues, com Jurandir Malerba e João Paulo Pimenta', kind: 'Podcast · Apple Podcasts',
    duration: '1 h 47 min', published: '5/9/2022', access: 'Escuta aberta',
    description: 'Ouça em blocos. Anote como as elites, os interesses regionais e as guerras entram no processo de Independência.'
  },
  D04: {
    producer: 'Equipe Ciência Suja', kind: 'Podcast · temporada 1, episódio 1',
    duration: '1 h', published: '19/8/2021', access: 'Escuta aberta',
    description: 'Observe a passagem de uma hipótese para uma promessa pública. Quais controles e etapas de teste faltavam?',
    related: [['Escutar no Apple Podcasts', 'https://podcasts.apple.com/br/podcast/a-farsa-da-p%C3%ADlula-do-c%C3%A2ncer/id1576382066?i=1000532467134']]
  },
  D05: {
    producer: 'Cesar Agenor e Marcelo Silva', kind: 'Podcast · episódio 8', duration: '1 h 24 min', published: '31/8/2015', access: 'Escuta aberta',
    description: 'Reconstitua os atores e os interesses em Canudos e compare interpretações apresentadas nas referências do episódio.',
    related: [['Episódio complementar · Canudos e suas memórias (31 min)', 'https://podcasts.apple.com/br/podcast/fronteiras-no-tempo-giro-hist%C3%B3rico-43-guerra-de/id1295938734?i=1000718067334'], ['Duração no catálogo Ubook', 'https://www.ubook.com/podcast/267309/podcast-fronteiras-no-tempo/?page=11']]
  },
  D06: {
    producer: 'Ken Fujioka e Altay de Souza', kind: 'Podcast · B9', duration: '38 min 42 s', published: '26/6/2017', access: 'Escuta aberta',
    description: 'Compare explicações sobre sonho e memória. Registre o que é descrição de um achado e o que ainda é hipótese.'
  },
  D07: {
    producer: 'João Paulo Garrido Pimenta · Universidade de São Paulo', kind: 'Videoaula · e-Aulas USP', duration: '27 min 26 s', access: 'Acesso público',
    description: 'Observe como a migração para as zonas mineradoras afetou o abastecimento e ampliou o mercado de escravizados. Relacione esses efeitos ao estudo do Brasil colonial.',
    related: [['A mesma aula, parte 1', 'https://eaulas.usp.br/portal/video.action/video?idItem=2662&idVideoVersion=14588']]
  },
  D08: {
    producer: 'BibleProject', kind: 'Vídeo 1 da série Como Ler a Bíblia · dublado em português', duration: '5 min 16 s', access: 'Acesso gratuito',
    description: 'Observe como o projeto apresenta origens, gêneros e unidade literária do acervo bíblico. Registre separadamente contexto e leitura teológica.',
    related: [['Ver a série completa', 'https://bibleproject.com/pt-br/videos/collections/como-ler-a-biblia/']]
  },
  G01: {
    description: 'Espaço do Conhecimento UFMG. Compare o céu visível em Belo Horizonte com a forma como o planetário representa o movimento aparente dos astros.',
    location: 'Praça da Liberdade, 700, Funcionários, Belo Horizonte',
    when: 'Programação até 18/12/2026. O museu fecha em 8/12 e de 19/12 a 4/1, com reabertura em 5/1.',
    access: 'Sessões do planetário com ingresso. Terraço Astronômico gratuito mediante retirada online no dia da atividade.',
    related: [['Sessões do Planetário', 'https://www.ufmg.br/espacodoconhecimento/planetario/programacao/'], ['Terraço Astronômico', 'https://www.ufmg.br/espacodoconhecimento/terraco-astronomico/']]
  },
  G02: {
    description: 'MM Gerdau — Museu das Minas e do Metal. Escolha um mineral e relacione aparência, composição e uso.',
    location: 'Praça da Liberdade, 680, Funcionários, Belo Horizonte', access: 'Entrada gratuita', when: 'Visitação regular. Confira os horários e os recessos antes de ir.'
  },
  G03: {
    description: 'Museu Histórico Abílio Barreto. Explore a exposição Travessias do Curral del Rei no casarão da antiga Fazenda do Leitão.',
    location: 'Avenida Prudente de Morais, 202, Cidade Jardim, Belo Horizonte', access: 'Entrada gratuita', when: 'Visitação regular, conforme o funcionamento do museu.',
    related: [['Programação especial de dezembro dos museus municipais', 'https://prefeitura.pbh.gov.br/noticias/projeto-museus-centro-encerra-2026-com-programacao-especial-dezembro-sera-mes-de']]
  },
  G04: {
    description: '17º FIT BH, Ato 1. Escolha um espetáculo e observe como espaço, gesto e voz moldam a experiência.',
    location: 'Diversos espaços de Belo Horizonte, incluindo Teatro Marília e Teatro Francisco Nunes', when: '11 a 16/12/2026', access: 'Programação gratuita. Confira a retirada de ingressos por sessão.'
  },
  G05: {
    description: 'Concertos para a Juventude 8. A Filarmônica de Minas Gerais apresenta Haydn, Dvořák e Elgar, com regência de José Soares.',
    location: 'Sala Minas Gerais, Belo Horizonte', when: '6/12/2026, às 11h. Cerca de 60 min.', access: 'Gratuito, com retirada antecipada de ingresso. O evento também anuncia transmissão.',
    related: [['Agenda de outras apresentações', 'https://filarmonica.art.br/agenda/']]
  },
  G06: {
    description: 'Ensaio de Identidade, na Mostra Arena 2026. Observe como os trabalhos dos formandos associam memória e experiência urbana.',
    location: 'Centro Cultural Salgado Filho, Belo Horizonte', when: 'Até 5/12/2026. Sábado, das 9h às 17h.', access: 'Entrada gratuita',
    related: [['Alternativa após a mostra: programação dos museus municipais', 'https://prefeitura.pbh.gov.br/noticias/projeto-museus-centro-encerra-2026-com-programacao-especial-dezembro-sera-mes-de']]
  },
  G07: {
    description: 'Encontro de Arte e Tecnologia Negra. A roda de conversa da UFMG apresenta pesquisa e produção artística de jovens expositores.',
    location: 'Espaço do Conhecimento UFMG, Praça da Liberdade, 700, Belo Horizonte', when: '5/12/2026, às 14h. Cerca de 2 h.',
    access: 'Gratuito, sujeito à lotação. Atividade em português e Libras.', related: [['Agenda de novos eventos científicos da UFMG', 'https://www.ufmg.br/comunicacao/eventos/']]
  },
  G08: {
    description: 'Biblioteca Pública Estadual de Minas Gerais. Procure um título relacionado a um dossiê e registre sua referência para reencontrá-lo.',
    location: 'Praça da Liberdade, 21, Funcionários, Belo Horizonte', access: 'Acesso gratuito. Consulte as regras do setor para empréstimo ou consulta.', when: 'Atendimento regular, conforme o horário de cada setor.',
    related: [['Horário de cada setor', 'https://www.bibliotecapublica.mg.gov.br/horario-de-funcionamento/']]
  },
  G09: {
    description: 'Cine Humberto Mauro. A grade combina clássicos, retrospectivas e sessões comentadas. Confirme o título antes de reservar.',
    location: 'Palácio das Artes, Belo Horizonte', access: 'Ingressos gratuitos, com lotes online e presenciais conforme a sessão.', when: 'Datas e horários na grade oficial.'
  },
  G10: {
    description: 'Casa da Cultura Nair Mendes Moreira — Museu Histórico de Contagem. Compare o uso anterior do imóvel com sua preservação como espaço público.',
    location: 'Praça Vereador Josias Belém, Contagem', access: 'Consulte as condições de visita no cadastro oficial.', when: 'Confirme funcionamento antes do deslocamento.'
  },
  H01: {
    year: '2016 (lançamento comercial)', duration: '108 min',
    description: 'A trajetória de Ramanujan aproxima intuição matemática, demonstração e acesso às instituições de pesquisa.',
    access: 'Diamond Films Amazon Channel e aluguel ou compra na Amazon Video, segundo o catálogo consultado.'
  },
  H02: {
    year: '2014', duration: '113 min', description: 'Dramatização sobre Alan Turing e criptanálise durante a Segunda Guerra. Observe o trabalho coletivo por trás do problema técnico.',
    access: 'Prime Video ou Diamond Films Amazon Channel. Aluguel e compra também listados na Apple TV Store e Amazon Video.'
  },
  H03: {
    year: '1957', duration: '95 min', description: 'Uma deliberação de júri permite observar argumentos, vieses e o papel da dúvida razoável.',
    access: 'Prime Video. Aluguel e compra também listados na Apple TV Store e Amazon Video.'
  },
  H04: {
    year: '1999', duration: '107 min', description: 'Projetos escolares de foguetes em contexto histórico. Observe como a curiosidade se torna trabalho técnico e como o grupo aprende com resultados.',
    access: 'Univer Video. Aluguel ou compra também listados na Amazon Video e Apple TV Store.'
  },
  H05: {
    year: '2014', description: 'Cosmos: Uma Odisseia do Espaço-Tempo. Use um episódio para discutir modelos de escala e as relações entre explicação científica e imagem.',
    access: 'Catálogo consultado sem oferta legal confirmada no Brasil. Ficha mantida para rever a disponibilidade.'
  },
  H06: {
    year: '1989', duration: '129 min', description: 'Um professor de literatura em escola tradicional abre uma conversa sobre instituições, leitura e formação da autonomia.',
    access: 'Disney+. A oferta exige assinatura.', related: [['Página da obra no Disney+', 'https://www.disneyplus.com/pt-br/browse/entity-58ab534f-7a68-40f8-b703-654d224dc80b']]
  }
};

export const statuses = ['Proposto', 'Aprovado preliminarmente', 'Em produção', 'Revisado', 'Pronto', 'Publicado'];
export const catalogue = Object.entries(selections).flatMap(([group, entries]) =>
  entries.map((entry, index) => {
    const [title, source, kind] = Array.isArray(entry) ? entry : [entry];
    const id = group + String(index + (group === 'D' ? 3 : 1)).padStart(2, '0');
    return {
      id, group, title, source, kind,
      details: detailsById[id] && {...detailsById[id], checkedOn},
      status: id === 'A09' ? statuses[0] : id === 'A05' ? statuses[2] : statuses[1]
    };
  })
);

export const catalogueById = Object.fromEntries(catalogue.map(item => [item.id, item]));
