// Acervo preservado da versão 0.4. Questões autorais.
export const books = [
  "Olhar os Lírios do Campo",
  "O Processo",
  "O Caçador de Pipas",
  "Quincas Borba",
  "O Meu Pé de Laranja Lima",
  "O Guia do Mochileiro das Galáxias",
  "O Alquimista",
  "Memórias Póstumas de Brás Cubas",
  "Frankenstein",
  "A Insustentável Leveza do Ser",
  "A Ilha do Tesouro",
  "Cem Anos de Solidão",
  "O Mundo de Sofia",
  "O Príncipe",
  "A Arte da Guerra",
  "O Livro dos Cinco Anéis",
  "O Conde de Monte Cristo",
  "Ereções, Ejaculações e Exibicionismos",
  "Varenka Olessova",
  "O Coronel Chabert",
  "A Casa das Sete Torres",
  "Senhor e Servo"
];
export const diagnostic = [
  {
    "id": "c01",
    "area": "Matemática",
    "topic": "Conjuntos",
    "ask": "A={1,2,3}, B={2,3,4}. Qual é A ∩ B?",
    "options": [
      "{2,3}",
      "{1,4}",
      "{1,2,3,4}"
    ],
    "why": "A interseção reúne apenas elementos presentes nos dois conjuntos."
  },
  {
    "id": "c02",
    "area": "Matemática",
    "topic": "Trigonometria",
    "ask": "Em um triângulo retângulo, o cateto oposto a θ mede 6 e a hipotenusa 10. Qual é sen θ?",
    "options": [
      "0,6",
      "0,8",
      "1,67"
    ],
    "why": "Seno é cateto oposto dividido pela hipotenusa: 6/10."
  },
  {
    "id": "c03",
    "area": "Matemática",
    "topic": "Função do 1º grau",
    "ask": "Um serviço cobra R$ 30 fixos mais R$ 8 por hora. Qual é a função do custo?",
    "options": [
      "C(x)=30+8x",
      "C(x)=8+30x",
      "C(x)=38x"
    ],
    "why": "O termo fixo é 30; o coeficiente de x é 8."
  },
  {
    "id": "c04",
    "area": "Matemática",
    "topic": "Função exponencial",
    "ask": "Uma população de 100 bactérias dobra a cada hora. Quantas há após 3 horas?",
    "options": [
      "800",
      "600",
      "300"
    ],
    "why": "100 × 2³ = 800."
  },
  {
    "id": "c05",
    "area": "Matemática",
    "topic": "Logaritmo",
    "ask": "Qual é log₂ 32?",
    "options": [
      "5",
      "16",
      "4"
    ],
    "why": "2 elevado a 5 é 32."
  },
  {
    "id": "c06",
    "area": "Matemática",
    "topic": "Progressão aritmética",
    "ask": "Qual é o 8º termo da PA 3, 7, 11, …?",
    "options": [
      "31",
      "35",
      "28"
    ],
    "why": "a₈=3+7×4=31."
  },
  {
    "id": "c07",
    "area": "Matemática",
    "topic": "Geometria espacial",
    "ask": "Qual é o volume de um paralelepípedo de dimensões 2, 3 e 5 cm?",
    "options": [
      "30 cm³",
      "10 cm³",
      "62 cm³"
    ],
    "why": "Volume = comprimento × largura × altura."
  },
  {
    "id": "c08",
    "area": "Matemática",
    "topic": "Probabilidade",
    "ask": "Uma urna tem 3 bolas azuis e 5 vermelhas. Qual é a chance de retirar uma azul?",
    "options": [
      "3/8",
      "3/5",
      "5/8"
    ],
    "why": "São 3 resultados favoráveis entre 8 equiprováveis."
  },
  {
    "id": "c09",
    "area": "Matemática",
    "topic": "Geometria plana",
    "ask": "Um triângulo tem base 12 cm e altura 7 cm. Qual é a área?",
    "options": [
      "42 cm²",
      "84 cm²",
      "38 cm²"
    ],
    "why": "Área = base × altura / 2."
  },
  {
    "id": "c10",
    "area": "Matemática",
    "topic": "Regra de três",
    "ask": "4 máquinas iguais produzem 120 peças em 3 horas. Quantas peças 6 máquinas produzem em 2 horas?",
    "options": [
      "120",
      "180",
      "80"
    ],
    "why": "Cada máquina produz 10 peças por hora; 6×2×10=120."
  },
  {
    "id": "c11",
    "area": "História",
    "topic": "Invasões holandesas",
    "ask": "Qual atividade econômica motivou a ocupação holandesa de Pernambuco no século XVII?",
    "options": [
      "Produção açucareira",
      "Extração de borracha",
      "Cultivo de café"
    ],
    "why": "O açúcar e seu comércio internacional estavam no centro da disputa."
  },
  {
    "id": "c12",
    "area": "História",
    "topic": "Economia mineradora",
    "ask": "O quinto na mineração colonial correspondia a quê?",
    "options": [
      "Tributo de 20% sobre o ouro extraído",
      "Pagamento de 5% sobre o açúcar",
      "Salário dos mineradores"
    ],
    "why": "O quinto era a quinta parte do ouro, devida à Coroa."
  },
  {
    "id": "c13",
    "area": "História",
    "topic": "Revoltas nativistas",
    "ask": "Qual conflito envolveu a disputa entre senhores de engenho de Olinda e comerciantes do Recife?",
    "options": [
      "Guerra dos Mascates",
      "Revolta da Chibata",
      "Guerra de Canudos"
    ],
    "why": "A Guerra dos Mascates ocorreu em Pernambuco, no início do século XVIII."
  },
  {
    "id": "c14",
    "area": "História",
    "topic": "Constituições de 1824 e 1891",
    "ask": "Qual característica distinguia a Constituição de 1824 da de 1891?",
    "options": [
      "Poder Moderador",
      "Federalismo republicano",
      "Separação formal entre Igreja e Estado"
    ],
    "why": "A Constituição imperial de 1824 instituiu o Poder Moderador; a de 1891 organizou a República federativa."
  },
  {
    "id": "c15",
    "area": "História",
    "topic": "Leis sobre escravidão",
    "ask": "Qual lei declarou livres os filhos de mulheres escravizadas nascidos a partir de sua vigência, com condições previstas na lei?",
    "options": [
      "Lei do Ventre Livre (1871)",
      "Lei Áurea (1888)",
      "Lei Eusébio de Queirós (1850)"
    ],
    "why": "A lei de 1871 estabeleceu essa liberdade formal, sujeita a restrições e obrigações."
  },
  {
    "id": "c16",
    "area": "História",
    "topic": "Período Regencial",
    "ask": "Por que houve regências entre 1831 e 1840?",
    "options": [
      "Pedro II ainda era menor de idade",
      "A República já havia sido proclamada",
      "O país estava sob domínio português"
    ],
    "why": "Após a abdicação de Pedro I, regentes governaram até a maioridade antecipada de Pedro II."
  },
  {
    "id": "c17",
    "area": "História",
    "topic": "Economia do século XIX",
    "ask": "Qual produto tornou-se central nas exportações brasileiras ao longo do século XIX?",
    "options": [
      "Café",
      "Soja",
      "Petróleo"
    ],
    "why": "A expansão cafeeira tornou o café um produto central das exportações imperiais."
  },
  {
    "id": "c18",
    "area": "História",
    "topic": "Conflitos da Primeira República",
    "ask": "Qual conflito de 1904 no Rio de Janeiro esteve associado à vacinação obrigatória e reformas urbanas?",
    "options": [
      "Revolta da Vacina",
      "Guerra do Contestado",
      "Revolução Federalista"
    ],
    "why": "A Revolta da Vacina ocorreu em contexto de reformas urbanas, coerção e vacinação obrigatória. Revise também os demais conflitos da ficha."
  },
  {
    "id": "c19",
    "area": "História",
    "topic": "Estado Novo",
    "ask": "Qual característica marcou o Estado Novo (1937–1945)?",
    "options": [
      "Centralização autoritária e censura",
      "Ampliação irrestrita do pluripartidarismo",
      "Retorno da monarquia"
    ],
    "why": "Vargas instaurou uma ditadura, fechou o Congresso e restringiu liberdades políticas."
  },
  {
    "id": "c20",
    "area": "Geografia",
    "topic": "Categorias geográficas",
    "ask": "Qual categoria enfatiza os vínculos afetivos e experiências vividas em um espaço?",
    "options": [
      "Lugar",
      "Escala",
      "Latitude"
    ],
    "why": "Lugar se relaciona à experiência e ao pertencimento."
  },
  {
    "id": "c21",
    "area": "Geografia",
    "topic": "Orientação geográfica",
    "ask": "Qual ponto cardeal fica oposto ao leste?",
    "options": [
      "Oeste",
      "Norte",
      "Sul"
    ],
    "why": "Leste e oeste são direções opostas."
  },
  {
    "id": "c22",
    "area": "Geografia",
    "topic": "Elementos do mapa",
    "ask": "Qual elemento explica o significado de símbolos e cores?",
    "options": [
      "Legenda",
      "Título",
      "Meridiano"
    ],
    "why": "A legenda decodifica a representação cartográfica."
  },
  {
    "id": "c23",
    "area": "Geografia",
    "topic": "Escala cartográfica",
    "ask": "Em um mapa 1:50.000, 2 cm representam quanto no terreno?",
    "options": [
      "1 km",
      "100 km",
      "100 m"
    ],
    "why": "2×50.000 cm=100.000 cm=1 km."
  },
  {
    "id": "c24",
    "area": "Geografia",
    "topic": "Leitura de mapas",
    "ask": "Curvas de nível muito próximas geralmente indicam o quê?",
    "options": [
      "Maior declividade",
      "Terreno necessariamente plano",
      "Maior latitude"
    ],
    "why": "A mesma diferença de altitude ocorre em menor distância horizontal."
  },
  {
    "id": "c25",
    "area": "Geografia",
    "topic": "Clima",
    "ask": "Qual fator ajuda a explicar temperaturas menores em regiões montanhosas?",
    "options": [
      "Altitude",
      "Longitude isoladamente",
      "Fuso horário"
    ],
    "why": "Em geral, a temperatura do ar diminui com o aumento da altitude na troposfera."
  },
  {
    "id": "c26",
    "area": "Geografia",
    "topic": "Bacias hidrográficas",
    "ask": "O que delimita uma bacia hidrográfica?",
    "options": [
      "Divisores de águas",
      "Fronteiras municipais",
      "Linhas de latitude"
    ],
    "why": "Divisores separam áreas de drenagem que escoam para sistemas distintos."
  },
  {
    "id": "c27",
    "area": "Geografia",
    "topic": "Energia",
    "ask": "Qual fonte é renovável?",
    "options": [
      "Energia eólica",
      "Carvão mineral",
      "Petróleo"
    ],
    "why": "O vento é um fluxo naturalmente renovado."
  },
  {
    "id": "c28",
    "area": "Geografia",
    "topic": "Conferências ambientais",
    "ask": "Qual conferência de 1992 no Rio de Janeiro produziu a Agenda 21?",
    "options": [
      "Rio-92",
      "Estocolmo 1972",
      "Rio+20"
    ],
    "why": "A Conferência das Nações Unidas sobre Meio Ambiente e Desenvolvimento de 1992 aprovou a Agenda 21."
  },
  {
    "id": "c29",
    "area": "Geografia",
    "topic": "População brasileira",
    "ask": "Densidade demográfica é calculada como quê?",
    "options": [
      "População dividida pela área",
      "Área dividida pela população",
      "Nascimentos menos mortes"
    ],
    "why": "Densidade mede habitantes por unidade de área."
  },
  {
    "id": "c30",
    "area": "Geografia",
    "topic": "Agropecuária",
    "ask": "O que caracteriza a agricultura intensiva?",
    "options": [
      "Maior uso de insumos e tecnologia por área",
      "Ausência obrigatória de máquinas",
      "Uso exclusivo de grandes extensões"
    ],
    "why": "Intensificação busca elevar a produção por unidade de área com trabalho, capital e tecnologia."
  },
  {
    "id": "c31",
    "area": "Geografia",
    "topic": "Modais de transporte",
    "ask": "Qual modal costuma ser adequado a grandes volumes de minério por longas distâncias terrestres?",
    "options": [
      "Ferroviário",
      "Aéreo",
      "Motocicleta"
    ],
    "why": "Ferrovias têm alta capacidade para cargas volumosas em corredores adequados."
  },
  {
    "id": "c32",
    "area": "Português",
    "topic": "Efeitos de sentido e figuras",
    "ask": "Na frase “A cidade acordou cedo”, atribui-se ação humana à cidade. Qual figura?",
    "options": [
      "Personificação",
      "Hipérbole",
      "Antítese"
    ],
    "why": "Personificação atribui características humanas a seres ou entidades não humanas. A ficha também inclui textos multimodais."
  },
  {
    "id": "c33",
    "area": "Português",
    "topic": "Classes de palavras",
    "ask": "Em “Ela respondeu rapidamente”, qual a classe de rapidamente?",
    "options": [
      "Advérbio",
      "Adjetivo",
      "Substantivo"
    ],
    "why": "Modifica o verbo, indicando modo."
  },
  {
    "id": "c34",
    "area": "Português",
    "topic": "Frase, oração e período",
    "ask": "Qual exemplo é frase nominal, sem verbo?",
    "options": [
      "Que surpresa!",
      "Cheguei cedo.",
      "Estudei e passei."
    ],
    "why": "Uma frase nominal comunica sentido sem verbo."
  },
  {
    "id": "c35",
    "area": "Português",
    "topic": "Termos da oração",
    "ask": "Em “Os alunos entregaram os trabalhos”, qual é o objeto direto?",
    "options": [
      "os trabalhos",
      "Os alunos",
      "entregaram"
    ],
    "why": "O objeto direto completa o verbo entregar sem preposição obrigatória nesse caso."
  },
  {
    "id": "c36",
    "area": "Português",
    "topic": "Coordenação e subordinação",
    "ask": "Em “Estudei porque queria aprender”, a oração iniciada por porque expressa quê?",
    "options": [
      "Causa",
      "Condição",
      "Concessão"
    ],
    "why": "A oração apresenta a causa ou motivação da ação anterior."
  },
  {
    "id": "c37",
    "area": "Português",
    "topic": "Crase",
    "ask": "Qual alternativa está correta?",
    "options": [
      "Fui à biblioteca.",
      "Fui à pé.",
      "Fui à estudar."
    ],
    "why": "O verbo ir exige a preposição a e biblioteca admite artigo a; não há crase antes de verbo ou em “a pé”."
  },
  {
    "id": "c38",
    "area": "Português",
    "topic": "Acordo ortográfico",
    "ask": "Qual grafia segue o acordo ortográfico vigente?",
    "options": [
      "ideia",
      "idéia",
      "idêia"
    ],
    "why": "Ditongos abertos ei e oi em palavras paroxítonas perderam o acento."
  }
];
