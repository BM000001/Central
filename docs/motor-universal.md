# Candidata do motor universal de aprendizagem

Base `07922f2`, do PR #3. Hoje passou a ser a entrada padrão e preserva os links diretos e os dias de descanso. O plano usa a data civil do dispositivo. Quando um estudo foi iniciado pelo plano, a volta e a conclusão conservam a data de origem, inclusive após recarga ou virada da meia-noite. Parâmetros de tempo e compromisso ficam em Planejamento.

Os arquivos editoriais de origem permanecem preservados. O gerador reproduz fichas v1 das 122 entradas e documenta a posição dos recursos. Os 296 trechos retráteis do acervo foram classificados em 286 gabaritos equivalentes, nove exercícios com IDs impressos e uma resolução explicativa exibida diretamente. As fichas contêm 584 exercícios, incluindo os nove recuperados. Também foram auditados seis guias e o banco de 41 questões do simulado autoral. [Matriz da migração](../editorial/learning/audit.md)

## Arquitetura e dados

- `learning-schema.mjs` valida a versão, os modelos, o índice e os blocos. `learning-models.mjs` controla a composição das páginas. `learning-components.mjs` registra os componentes, higieniza a marcação rica e monta os players autorizados.
- `learning-exercises.mjs` faz a coleta de respostas e libera correção após tentativa. Questões abertas apresentam referência, rubrica e autoavaliação. A pontuação de respostas objetivas fica separada da autoavaliação e das tentativas históricas sem classificação.
- O estado local mantém as chaves e os históricos já existentes. O acervo externo entra como dados em `editorial/library/`. [Contrato da Biblioteca](interface-biblioteca.md)
- O cache guarda as fichas visitadas. Em cada material com mídias locais, a ação de uso offline baixa os arquivos relacionados para a versão em uso. A reprodução parcial de áudio e vídeo guardados aceita HTTP Range sem rede. Mídias ainda não guardadas precisam de rede e o navegador pode remover caches sob pressão de armazenamento.

## Validação e limites

As suítes de Chromium e WebKit são em Linux. A matriz visita cada um dos 122 materiais online e novamente offline após cache, e registra modelo, títulos, exercícios, imagens e mídias encontradas. Exercícios são validados estruturalmente em todo o acervo. Tentativas, feedback, reenvio e persistência foram exercitados nos oito formatos com materiais fictícios da Biblioteca. Os fluxos também cobrem a mudança de data em São Paulo, a conclusão no plano de origem, a restauração em perfil limpo e HTTP 206 para MP4 e WAV guardados. O perfil iPhone é simulado.

Os sete candidatos do YouTube mantêm alternativas externas porque a consulta ao endpoint oficial de incorporação foi impedida pela rede do ambiente. O teste de iframe usa uma resposta simulada e verifica carregamento sob ação do usuário. Disponibilidade de serviços de terceiros e licenças continuam condicionadas às fontes. Algumas oficinas e mídias complementares preservam lacunas editoriais de origem, tais como material ausente ou dados de agenda. A matriz não representa revisão pedagógica manual de cada questão nem reprodução integral de toda a mídia.

```sh
python3 scripts/migrate-learning.py --check
node scripts/check-library.mjs
node --test --experimental-test-isolation=none tests/*.test.mjs
```
