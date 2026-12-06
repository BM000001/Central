# Validação da prévia da temporada 1

## Executado

- **11 testes unitários de dados e persistência.** Conferem os 81 códigos, as 59 datas e fins de semana protegidos, a cobertura dos 41 tópicos, a programação das 24 sessões de inglês, as transições e a retomada, o intervalo de revisão, a deduplicação de XP, a migração da versão 0.4, backups inválidos e a importação do histórico de leitura sem páginas presumidas.
- **Navegação ponta a ponta no Chromium.** As 18 teclas abriram suas experiências nos três temas em 320, 390 e 1280 px. Inglês, A05, CPOR, diário e áudio foram abertos em cada tema. A suíte verificou foco no título após navegar e ausência de rolagem horizontal nas telas percorridas.
- **Fluxos completos no Chromium.** O diagnóstico avançou para outra questão sem exigir resposta na anterior. Enter levou o foco ao feedback. A prática de inglês abriu após a explicação. A prática de crase distinguiu “a” de “à”. O simulado guardou a resposta e mostrou correção só após a entrega. A agenda diferenciou datas consecutivas, preservou a pausa após recarga e mostrou os 59 dias.
- **Dados locais.** Verificados rascunho, busca do diário, backup inválido, exportação, importação sintética de histórico sem inventar páginas, retomada bíblica com intervalo confirmado e contagem dos 22 livros físicos. A migração da versão 0.4 foi exercitada com registros fictícios nas rotas de Bíblia, Literatura e Diário.
- **Offline.** Após instalação do service worker, a aplicação abriu um dossiê e preservou o diário em uma recarga sem rede. PDF original e fontes externas são carregados sob demanda.
- **Fontes.** Foram conferidos os links diretos do British Council, os seis episódios ou vídeos de escuta, os dados de acesso da curadoria e a licença dos cinco PDFs redistribuídos. A [curadoria](curadoria.md) registra ofertas variáveis. O [relatório de publicações](publicacoes.md) registra as verificações e pendências de A03 e A09.

## Aberto para homologação

- O Chromium emulado não substitui Safari no iPhone. O WebKit do Playwright foi baixado, mas não iniciou por falta de bibliotecas GTK e outras dependências do sistema. Testar no iPhone físico as três identidades, VoiceOver, toque, teclado virtual, adição à tela inicial, abertura offline e restauração de backup.
- Validar profundidade dos materiais com uma sessão completa de inglês, estudo e simulado do CPOR, e uma leitura de artigo e dossiê. A matriz registra a cobertura dos tópicos e o acervo permanece sujeito a revisão editorial.
- A data, o formato, os pesos e os critérios oficiais do CPOR permanecem sem confirmação. O simulado é autoral.
