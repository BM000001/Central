# Interface da biblioteca editorial

A entrada atual é **uma coleção editada em arquivos**, processada no build por `scripts/prepare-editorial.py`. A próxima biblioteca pode fornecer um exportador para esse contrato. Ajustes continua reservado aos formatos de backup e histórico de leitura pessoal.

## Contrato v1

| Arquivo de entrada | Responsabilidade |
|---|---|
| `catalogo-consolidado.json` | Objeto com `modules`. Cada módulo possui `uid` estável com domínio e código, `id`, categoria, título, duração estimada e caminho do Markdown quando aplicável. |
| `recursos-integracao.json` | Objeto com `resources`. Cada recurso tem `id` estável, `moduleUids`, tipo, título e URL canônica ou caminho relativo no acervo. Inclua duração, créditos, licença e condições de acesso quando verificáveis. |
| `fontes-licencas.json` | Objeto com `sources`. Vincule fontes ao `moduleUid`, com atribuição, URL e licença. |
| `complementos/catalogo.json` e `curadoria/integracao-aprovada.json` | Entradas da coleção atual para fichas e aprovações editoriais. A inclusão no pacote público depende de revisão. |
| `verificacao-externa.tsv` | Status HTTP e URL em colunas tabuladas para os recursos verificados. Disponibilidade de reprodução e licença exigem comprovação própria. |
| Markdown e arquivos de mídia | Caminhos relativos dentro da coleção. Mantenha junções por UID estável, inclusive nos exercícios e referências cruzadas. |

A saída pública tem `index.json` para listagem, `items/<domínio>/<id>.json` para leitura, `resources.json` para mídias, `exam.json` para o CPOR e inventários de fontes, arquivos e auditoria. Use `editorial/items/dossies/B01.json` como exemplo concreto da saída. As chaves usadas no backup para questões e estudos dependem de UIDs e IDs estáveis. Mantenha esses IDs em revisões de texto. Para mudanças de identidade, planeje uma migração explícita antes de trocar o pacote.

Gere inicialmente em um diretório temporário com `python scripts/prepare-editorial.py CAMINHO_DO_ACERVO /tmp/central-acervo`. A geração atual impõe a contagem e as fontes específicas da temporada. Substituir a origem da coleção exige adaptar essa configuração, revisar licenças e conferir o diff da saída. Execute `node --test tests/*.test.mjs` após integrar a saída revisada e valide abertura e retomada em ambos os motores. HTML vindo da biblioteca passa pelo gerador e pela revisão editorial antes de entrar no pacote. A interface não oferece upload de HTML, JavaScript, PDFs privados ou pacotes arbitrários pelo navegador.

## Escuta e retomada

A Escuta reconhece o tipo de recurso `audiolivro`, além de `episódio`, `audio`, `video` e `filme`. Para uma nova edição autorizada de audiolivro, registre ID estável, fonte da edição, título, créditos, condições de acesso, licença e duração verificada. Use a URL canônica ou um arquivo local com licença para distribuição. A coleção revisada não contém audiolivros desse tipo, portanto essa área apresenta um estado vazio.

A retomada mantém a chave antiga `audio/Dxx` para episódios. Outros recursos usam o namespace `editorial/media/position/` com UID ou ID estável. Conclusões usam `editorial/media/completed/`, e marcadores de leitura usam `editorial/bookmark/`. Todos ficam no notebook local e, portanto, no backup existente. A posição automática do player local em um trecho específico depende de suporte a HTTP Range na origem ou no CDN.

## Biblioteca externa no motor v1

A aplicação combina o índice do acervo migrado, em `editorial/learning/index.json`, com o índice externo em `editorial/library/index.json`. O segundo índice tem formato `{"schemaVersion":1,"items":[...]}`. Cada entrada traz `uid`, `id`, `title`, `category`, `model` e, quando conhecida, `minutesEstimate`. Os UIDs são únicos entre os dois índices e seguem `dominio:CÓDIGO` com letras ASCII, dígitos e hífens. Mantenha também estáveis os IDs das questões e dos checklists.

Para uma entrada como `biblioteca:LEITURA-01`, coloque a ficha em `editorial/library/items/biblioteca/LEITURA-01.json`. Repita os campos do índice, acrescente `schemaVersion: 1` e informe a lista `blocks` na ordem pedagógica. O endereço `#/acervo/biblioteca:LEITURA-01` é resolvido automaticamente. O material aparece no Explorar e pode entrar na fila sem implementar uma página ou rota. Os modelos aceitos são `dossier`, `lesson`, `language`, `workshop`, `exercise`, `exam`, `video`, `audiobook`, `podcast`, `film`, `article` e `challenge`. No modelo `language`, use `sessions` para o total e `session` nos blocos específicos da etapa. Blocos sem sessão são comuns à unidade.

| Componente | Dados do bloco |
|---|---|
| `richText` | `html` e título opcional. O renderizador reconstrói somente elementos editoriais e atributos autorizados. |
| `image`, `diagram`, `map` | `src` relativo a `editorial/files/`, `alt` e legenda opcional em `caption`. |
| `video`, `audio`, `resource`, `simulation` | Objeto `resource` com `id`, `title`, `kind` quando aplicável, `assetUrl` local ou `canonicalUrl` HTTPS, créditos e condições de uso. |
| `references`, `quote`, `example` | Referências em `entries`, citação em `text` com `credit`, ou exemplo em `text` com `solution`. |
| `timeline`, `table` | `entries` de `when` e `text`, ou `columns` e `rows` de células textuais. |
| `materials`, `steps`, `checklist` | Lista `items` textual, título opcional e `id` estável para checklist. |
| `exercise`, `assessment` | Objeto `exercise` com `id`, `type`, `prompt` e os dados de correção correspondentes. |

| Tipo de exercício | Dados de correção |
|---|---|
| `choice` | `options` e `answerIndex`, começando em zero. |
| `boolean` | `answer` com valor booleano. |
| `short` | `answers` com variantes aceitas e `strict` quando acentuação ou distinções ortográficas forem relevantes. |
| `essay` | `rubric` e, quando disponível, `modelAnswer`. A comparação é feita pelo estudante após a tentativa. |
| `cloze` | `blanks` com `answers` e rótulos opcionais. |
| `matching` | `pairs` com `label` e `answer`. |
| `ordering` | `items` na ordem esperada. |
| `problem` | `answers` para correção objetiva ou `rubric` com `modelAnswer` opcional para autoavaliação. |

Valide com `node scripts/check-library.mjs CAMINHO_DO_PACOTE`, copiando apenas as fichas, o índice e as mídias licenciadas que passaram pela revisão editorial. Os exemplos em `tests/fixtures/learning/` demonstram a inclusão de uma aula de idioma, uma oficina e um vídeo sem modificar a aplicação. Eles são injetados pelas suítes de navegador, fora do pacote de homologação.

Um vídeo do YouTube só pode usar `resource.embed = {provider:"youtube",videoId:"…",policy:"allowed"}` após verificação editorial da permissão. Use `external-only` quando a incorporação for inconclusiva ou não permitida e mantenha a alternativa verificável. O player de privacidade aprimorada é carregado por ação do estudante. Não publique HTML ativo, backups pessoais nem mídia sem permissão. A homologação atual usa CDN para parte dos arquivos de um repositório público, de modo que um acervo confidencial exige uma origem protegida própria.
