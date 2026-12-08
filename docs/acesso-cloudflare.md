# Cloudflare Access na homologação

Consulta administrativa somente leitura em 08/12/2026. As duas aplicações têm a política **Titular da conta Cloudflare**, com uma regra **Allow** para o mesmo endereço exato do perfil conectado, sem regras adicionais de inclusão, exigência ou exclusão. Por privacidade, consulte o endereço no painel.

| Aplicação | Métodos permitidos | Sessão configurada | Cobertura observada |
|---|---|---|---|
| Central 2027 - Validação privada | Alfred Email OTP, tipo One-time PIN | 24 h na aplicação, 720 h na política | Host de Pages e subdomínios de preview |
| Central 2027 - Homologação | Alfred Email OTP e provedor Cloudflare | 12 h na aplicação, sem duração própria na política | Host dedicado de Workers. URLs de preview do Worker desabilitadas |

Em ambos os hosts, GET anônimo de `/`, `/editorial/index.json` e `/sw.js` retornou HTTP 302 sem leitura dos corpos. A consulta dos logs de autenticação por aplicação e e-mail exato retornou zero registros. A existência do provedor e da política está confirmada. A consulta não identifica se um PIN foi solicitado, gerado, entregue, retido ou rejeitado pelo servidor de e-mail. Não foram emitidos códigos, usados cookies de terceiros ou alteradas configurações.

## Diagnosticar a próxima tentativa

1. No painel **Zero Trust → Access controls → Applications**, abra a aplicação do host que falhou e copie o endereço exato da política **Titular da conta Cloudflare**. Em **Login methods**, confira a presença de **Alfred Email OTP**. Confirme o provedor em **Integrations → Identity providers**. No Worker, confirme também o provedor Cloudflare, se já aparecer na tela de acesso.
2. No Safari, abra o host em uma janela privada nova. Use o endereço exato do passo anterior e solicite um PIN uma vez. Registre a hora em UTC, o nome da aplicação e o Ray ID se apresentado. Preserve esta aba durante a solicitação e entrada do código.
3. Consulte caixa de entrada, spam, quarentena e regras de encaminhamento do endereço autorizado. Use o remetente identificado na documentação oficial para rastrear a mensagem no serviço de e-mail. Solicite outro código quando o primeiro expirar e use o mais recente. [One-time PIN](https://developers.cloudflare.com/cloudflare-one/identity/one-time-pin/)
4. No painel, abra **Insights → Logs → Access authentication** e filtre pelo nome da aplicação, endereço exato e hora. Uma negativa registrada pede revisão da identidade e das regras da política. Um código ausente com nenhum evento também exige verificar o lado do e-mail, pois a confirmação visual do formulário não comprova entrega. Se a caixa e o provedor de e-mail não encontrarem mensagem, registre o horário e o Ray ID para suporte da Cloudflare, sem anexar códigos, cookies ou backups.
5. Se o Worker oferecer o método Cloudflare já configurado, valide-o na sessão privada com o mesmo titular. Isso ajuda a separar autenticação da entrega de e-mail. Se o PIN chega mas o login entra em ciclo, compare Safari normal, janela privada e app instalado. Verifique qual host emitiu a sessão, se a navegação passou ao outro host e se os dados do site daquela origem estão bloqueados. Exporte os dados locais antes de limpar dados de site ou remover a PWA.
6. Qualquer mudança de política ou provedor precisa de autorização. Após uma alteração autorizada, repita os três GETs anônimos e teste uma autenticação do titular. Registre o resultado e a duração efetiva antes de publicar.

## Dados na origem e no dispositivo

O GitHub da Central é público. O empacotador histórico de homologação referencia os arquivos editoriais públicos por hash no jsDelivr. Mantenha backups, identidade privada, evidências pessoais, acervo confidencial e credenciais fora do GitHub, do CDN e dos arquivos estáticos. Qualquer biblioteca confidencial futura exige armazenamento de origem protegido em todos os hosts, sem redirecionamento para CDN público.

Access protege requisições à origem. O uso offline preserva dados locais e materiais já baixados no perfil que os recebeu. Homologue em dispositivo pessoal com bloqueio de tela e verifique separadamente o retorno da rede e a expiração da sessão. [Documentação de duração de sessões](https://developers.cloudflare.com/cloudflare-one/access-controls/access-settings/session-management/)

## Verificação adicional e opção Google

Em 08/12/2026 foram consultados novamente os logs a partir de 04/12 para o e-mail autorizado, sem eventos correspondentes. A caixa de e-mail conectada à ferramenta pertence a outro endereço. A entrega na caixa autorizada continua sem verificação. A Cloudflare documenta o remetente `noreply@notify.cloudflare.com`, validade de dez minutos e invalidação do código anterior quando outro é solicitado. [Documentação atual do PIN](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/)

**Alternativa já habilitada na homologação Worker.** O provedor Cloudflare está ativo, restrito a membros da conta, e a política de e-mail exato continua aplicável. Teste o botão Cloudflare quando ele aparecer. A prévia Pages e o Worker têm métodos de login diferentes. [Provedor Cloudflare](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/cloudflare/)

**Google pessoal.** A Cloudflare permite Google como provedor sem contratar Google Workspace. Nenhum provedor Google está cadastrado na conta desta Central. Para habilitá-lo, o titular precisa criar um cliente OAuth do tipo **Web application** em um projeto Google Auth Platform, configurar a tela de consentimento e adicionar a conta autorizada como usuária de teste se o aplicativo estiver em modo Testing. Use `https://lingering-paper-e4e2.cloudflareaccess.com` como origem autorizada e `https://lingering-paper-e4e2.cloudflareaccess.com/cdn-cgi/access/callback` como URI de redirecionamento. No painel do Zero Trust, vá a **Integrations → Identity providers → Add new identity provider → Google** e insira o Client ID e o segredo diretamente no painel. Em sessão privada, teste o login Google na aplicação de homologação com a política de e-mail exato, confirme uma negativa anônima e só então avalie retirar a dependência do PIN. Qualquer mudança na aplicação ou provedor depende de autorização do titular. [Configuração Google no Access](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/google/)
