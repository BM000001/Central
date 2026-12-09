# Central — Projeto 2027

Prévia modular da primeira temporada, de 04/12/2026 a 31/01/2027. O aplicativo é estático, local-first e funciona com módulos ES nativos. A origem publicada continua independente desta branch.

## Executar

```sh
python -m http.server 3000
```

Abra `http://localhost:3000/`. Os protótipos são acessíveis por `?tema=claro` e `?tema=escuro`. A URL sem parâmetro respeita a preferência em Ajustes e, na ausência dela, o tema do sistema.

A primeira visita precisa de rede. Depois de o service worker instalar a aplicação, o núcleo e os conteúdos editoriais locais ficam disponíveis offline. O índice, a lista de Escuta e o banco do simulado são preparados no primeiro cache. Textos editoriais são armazenados após a primeira leitura online. Mídias grandes e os seis PDFs originais são carregados sob demanda. Os PDFs incluídos são versões editoriais em acesso aberto, com atribuição nos guias e nos próprios arquivos.

## Dados

A chave anterior `p27deck03` é migrada na mesma origem. Ajustes permite restaurar backup schema 3 ou atual e importar histórico de leitura em formato local. Use uma exportação para mover dados entre origens, por exemplo, da versão publicada para uma prévia. O conteúdo dos dados antigos fica preservado no backup, e diário, livro e posição bíblica utilizáveis são migrados para os módulos correspondentes. Diário, orçamento, currículo e histórico permanecem locais. Sem sincronização ou integração automática com Alfred e Brain.

## Documentação

- [Auditoria da versão 0.4](docs/auditoria.md)
- [Pesquisa comparativa](docs/referencias.md)
- [Plano de produto e fluxos](docs/plano-diretor.md)
- [Três propostas visuais](docs/propostas-visuais.md)
- [Temporada de 59 dias](docs/temporada.md)
- [Matriz do CPOR](docs/matriz-cpor.md)
- [Fontes e licenças das publicações](docs/publicacoes.md)
- [Curadoria de escuta, cultura e cinema](docs/curadoria.md)
- [Relatório histórico de validação](docs/testes.md)
- [Auditoria, matriz e roteiro físico da candidata estável](docs/estabilidade.md)
- [Diagnóstico do Cloudflare Access](docs/acesso-cloudflare.md)
- [Interface editorial para a biblioteca](docs/interface-biblioteca.md)
- [Protótipos, comparação e roteiro de homologação visual](docs/operacao-visual.md)
- [Motor universal, migração e validação](docs/motor-universal.md)

## Testes

```sh
node --test tests/*.test.mjs
```

Para navegação, use Playwright disponível no ambiente e mantenha a aplicação rodando. `CENTRAL_URL` aponta para uma origem alternativa e `CENTRAL_CHROMIUM` aceita um executável local opcional.

```sh
node tests/browser.cjs
```
