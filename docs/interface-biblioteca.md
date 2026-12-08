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
