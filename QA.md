# Revisão 1.8.1 — financeiro e canceladas

TypeScript strict, 95 testes e exportação do bundle Android aprovados. Quatro novos testes cobrem os dois estados de cancelamento, valores financeiros separados, totais mistos e listas. Nenhuma reserva antiga foi apagada automaticamente. Não houve teste físico no Xiaomi nem geração de APK.

## Histórico

# Revisão 1.8.0 — parceiros, cardápios e reservas

Exportação final do bundle Android aprovada pelo Metro. TypeScript strict aprovado; 91 testes aprovados (14 novos). Os testes cobrem cadastro/alteração offline de parceiros e pratos, exclusão sem reaparecimento dos exemplos, validação de alimentos, ajuste do almoço por reserva, recálculo de desconto/repasse, troca de alimentação, preservação de dados contratados, edição sem duplicação, renovação de QR e invalidação do PDF anterior, conferência financeira, rejeição de revisão antiga, exclusão conjunta de reserva/voucher, preservação após falha de escrita e compatibilidade/restauração de banco anterior.

O documento PDF usa o snapshot editado dos alimentos, verificado no teste. Alterar o catálogo não muda reservas anteriores; abrir a edição conserva a ficha e o almoço contratados. O cancelamento com exclusão remove definitivamente os registros da base atual, mas não altera cópias exportadas.

Não houve teste físico no Xiaomi nem geração de APK 1.8.0. A entrega é código-fonte para conferência no Expo Go, conforme solicitado.

## Histórico

# Revisão 1.7.4 — participantes (somente código-fonte)

TypeScript strict e 77 testes aprovados. Nove regressões novas cobrem nova tentativa após falha de validação, falha assíncrona, toques concorrentes, edição de nomes, quantidade, posições vazias, texto final do teclado, tempo limite e persistência offline. A trava de emissão agora é liberada também quando a validação falha antes do primeiro await. Exportação do bundle Android aprovada pelo Metro. Não houve teste físico no Xiaomi nem geração de APK 1.7.4.

## Histórico

# Revisão 1.7.3 — telefone das reservas

- TypeScript strict aprovado; 68 testes aprovados, incluindo oito regressões novas de confirmação do teclado, limite de espera, cancelamento, caracteres invisíveis, persistência do telefone correto e proteção contra mudança de operação.
- A captura relatada mostra 11 dígitos visíveis enquanto a mensagem informa 13. Não foi reproduzida a sequência de eventos do teclado Xiaomi; a correção altera o contrato de captura para aguardar o texto final e evitar uso de um valor anterior do rascunho.
- O teste de integração grava e relê o número confirmado de 11 dígitos diante de um rascunho inicial de 13. Os dados usados nos testes são fictícios. Não foi incorporado o telefone da captura ao código ou aos testes.
- O campo mantém as verificações de DDD e de comprimento, exibe o número conferido e não corta dígitos para fazer um número inválido parecer válido.

## Histórico

# Revisão 1.7.2 — tema claro

- TypeScript strict sem erros; 60 testes aprovados.
- Dois testes novos cobrem abertura, evento escuro em primeiro plano, retorno ao app, ausência de ciclo ao receber light e limpeza dos listeners.
- expo config --type introspect confirmou android:forceDarkAllowed=false no AppTheme e expo-system-ui configurado. Isso valida geração de configuração, não execução num APK.
- Não houve reprodução em aparelho físico nem simulação do recurso de modo escuro de um fabricante. A mudança relatada pode envolver o host Expo Go ou configuração externa; essa causa não foi confirmada.

## Histórico

# Hotfix 1.7.1 — geração do PDF e gravação de backup

TypeScript strict aprovado e 58 testes aprovados. Três regressões novas verificam decodificação byte a byte do PDF retornado pelo Expo Print, espera da escrita assíncrona antes de registrar o documento e tratamento de rejeição assíncrona sem registrar um arquivo incompleto.

O PDF passou a ser escrito diretamente a partir do base64 retornado por Print.printToFileAsync. A geração não depende mais de copiar/ler o arquivo temporário: essa cópia não era aguardada e a limpeza podia remover a origem antes da conclusão. A gravação do backup agora também é aguardada antes de compartilhar. O seletor de data usa onValueChange/onDismiss; a configuração das abas usa anchor.

A validação não inclui execução do Expo Print num Android físico. O aviso de ImageBackground vem de dependência, pois o código do app não usa esse componente; não foi ocultado nem modificado código de terceiros.

## Histórico

# Verificações da versão 1.7.0

- TypeScript strict aprovado; 55 testes aprovados, incluindo sete novos cenários de telefone, compatibilidade da conta, persistência de capas, snapshot e backup criptografado com capa.
- Dependências ImagePicker e ImageManipulator selecionadas pelo bundledNativeModules.json do Expo instalado.
- Exportações Metro Android, iOS e web concluídas. São bundles, não builds instalados. Checagem de dependências offline indicou versões atualizadas, com a limitação informada pelo Expo nesse modo.
- Não houve teste de câmera, galeria ou permissões em Android/iOS físico. Testes de backup usam uma pequena amostra JPEG em base64 para verificar transporte e persistência, não substituem abrir uma foto real no aparelho.
- As validações conferem formato, não existência do telefone. A implementação de fotos mantém o limite de backup e evita duplicar imagens em reservas.

## Histórico

# Verificações da versão 1.6.0 — 23/11/2026

## Escopo da revisão

Botões compartilhados, alimentação/restaurantes, tema claro, cabeçalhos, navegação entre abas e detalhes, semana da agenda e documento do voucher. A revisão preserva as credenciais e o banco existente; o novo campo de revisão do PDF é opcional para aceitar bancos antigos.

## Evidência obtida

- Instalação limpa com npm ci concluída. TypeScript strict sem erros e 48 testes aprovados após a reinstalação. Há cobertura de autenticação, persistência, gravações simultâneas, preços, restaurantes, cancelamento, backup, datas e QR.
- O teste do PDF gera o HTML sem captura de tela. Um leitor QR independente decodificou o desenho vetorial e conferiu voucherId/token com os dados originais. Campos HTML continuam escapados.
- Expo Doctor: 20/20. Após a instalação limpa, a consulta online de `expo install --check` sofreu timeout do proxy do ambiente; a checagem offline indicou dependências atualizadas, com o aviso de validação limitada nesse modo.
- Exportações Android, iOS e web concluídas. São bundles JavaScript/Hermes, não APKs ou builds assinados.
- Conferência web em conteúdo de 390×780: login, preenchimento de data/hora com confirmação ao sair do campo, restaurante Centro e seu menu fixo, repetição da seleção, troca para Ilha, remoção da alimentação e alteração dos totais.
- Uma reserva fictícia foi salva pela interface; voucher e QR foram exibidos. Retorno a Reservas, Início, Criar, Parceiros, detalhes e Agenda foi conferido. Selecionar quinta-feira manteve a semana de 23 a 29/11; Hoje voltou para 23/11.
- CSS observado no navegador: color-scheme light e fundo rgb(255,255,255).
- A conferência encontrou uma incompatibilidade do Appearance no navegador; a chamada agora é restrita a Android/iOS, e a inicialização web foi novamente conferida.

## Limites que permanecem

Não houve execução no Android físico ou emulador nesta sessão. Portanto, geração do arquivo pelo Expo Print, abertura/compartilhamento nativos, teclado, botão físico Voltar e troca real do tema do sistema ainda exigem o roteiro no aparelho. A geração vetorial do QR reduz a dependência de renderização nativa, mas o teste de QR/HTML não substitui testar o serviço de impressão do aparelho.

Não há certificação de ausência de todos os bugs. Os testes e observações acima cobrem os cenários descritos, com seus limites.

## Histórico das versões anteriores

# Verificações — 22/11/2026

## Aprovadas

- `npm ci`/instalação de dependências realizada no ambiente de desenvolvimento; package-lock.json incluído para reprodução.
- `npx expo install --check`: Dependencies are up to date.
- `npx expo-doctor`: 20/20 checks passed.
- `npm run typecheck`: TypeScript 6.0.3 em modo strict, sem erros. Também executado após gerar tipos de rotas do Expo Router.
- `npm test`: 40 testes, 40 aprovados, zero falhas.
- Exportação Metro Android concluída; não é um APK nem um teste no aparelho.
- Exportação Metro Web e iOS concluída; a exportação iOS não é um build assinado nem teste em dispositivo.
- Código-fonte e testes sem uso explícito de any e sem marcadores de implementação pendente.

## Cobertura dos testes

Cálculo R$ 411,50, remoção da alimentação, desconto fixo por pagante, valores monetários inválidos, datas inválidas/passadas, quantidade de participantes, snapshot dos preços, fidelidade pendente, voucher cancelado/expirado, privacidade do payload QR, escape de HTML no PDF, valores inconsistentes no banco, persistência após reabrir o repositório, idempotência, gravações simultâneas, falha de escrita, preservação de dados corrompidos e cancelamento sem alterar financeiro.

## Limites da verificação

Não foi executado no seu Android/Expo Go. Geração e abertura do PDF, compartilhamento nativo, leitura visual do QR, teclado, fontes ampliadas e persistência após encerrar o processo precisam do teste no aparelho. A versão 1.5.0 foi inspecionada no navegador em áreas de conteúdo de 360 e 390 px. Esse teste não substitui execução no Android ou iOS.

O servidor Metro iniciou em localhost com Bonjour desabilitado apenas para esta máquina de teste; essa configuração não foi gravada no projeto. A descoberta de rede local desta máquina tem restrições próprias.

A exportação não valida SDK Android nativo, assinatura, publicação em loja ou compatibilidade com todos os aparelhos. Não é possível garantir zero bugs em execução somente com verificação estática e testes automatizados.

## Atualização 1.1.0 — login

Adicionados quatro testes de autenticação: normalização de identificadores, cadastro/login/recuperação e rotação de código, preservação de credenciais corrompidas e falha de escrita sem falso sucesso. Senha e código não aparecem em texto puro no registro persistido. TypeScript e Expo Doctor novamente aprovados.

Ainda precisam de teste no Android/iOS: gravação/leitura real pelo SecureStore, teclado e visibilidade de senha, guardas de navegação, botão Sair e tempo de derivação de senha no aparelho. Os testes de autenticação usam um adaptador de armazenamento em memória; não substituem o teste do SecureStore nativo.

## Atualização 1.1.1 — otimização de senha

25 testes aprovados. Testes adicionais verificam igualdade do PBKDF2 anterior/WebCrypto com senha Unicode, entrada em conta antiga sem regravar e execução do script isolado do WebView em contexto Node com WebCrypto, incluindo erro explícito quando indisponível. Medição única nesta máquina: 651 ms JavaScript e 187 ms WebCrypto, mesma saída e mesmas 600.000 iterações. Não é um benchmark Android.

TypeScript aprovado. O funcionamento do WebView e SecureStore nativos, seu desempenho no aparelho e a apresentação das mensagens de tempo limite ainda precisam de verificação no celular. O script foi testado com o WebCrypto do Node, não com uma instância de Android System WebView.

## Atualização 1.2.0 — interface e perfil

Inclui três testes de regressão: banco antigo com campos de perfil ausentes, validação de contato/preferências e filtros de datas/vouchers cancelados. Total: 28 testes. As rotas tipadas foram regeneradas pelo Expo e conferidas pelo TypeScript.

O Chromium local não pôde iniciar por restrição de socket do ambiente. Não houve avaliação visual automatizada ou teste no aparelho. Os SVGs são locais, não há download de imagens em tempo de execução. O gesto/retorno com mudanças usa usePreventRemove do próprio Expo Router.

## Atualização 1.3.0 — catálogo, gestão e backup

39 testes aprovados, TypeScript strict sem erros. Expo Doctor: 20/20. Compatibilidade de datetimepicker 9.2.1 e expo-document-picker ~58.0.5 conferida com a lista do SDK instalado; expo install --check em modo offline informou dependências atualizadas. A primeira tentativa de consultar o diretório externo teve timeout; a instalação prosseguiu com os dados locais do SDK.

11 testes adicionais verificam preços negociados por pessoa/grupo, alimentação por pessoa, preço zero e inválido, bloqueio de catálogo arquivado/preço a combinar, leitura de snapshots antigos, rejeição de valores adulterados, intervalos adjacentes/sobrepostos/cancelados, financeiro, backup autenticado, senha incorreta/adulteração, limpeza de referências de PDF e falha de escrita na substituição do banco. A criptografia AES-GCM foi também decifrada pelo WebCrypto independente do algoritmo usado para cifrar.

Exportações Metro Android, iOS e web concluídas com as novas dependências. Não são builds assinados ou testes em aparelho. Não foram verificados no dispositivo: seletores nativos, teclado, compartilhamento, escolha/restauração real de arquivos, PDF/QR, desempenho do backup e navegação com o botão físico. Use TESTE_NO_CELULAR.md.

## Atualização visual 1.4.0

Componentes globais, imagens locais e distribuição das oito telas revisados. As regras de negócio e chaves do armazenamento permanecem. 39 testes de domínio, persistência, autenticação e backup continuaram aprovados após a mudança. TypeScript strict aprovado.

Não foi possível inspecionar a aplicação no navegador: o navegador remoto não alcançou localhost; a tentativa retornou conexão recusada. Não é alegada validação visual em execução nem comparação pixel a pixel. As artes foram inspecionadas e incorporadas ao projeto. O roteiro de teste no celular continua obrigatório antes de considerar a UI aprovada pelo usuário.

## Versão 1.5.0 — revisão gráfica em execução

- TypeScript strict e 40 testes aprovados, incluindo duração em horas/minutos e limites do cadastro.
- Expo Doctor 20/20. Exportação Android, iOS e web concluída.
- Navegação e inspeção visual das referências em navegador: início, catálogo, cadastro, ficha, agenda, financeiro, backup e montador por pessoa/grupo.
- Conta fictícia e reservas de teste usadas somente na prévia local, sem inclusão no ZIP.
- Preço fechado de R$250 manteve o subtotal ao adicionar pessoa na interface; preço individual foi exibido em resumo turquesa.
- Sem execução no aparelho Android/iOS. Arquivos PDF, compartilhamento, escolha de backup e teclado nativos precisam da verificação no dispositivo.

## Correção 1.5.1 — acesso

Botão principal de login/cadastro/recuperação movido para rodapé fora do ScrollView. Conferido visualmente na versão web com área de 360×640: campos de acesso e botão Entrar visíveis. TypeScript strict e 40 testes aprovados; exportação web concluída. Teclado e áreas seguras nativas ainda exigem teste no aparelho.

## Correção 1.5.2 — botão de acesso no Android

O usuário forneceu captura em que o rodapé da 1.5.1 existe, mas o botão não é desenhado. O botão foi substituído localmente por TouchableOpacity nativo com estilo estático e texto branco; o rodapé agora tem flexShrink 0 e altura mínima explícita. A confirmação no aparelho do usuário continua necessária; a prévia web anterior não é evidência de funcionamento no Android.

## APK 1.7.3 — verificação do instalador

Build Android release concluído: 721 tarefas, BUILD SUCCESSFUL. APK ARM64 com pacote com.rotapa.guia, versão 1.7.3 e versionCode 2. Assinatura verificada e igual à do APK 1.7.2. Alinhamento de 16 KB verificado; arquivo ZIP íntegro, bundle Hermes presente e 25 bibliotecas nativas ARM64. Isso não substitui o teste físico no Xiaomi.
