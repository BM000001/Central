# Estabilidade da Central · candidata pessoal

**08/12/2026** · Base `3ac57c8` da branch `projeto-2027/central-temporada-1`, vinculada ao [PR #1](https://github.com/BM000001/Central/pull/1). A referência `main` estava em `3519f69`, versão 0.4. A consulta ao GitHub encontrou o PR #1 como rascunho, sem discussões ou revisões, e nenhuma issue. Não havia `AGENTS.md` no workspace ou nas árvores das duas versões. Os registros de homologação estão em [Integração editorial](integracao-editorial.md), [Testes da prévia](testes.md) e [Relatório crítico](../editorial/sources/relatorio-critico.md).

## Auditoria e decisões

| Achado na candidata | Correção ou situação |
|---|---|
| A fila de Explorar guardava a ordem localmente, sem alimentá-la em Hoje. | O primeiro material elegível vira sugestão no tempo restante após os blocos do dia. Deduplica acervo programado, ignora concluídos e entradas sem estimativa e mantém o item no dia após a primeira ação. |
| A substituição podia ocultar o complemento já iniciado. O adiamento de complemento ficava fora da retomada. | A substituição usa o complemento enquanto está planejado. A retomada pode recuperar prioridade ou complemento; usar um encaixe em Hoje bloqueia um segundo no mesmo dia. As 59 datas e os descansos foram preservados. |
| Escuta tinha um seletor volátil e a posição ficava acessível apenas pela ficha legada. | As categorias têm endereço próprio. A ficha e a Escuta usam o registro de posição legado. A reprodução externa continua na fonte. |
| Navegação dependia da volta à mesa. Reordenação e atualização de formulários desmontavam os controles. | Navegação direta nas telas internas, foco gerenciado por rota e fila, seções do plano abertas após gravação e estado ativo exposto aos leitores de tela. |
| A documentação descrevia aparência neutra, mas a URL sem tema forçava Estúdio. A mesa ainda tinha regras de grade para seis teclas. | Base neutra com hierarquia editorial e quatro teclas em duas colunas móveis. As propostas Estúdio, Papel e Pulso permanecem acessíveis, com escolha definitiva pendente. |
| Simulado descartava a digitação antes do envio e sobrescrevia a correção anterior ao reiniciar. Havia dois pares de enunciados repetidos. | Rascunho e posição persistidos, sessões concluídas preservadas no backup e enunciados contextualizados mantendo IDs e respostas. Progresso reúne atividades, estudos e revisões. |
| Dados ilegíveis podiam ser sobrescritos em gravação posterior. Duas abas abertas podiam substituir registros por cópias antigas. | Guarda de recuperação para o original ilegível, exportação do registro bruto, detecção de estado alterado desde a abertura e aviso explícito para falha de armazenamento. |
| Após interrupção de rede, Escuta e Simulado dependiam de JSON que talvez não tivesse sido visitado. Uma resposta HTTP negativa da origem podia receber fallback de shell. | Índice, recursos e banco do simulado no cache inicial. Shell armazenado é fallback para falha de transporte ou indisponibilidade do servidor. Uma resposta explícita 403 é respeitada. |
| Documentos antigos divergem do acervo mais novo. | A documentação antiga registra 81 itens e pendências A03/A09. A candidata integra 89 materiais de núcleo, 33 fichas, seis originais em PDF e 41 itens no banco autoral. A suíte confere UIDs, agenda, cobertura e hashes. |
| O OTP falha de forma recorrente, sem causa comprovada. | Diagnóstico de política e logs por API e verificação HTTP sem sessão. O roteiro separa seleção de identidade, entrega do e-mail e comportamento de sessão. [Cloudflare Access](acesso-cloudflare.md) |

A integração mantém o aplicativo estático, os dados locais e os módulos existentes. O [contrato da biblioteca](interface-biblioteca.md) usa a cadeia editorial já existente. O empacotador foi executado localmente e o módulo gerado passou na checagem de sintaxe. O pacote não foi implantado.

## Matriz de testes

| Fluxo | Cobertura |
|---|---|
| Agenda, transições e fila | 59 datas, descanso, todos os tópicos e as sessões previstas, substituição e reversão, início, pausa, adiamento, retomada, conclusão, ordem controlando a sugestão e exclusão de itens já feitos. |
| Navegação e interface | Três identidades em 320, 390 e 1280 px, perfil móvel iPhone 13, links de seção, foco visível por teclado, foco após carregamento, ausência de rolagem horizontal nas telas percorridas. |
| Estudos e avaliações | Diagnóstico com avanço, correção de crase, sessões de inglês e revisão, prática editorial após estudo, resposta e rascunho do simulado, correção após entrega e preservação da sessão anterior. |
| Acervo e mídia | UIDs únicos por domínio, 41 itens CPOR, integridade de 95 arquivos, abertura de A03 e A09, cabeçalho PDF de A03, dois simuladores, metadados do vídeo e áudio locais, posição compartilhada da Escuta. |
| Dados e continuidade | Migração legada com valores fictícios, rejeição de backup inválido, registro bíblico, estante, diário, bloqueio de sobregravação após leitura inválida, conflito entre abas e caminho de exportação após falha de gravação. |
| Exportação e recuperação | Download JSON em um contexto populado, importação com confirmação em contexto inicialmente vazio, recarga e comparação profunda do estado persistido e da reexportação. |
| Offline e sessão | Após ativação do service worker, recarga sem rede, aula visitada, índice de Escuta e posição local. Bloqueio explícito 403 permanece 403 mesmo com shell armazenado. |

Ambiente de execução Linux com Node 24, Chromium 156 e WebKit 26.5 em Playwright. No WebKit Linux, o modo offline do próprio contexto interrompe navegações antes do service worker. As suítes locais simulam queda de transporte na origem de loopback para exercer o fallback real do service worker. Chromium também passou com o modo offline do Playwright nas suítes existentes. A suíte de estabilidade usa contextos separados com dados fictícios nos dois motores. Essas verificações são simulações, incluindo o perfil iPhone 13.

```sh
python3 -m http.server 8151 --bind 127.0.0.1
```

Em outro terminal, com Playwright e os navegadores disponíveis:

```sh
node --test --experimental-test-isolation=none tests/*.test.mjs
export CENTRAL_URL=http://localhost:8151/
for engine in chromium webkit; do
  for suite in browser editorial-browser stability-browser; do
    CENTRAL_BROWSER="$engine" node "tests/$suite.cjs" || exit 1
  done
done
```

Se o Chromium já estiver instalado no sistema, use `CENTRAL_CHROMIUM` para indicar o executável. A rodada executou 18 testes de lógica/dados e as três suítes de navegador por motor. Uma segunda leitura do diff e o teste de navegador corrigiram a renderização da sugestão, a duplicação da navegação na mesa e as condições de teste de sessão. A revisão foi feita nesta execução, sem parecer de um segundo revisor.

## Homologação em iPhone físico

1. Em Safari com a origem de homologação autorizada e o PIN confirmado, anote versão do iOS, tema, horário e revisão visível da prévia. Confira os quatro módulos, Voltar e histórico por gesto, teclado virtual e toques perto das bordas. Use a prévia com dados fictícios.
2. Ative VoiceOver e percorra os títulos, a ordem da navegação, o estado atual, a posição de Escuta, o foco após reordenar e o anúncio após gravar. Verifique zoom, texto maior, modo retrato/paisagem e contraste com brilho reduzido.
3. Use Compartilhar → Adicionar à Tela de Início. Abra a PWA, comece um estudo, registre posição de Escuta e rascunho. Force o encerramento e reabra. Visite um material, ative modo avião e reabra pela tela inicial. Verifique a aula visitada e os dados. Retorne à rede e confirme resposta a sessão expirada.
4. Em Ajustes, exporte um backup fictício para Arquivos. Em uma origem de homologação limpa e autorizada, restaure e confira fila, diário, estado da atividade, revisão e posição antes de usar dados reais. Use a exportação para mover dados entre Safari e PWA instalada se os dois perfis não compartilharem armazenamento.
5. Registre o resultado por etapa. A abertura de PDFs e links externos, reprodução, retomada após o sistema encerrar a PWA, entrega do PIN e VoiceOver exigem observação no dispositivo.

## Riscos restantes

O login com PIN e o Safari físico seguem pendentes. Arquivos grandes, mídias externas e materiais editoriais ainda não visitados podem exigir rede. A eliminação de dados do site, a remoção da PWA ou a pressão de armazenamento do iOS podem exigir restauração. A proteção contra abas desatualizadas compara o estado no momento da gravação e não fornece transações entre processos. A curadoria externa continua sujeita a idioma, acesso, licenças e disponibilidade. O calendário termina em 31/01/2027, a data da seleção do CPOR permanece indefinida e o banco de questões continua autoral.
