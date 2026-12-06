# Plano de produto da Central

A Central organiza experiências pessoais em uma temporada curada. A mesa abre ações diretas. “Hoje” propõe uma prioridade e complementos adequados ao tempo informado. A agenda distingue datas, compromissos, descanso e acervo. PUC Minas, oportunidades acadêmicas, inglês até B1, CPOR, engenharia de software, IA, robótica, segurança digital, carreira, literatura, ciência, filosofia, cultura, Bíblia, escrita, oratória, artes práticas, saúde, finanças e vida pessoal orientam o planejamento anual. A primeira temporada prioriza CPOR, inglês A1, leitura, dossiês e retomada da rotina. Sábados ficam reservados ao descanso e domingos à família. A seleção do CPOR não recebe data presumida.

## Experiências por módulo

| Módulo | Fluxo e resultado verificável | Referência e aplicação |
|---|---|---|
| Mesa e agenda | Tecla abre função estável. Dia mostra prioridade, complemento e duração. Ações registram início, pausa, substituição, conclusão e retomada. | Stream Deck e controladores MIDI. Resposta tátil, posição previsível e feedback imediato. |
| Inglês | Unidade, diálogo modelado, prática guiada, tarefa de escuta, produção escrita ou oral, feedback e revisão. Diagnóstico e prática independente têm distinção explícita. | British Council para tarefas originais A1. Duolingo para percurso. Busuu para produção e feedback. |
| CPOR | Diagnóstico independente da trilha. Aprender por tópico, praticar, revisar erros, simular e produzir redação com rubrica. Cada tópico recebe mapeamento explícito à ficha quando disponível. | Khan Academy para evidência de domínio, Brilliant para demonstrações interativas e Anki para recuperação espaçada. |
| Publicações | Primeiro abrir a publicação original. Guia lateral traz vocabulário, método, figuras e limites. Anotações ficam vinculadas à publicação. | Ciência Hoje e Pesquisa FAPESP para edição científica. A licença determina incorporação. |
| Dossiês | Pergunta, investigação, fonte e conexões. Leitura contínua com referências e exploração opcional. | National Geographic para leitura de mapas e outros documentos visuais. |
| Bíblia | Confirmar posição, abrir passagem em fonte autorizada, ler contexto e anotar. A progressão depende do registro do usuário. | YouVersion para acesso à passagem. BibleProject para contexto literário e teológico. |
| Literatura | Escolher obra física, retomar posição e salvar sessão ou impressão. Contexto sem spoilers. | Posição por obra e sessões datadas. Nenhuma dependência de comprar livros ou ouvir obras já possuídas. |
| Áudio | Escolher episódio verificado pelo tempo disponível, abrir a plataforma e registrar retomada. | Apple Podcasts para organização por episódios e referências de duração e transcrição. |
| Trilhas práticas | Ler instruções e demonstração, executar uma atividade específica e registrar resultado. Cibersegurança aborda defesa, configuração segura e análise de riscos. | GitHub para entregas demonstráveis. Simuladores para eletrônica e robótica. |
| Cultura e filmes | Abrir ficha contextual sem spoilers, conferir informações oficiais ou disponibilidade legal e registrar impressão se desejar. | Programação institucional, com data de verificação. Sessões opcionais sem exigência de entrega. |
| Missões | Selecionar entregável, usar fontes de módulos diferentes e registrar resultado e evidência. | Marcos do GitHub e transferência de aprendizagem. |
| Faculdade e carreira | Registrar disciplinas, notas, pendências, oportunidades e seus prazos. Relacionar projetos a metas de currículo e estágio. | Editais e portais oficiais. Links para Alfred e Canvas quando pertinentes e informados pelo usuário. |
| Saúde e finanças | Registrar sessões ou movimentos, consultar histórico e distinguir realizado e projetado. | Histórico semanal do Strava. Dados e exportação ficam sob controle local. |
| Diário | Rascunho, entrada cronológica, edição, tags, busca e exportação. | Day One para continuidade e privacidade. Descanso e lazer ficam livres de pontos obrigatórios. |

Consulte [a pesquisa comparativa](referencias.md) para as fontes de metodologia e dos produtos. Consulte [a auditoria](auditoria.md) para a linha de base e [as propostas visuais](propostas-visuais.md) para a etapa de aprovação.

## Critérios de publicação

- As 59 datas aparecem uma vez em sequência. Todos os sábados e domingos ficam sem prioridade obrigatória. Um adiamento explícito pode ocupar uma janela útil posterior, limitado a um encaixe por dia.
- A interface registra o estado e o plano original separadamente. Recarregar preserva progresso, diário e escolhas. Backups antigos são migrados e dados incompatíveis são recusados.
- As quatro habilidades de inglês aparecem em cada unidade. Prática independente e avaliações só cobram conteúdo ensinado. Revisão preserva a primeira resposta. XP não concede domínio.
- O CPOR exige rastreabilidade por item da ficha, pelo menos dois exercícios distintos por tópico e explicações para distratores. A data da seleção vem da confirmação do usuário.
- O catálogo tem 81 propostas identificáveis. Fonte original, autoria, acesso e licença são conferidos antes de marcar uma publicação pronta. A05 e A09 aguardam aprovação individual. Os antigos audiolivros de Frankenstein e a antiga publicação sobre ensino por jogos ficam excluídos.
- Todos os controles principais têm nome acessível, foco visível e alvo de pelo menos 44 px. Testar em 320, 390 e 1280 px, por teclado e com movimento reduzido. Validar contraste AA e percurso em iPhone físico antes da homologação.
- O núcleo abre offline após cache inicial. Fontes externas ficam identificadas. Diário, finanças e credenciais nunca entram no repositório. A versão publicada só recebe alterações após aprovação.

## Arquitetura

PWA estática em módulos nativos, com conteúdo editorial separado do armazenamento e da renderização. O estado tem versão e pode ser exportado em JSON. A migração conserva o registro original da versão 0.4. Os dados são locais à origem e ao navegador. A prévia usa uma origem diferente da produção e pode testar importação mediante backup. Brain e Alfred permanecem independentes. A interface usa uma apresentação provisória neutra até aprovação.
