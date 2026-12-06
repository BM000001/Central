# Integração editorial · candidata de homologação

## Escopo

O núcleo tem 89 materiais com identificadores por domínio. A03 reúne o PDF integral de Popović e colaboradores, publicado na PLOS ONE, e o guia independente. A09 abre a reportagem de Bruno Vaiano na Pesquisa FAPESP e oferece o artigo de Craig Gentry como aprofundamento opcional em uma cópia de leitura hospedada pela Carnegie Mellon. À coleção-base somam-se 33 fichas complementares e um guia bíblico, fora da contagem do núcleo.

O catálogo, as questões, o texto de cada aula, as referências, o inventário dos arquivos e as mídias ficam em `editorial/`. As fontes em Markdown e os arquivos de mídia foram preservados. O HTML de leitura é derivado dos textos com links para os arquivos autorizados. `catalog.json` é o catálogo consolidado, `resources.json` é o manifesto de execução, `sources.json` registra fontes e licenças, `assets.json` contém hashes e `audit.json` reúne pendências de acesso. O relatório crítico anterior permanece em `editorial/sources/relatorio-critico.md` como registro histórico, com suas datas e pareceres de pré-integração.

A Mesa de Comandos reúne Hoje, Explorar, Escuta ativa e Progresso. A agenda anual pessoal fica fora desta entrega. A temporada de 59 dias segue a agenda de uso já existente na Central, com links diretos para os tópicos editoriais, 24 sessões de inglês e blocos opcionais. O calendário de referência editorial também acompanha o pacote. A data, o formato e a nota de aprovação do CPOR continuam indefinidos.

## Experiências

- **Hoje:** prioridade e atividades específicas da data, com descanso protegido, estados locais, retomada limitada e possibilidade de substituir ou adiar.
- **Explorar:** categorias, busca por título ou código, abertura direta e fila local reordenável. O código com namespace distingue CPOR de cinema, cultura e missões.
- **CPOR:** a ficha orienta os 41 tópicos. O diagnóstico é independente. Estudo, treino, revisão e simulado autoral têm rotas distintas. As questões abertas usam resposta de referência e autocorreção. O simulado libera itens dos tópicos com estudo registrado.
- **Inglês:** três sessões por unidade, modelos e práticas preservados, acesso à escuta no editor e recuperação programada das atividades registradas.
- **Artigos e dossiês:** leitura contínua, originais autorizados, ligações às fontes, documentos, figuras e conteúdo contextual. A reportagem fica no editor.
- **Oficinas e mídias:** diagramas, demonstrações, players locais quando licenciados e simuladores autorais. Recursos externos abrem no editor quando a licença ou a disponibilidade limita a incorporação.
- **Leitura bíblica e literatura:** guia de contexto, continuidade bíblica mediante posição registrada e leitura física sem presumir avanço. As rotas e dados pessoais anteriores continuam acessíveis pelos recursos de continuidade e backup.

## Recursos externos

O inventário registra a consulta HTTP. Uma página com resposta HTTP 200 pode ainda exigir conta, restringir reprodução por região ou alterar sua programação. Os cinco áudios do British Council de E04 a E08 foram identificados por arquivo e minutagem. A atividade abre a página com transcrição. A duração fica em branco quando não foi confirmada.

| Recurso com restrição | Alternativa |
|---|---|
| Vídeo OBMEP de conjuntos | Módulo específico do Portal da Matemática, com as operações também demonstradas na aula M01. |
| Vídeos OBMEP de volume | Módulo institucional de geometria espacial, diagramas e exemplos de M07. |
| Ferrovias Paulistas | Página do Arquivo Público de SP quando alcançável e leitura documental de H07. |
| Como se faz um mapa? | Ficha curricular e mapas locais da aula G05. |
| Depoimento sobre o Manchester Baby | Arquivo da Universidade de Manchester e demonstração da execução em B07. |
| Vídeo de postura ao piano | Guia Roland e instruções e demonstrações locais de F02. |
| Fronteiras no Tempo, episódio 8 de Canudos | Episódio temático complementar de 31 minutos. O estudo H08 também cobre Canudos. |
| Agenda da Filarmônica bloqueada na consulta | Ficha histórica de G05 com data e local do evento. A disponibilidade das apresentações futuras depende de agenda confirmada. |
| Cosmos (2014) | Guia de exploração do filme sem oferta legal confirmada na consulta brasileira. B16 oferece estudo de evidências e explicações científicas. |

URLs inconclusivas permanecem identificadas no arquivo de auditoria e, quando pertinentes, na própria aula. A Central só fornece cópia integral quando a licença ou permissão já foi registrada.

## Execução

A geração é feita com `python scripts/prepare-editorial.py CAMINHO_DO_ACERVO editorial`, com lxml e o pacote Node marked. O acervo distribuído já inclui o resultado para execução sem essas dependências. Sirva a raiz por HTTP com um servidor estático. A homologação usa o Worker dedicado e arquivos estáticos fixados no hash completo da revisão. O empacotador da homologação usa `node scripts/package-homologation.cjs CAMINHO_DO_WORKER` após o commit. Ele inclui o shell, o índice e os simuladores locais. Os demais arquivos públicos são referenciados pela revisão imutável.

A PWA guarda o shell, o índice e os textos visitados com sucesso. A primeira visita a uma aula, vídeos e áudios sob demanda, PDFs grandes e páginas externas precisam de conexão. Registros, respostas, fila e posição bíblica ficam no armazenamento do navegador e são exportáveis pelo fluxo existente.
