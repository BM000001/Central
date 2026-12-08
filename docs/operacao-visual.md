# Operação Central · protótipos navegáveis

O protótipo parte do PR #2 e está em avaliação. Referência recebida em 08/12/2026. A imagem mostra a tela Hoje, com data de 8 de dezembro e Teoria dos conjuntos como prioridade. Os outros módulos estendem a linguagem visual da referência.

| Referência aprovada | Implementação |
|---|---|
| Palavra Central com traço terracota, data por extenso e pergunta em serifa | Cabeçalho compacto, data gerada pelo plano, pergunta em títulos de Hoje e busca acessível no topo. |
| Composição creme, gravura botânica e círculos sobre papel de aspecto tátil | Gravura e ilustração de Venn novas, em arquivos separados. O diagrama indica A, B e a região A ∩ B. A imagem de referência não é um fundo da aplicação. |
| Cartão da prioridade com área, duração, explicação e ação terracota | Cartão montado a partir do plano local. Início e continuidade abrem a atividade real. Mais opções recolhe a substituição, pausa, adiamento e tópicos adicionais. |
| Complemento de inglês com pequena colagem londrina | Ilustração própria da torre do relógio e bandeira. A aula e o estado são os do plano. |
| Navegação inferior com quatro destinos | Hoje, Explorar, Escuta e Progresso com ícones desenhados em CSS, indicação de seção ativa e espaço reservado na área segura do iPhone. |
| Somente Hoje e aparência clara na imagem | Escuro e páginas restantes seguem os mesmos componentes, com ajustes de contraste. Os controles externos de edição da imagem não fazem parte do produto. |

## Fluxos e integridade

- **Explorar** tem capas de áreas usando fotografias e diagramas do acervo, descrições, filtro de área, busca e ordenação por título ou duração. A fila pessoal continua reordenável e alimenta o planejamento. A ordenação da lista de pesquisa serve à descoberta.
- **Escuta** apresenta podcasts, audiolivros, filmes, áudios e vídeos. Retomada e conclusão são reversíveis e compartilhadas com a ficha. Os áudios locais aceitam retorno a uma posição quando a origem suporta HTTP Range. Audiolivros têm estado vazio, pois não há títulos aprovados.
- **Progresso** tem atividade, estudo, questões em revisão, primeiras tentativas corretas por área, tentativas por data e histórico. Os números vêm dos registros locais. A métrica inclui autoavaliações existentes quando elas foram registradas como corretas.
- **Aprendizagem** tem índice de seções, marcador local, retomada com foco, etapas de aula, explicação, feedback, recursos, vídeo e simulado. O acervo original, IDs, perguntas e respostas permanecem preservados. O inventário registra 122 itens indexados, 89 fichas com HTML, 575 questões e 103 recursos. A disponibilidade integral dos links externos e a qualidade pedagógica de cada questão seguem abertas.
- **Ajustes** reúne aparência persistente, planejamento, backup, recuperação e registros pessoais. Aparência está no backup. Os links `?tema=claro` e `?tema=escuro` permitem comparar a mesma página sem alterar preferências.

O núcleo e as peças ilustradas de navegação são armazenados pelo novo service worker. Materiais e mídias pesadas permanecem sob demanda. A prévia isolada usa origem separada, acesso do proprietário e uma raiz de arquivos estáticos sem Git, docs privados ou backups.

## Validação e pendências

A matriz automatizada cobre as seis páginas, os dois temas, larguras móveis e desktop, visibilidade da navegação, alvo de toque, contraste em amostras, busca, ordenação, fila, retomada, backup e offline. O perfil iPhone 13 foi simulado em Chromium e WebKit Linux. Gestos, leitor de tela iOS, armazenamento de longo prazo e instalação precisam de homologação física. Os logs e as capturas da rodada acompanham a entrega.

A aprovação visual da candidata e a autenticação Google na homologação continuam pendentes. PIN e configuração do provedor foram diagnosticados sem mudança em Access. [Diagnóstico e roteiro](acesso-cloudflare.md)

## Roteiro no iPhone

1. Abra a prévia na conta proprietária e compare Hoje em claro e escuro. Percorra as quatro abas com toque e VoiceOver. Confira se a navegação respeita a área segura em retrato, paisagem e com texto ampliado.
2. Inicie o estudo de conjuntos, pause e retome. Reordene dois itens na fila e observe Hoje com tempo livre. Salve uma posição na Escuta e um marcador no dossiê. Registre uma resposta e confira Progresso.
3. Exporte um backup de dados fictícios, restaure em um perfil limpo e confira os mesmos registros. Adicione a prévia à Tela de Início se disponível nessa origem. Abra uma aula visitada em modo avião e confira a retomada após o iOS encerrar o aplicativo.
4. Em uma sessão separada, teste o botão Cloudflare já disponível no Worker de homologação. Registre o horário e o Ray ID se o PIN ainda falhar. [Procedimento de Access](acesso-cloudflare.md)
