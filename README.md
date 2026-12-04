# rotaPA — Caminhos do Velho Chico

Aplicativo mobile para organizar o trabalho de guias de turismo em **Paulo Afonso, Bahia**, com identidade visual inspirada no Rio São Francisco. Projeto acadêmico de Desenvolvimento Mobile, desenvolvido por **Ítalo Alves de Lima**, estudante de Sistemas de Informação.

**Versão do código: 2.0.1 · React Native + Expo + TypeScript · Armazenamento local**

## 1. Objetivo e público-alvo

Centralizar passeios, pacotes, participantes, restaurantes parceiros, reservas, vouchers e registros de pagamento do guia. O público principal desta versão é o guia de turismo; turistas participam dos grupos cadastrados e recebem as informações do passeio por meio do guia.

A aplicação prioriza o uso dos dados locais: após a instalação e o cadastro, as principais operações funcionam sem conexão. Não há sincronização entre aparelhos, autenticação em servidor ou integração bancária nesta versão.

## 2. Funcionalidades

- Cadastro e login local do guia, com código de recuperação da conta.
- Página inicial com resumo, próximo passeio e atalhos.
- Cadastro e edição de passeios, fotos de capa, duração, recomendações, ponto de encontro e itens incluídos.
- Preço sugerido por pessoa ou por grupo, com valor negociável em cada reserva.
- Montador em três etapas: passeio e valores; alimentação; responsável e participantes.
- Cadastro, edição e remoção de restaurantes parceiros; filtros Centro, Ilha e BTN.
- Gestão de pratos, alimentos, acompanhamentos, preços e benefícios do cliente e do guia.
- Personalização do almoço e do preço para uma reserva específica, preservando o cardápio padrão.
- Edição de reservas sem criar duplicatas e exclusão definitiva mediante confirmação.
- Pagamentos por participante: reserva não paga, parcialmente paga ou totalmente paga.
- Bloqueio da confirmação total enquanto houver participante com valor pendente.
- Agenda, detecção de horários sobrepostos e resumo financeiro mensal.
- Voucher com QR Code e geração/compartilhamento de PDF no aplicativo Android/iOS.
- Preferências de legibilidade, modo claro e backup criptografado dos dados.

Os parceiros iniciais são **dados fictícios de demonstração**. O cadastro de um passeio não comprova autorização de acesso, segurança ou disponibilidade do local.

## 3. Tecnologias e dependências

Versões declaradas no `package.json`; as resoluções de instalação estão no `package-lock.json`.

| Tecnologia / dependência | Versão declarada | Uso |
| --- | --- | --- |
| React Native | 0.88.1 | Interface e execução mobile |
| React | 19.3.0 | Componentes e gerenciamento do ciclo de interface |
| Expo | 58.0.26 — SDK 58 | Ferramentas e módulos nativos |
| TypeScript | 6.0.3 | Tipagem estática com configuração estrita |
| Expo Router | ~58.0.32 | Rotas baseadas nos arquivos de `src/app` |
| Zustand | 5.1.0 | Estado da aplicação e rascunho do pacote |
| NativeWind / Tailwind CSS | 4.2.7 / 3.4.17 | Estilização, junto a estilos do React Native |
| AsyncStorage | 2.2.0 | Persistência local de dados JSON |
| Zod | 4.6.7 | Validação de entidades e consistência dos dados |
| Expo SecureStore | 58.0.3 | Armazenamento da conta local no aplicativo nativo |
| Expo Crypto / @noble/hashes | ~58.0.8 / 2.4.0 | Aleatoriedade, hashes e derivação de senha |
| @noble/ciphers | 2.4.0 | Criptografia AES-GCM dos backups |
| Expo ImagePicker / ImageManipulator | ~58.0.10 / ~58.0.16 | Seleção, captura e preparação de fotos |
| Expo Print / Sharing / FileSystem | ~58.0.9 / ~58.0.23 / ~58.0.14 | PDF, compartilhamento e arquivos locais |
| Expo DocumentPicker | ~58.0.5 | Seleção do arquivo de backup |
| react-native-qrcode-svg / qrcode | 6.3.54 / 1.5.4 | QR na interface e geração vetorial no documento |
| Lucide React Native | 1.77.0 | Ícones |
| DateTimePicker / NetInfo | 9.2.1 / 12.0.1 | Data/horário e estado da conexão |
| React Native Web / React DOM | ~0.21.4 / 19.3.0 | Execução web de apoio |
| tsx / Node.js test runner | ^4.20.0 / integrado ao Node | Testes automatizados em TypeScript |

Outras dependências de suporte, como Reanimated, Worklets, SVG, WebView, SafeAreaContext, Screens e módulos Expo, constam no manifesto do projeto.

## 4. Armazenamento e modelo lógico dos dados

### Implementação utilizada

O projeto **não utiliza MySQL, PostgreSQL, SQLite ou Firebase**. O repositório de dados serializa objetos JSON no **AsyncStorage**. Não há tabelas SQL nem chaves estrangeiras gerenciadas por um SGBD.

- `src/domain/models.ts`: esquemas Zod, tipos e regras de consistência.
- `src/data/repository.ts`: leitura, validação e fila de gravações locais.
- `src/data/local.ts`: ligação do repositório com o AsyncStorage.
- `src/domain/payments.ts`: rateio e situação dos pagamentos individuais.

A chave principal é `@rotapa/consolidated/v1`. O documento consolidado usa `schemaVersion: 1` e contém:

| Campo do documento | Tipo / organização | Conteúdo |
| --- | --- | --- |
| `guide` | Objeto obrigatório | Perfil do guia deste aparelho |
| `catalog` | Lista opcional de passeios | Catálogo personalizado; na ausência, usa os exemplos iniciais |
| `partners` | Lista opcional de restaurantes | Parceiros e seus menus; lista vazia significa nenhum parceiro |
| `draft` | Objeto obrigatório | Pacote em criação ou edição |
| `bookings` | Lista de reservas | Contratação, participantes, valores e pagamentos |
| `vouchers` | Lista de vouchers | Identificação, validade, estado e referência do PDF |
| `preferences` | Objeto opcional | Preferências que podem acompanhar os dados restaurados |

As preferências também são mantidas sob `rotapa.guide-profile.v1`. A conta local usa a chave `rotapa.local-account.v1`, no **SecureStore no Android/iOS** e no **localStorage na web**. A conta é um registro separado do documento principal; não há autenticação remota.

### Entidades e atributos

O modelo abaixo descreve a organização lógica implementada. Identificadores são strings; valores monetários são inteiros em **centavos**; datas completas são strings ISO 8601. Campos opcionais permitem compatibilidade com dados de versões anteriores.

| Entidade lógica | Principais atributos | Forma de armazenamento |
| --- | --- | --- |
| Guia (`Guide`) | `id`, `name`, `active`, `phone`, `email`, `specialties`, `cadastur`, `avatar` | Objeto `guide` |
| Passeio (`Trail`) | `id`, `name`, `description`, `durationMinutes`, preços sugeridos, `includedItems`, `preparation`, `meetingPoint`, `recommendations`, `coverPhoto`, `archived` | Lista `catalog`; foto JPEG incorporada como data URI |
| Restaurante (`PartnerRestaurant`) | `id`, `name`, `area`, `neighborhood`, `address`, `conditions`, benefícios do cliente e do guia | Lista `partners` |
| Prato / menu | `id`, `name`, `includedItems[]`, `pricePerPersonCents` | Lista `menus` dentro do restaurante |
| Reserva (`Booking`) | `id`, `operationId`, `guideId`, `startsAt`, `meetingPoint`, `status`, `contactName`, `phone`, `guests[]`, `contractedPackage`, `pricing`, `payment`, `participantPaid[]`, repasse, pontos, revisões e datas | Lista `bookings` |
| Participante | Nome e posição na lista | Cada nome é uma posição de `booking.guests`; não há uma tabela de participantes ou ID individual |
| Pagamento por participante | Posição do participante e indicação de pagamento | `participantPaid[]`, alinhado por índice com `guests[]`; a parte devida é calculada |
| Voucher (`Voucher`) | `id`, `bookingId`, `code`, `token`, `validFrom`, `validUntil`, `status`, `localPdfUri`, revisão e datas | Lista `vouchers`; documento PDF fica em arquivo local |
| Rascunho (`Draft`) | Operação, passeio, data, horário, pagantes, nomes, contato, preço negociado, alimentação, ajustes do menu e referência de edição | Objeto `draft` |
| Conta local (`LocalAccount`) | `version`, `name`, `identifier`, `salt`, `passwordHash`, `recoveryHash` | Registro separado no armazenamento de autenticação |

O objeto `pricing` da reserva guarda quantidade de pagantes, modo de preço, valor unitário, subtotal do passeio, taxa do guia, subtotal da alimentação, desconto e total. `contractedPackage` guarda **cópias dos dados contratados** do passeio e, quando houver, do restaurante e do prato. Alterar ou remover itens do catálogo não apaga essas informações da reserva.

### Relacionamentos lógicos

```mermaid
erDiagram
    GUIA ||--o{ RESERVA : organiza
    RESERVA ||--|| VOUCHER : possui
    RESERVA ||--|{ PARTICIPANTE : inclui
    PARTICIPANTE ||--|| PAGAMENTO_INDIVIDUAL : acompanha
```

```mermaid
erDiagram
    RESTAURANTE ||--|{ MENU : oferece
    PASSEIO ||--o{ RESERVA : origina
```

Esses diagramas representam os vínculos de negócio, não tabelas físicas. A reserva mantém um snapshot do passeio e uma alimentação opcional com restaurante/menu incorporados. Participante e pagamento individual são estruturas derivadas das listas da reserva. `guideId`, `bookingId` e os IDs das cópias contratadas são referências lógicas; a integridade é validada pelo código, não por SQL.

### Regras de integridade e pagamentos

- Cada reserva tem um voucher; não são aceitos vouchers órfãos nem mais de um voucher por reserva.
- `operationId` impede que repetir uma emissão crie reservas duplicadas.
- A quantidade de nomes deve corresponder à quantidade de pagantes.
- O total da reserva é dividido igualmente entre os participantes; centavos restantes são distribuídos aos primeiros nomes, sem alterar a soma total.
- `participantPaid` deve ter o mesmo número de posições de `guests`; os estados `unpaid`, `partial` e `paid` devem corresponder aos registros individuais.
- A confirmação total é bloqueada enquanto houver parte pendente.
- Pagamentos e repasses são registros manuais; o app não recebe dinheiro, não verifica Pix/cartão e não executa estornos.
- Canceladas ficam fora dos totais operacionais. Recebimentos anteriores mantidos em canceladas são separados para conferência.
- A exclusão definitiva remove a reserva e seu voucher juntos da base atual. PDFs ou backups já exportados continuam sendo cópias independentes.

## 5. Estrutura do projeto

O `README.md` está na **mesma raiz que `package.json`**, conforme o requisito de entrega.

| Caminho | Responsabilidade |
| --- | --- |
| `src/app/` | Telas e layouts do Expo Router |
| `src/app/(tabs)/` | Início, criação de pacotes, reservas e parceiros |
| `src/domain/` | Modelos, validações, cálculos, pagamentos e regras de negócio |
| `src/data/` | Repositório e acesso ao armazenamento local |
| `src/store/` | Stores Zustand |
| `src/services/` | Autenticação, PDF, QR, fotos, backup e compartilhamento |
| `src/shared/` | Componentes, formatação e utilidades de interface |
| `src/mocks/` | Catálogo e parceiros iniciais de demonstração |
| `assets/` | Ícone e ilustrações |
| `plugins/` | Configuração nativa complementar, incluindo modo claro |
| `tests/` | Testes automatizados |
| `app.json`, `eas.json` | Configuração Expo e perfil de build Android |

## 6. Configuração e execução

### Pré-requisitos

- Node.js e npm. A configuração de referência usa **Node 24.22.3**, indicado em `.nvmrc`. O lockfile aceita, entre outras linhas, Node 24 a partir de 24.3.0; Node 18 ou 20 não atende aos requisitos deste conjunto de dependências.
- Git para clonar o repositório.
- Editor de sua preferência, como VS Code.
- Para teste no celular: cliente Expo compatível com **SDK 58**, ou build de desenvolvimento compatível.
- Internet para instalar as dependências. Computador e celular na mesma rede para a conexão LAN do Metro.

### Instalação

Clone este repositório pelo botão **Code** do GitHub e abra a pasta que contém `package.json`. Alternativamente, baixe o ZIP pelo GitHub e extraia antes de executar os comandos.

Se utilizar nvm, na raiz execute:

```bash
nvm use
```

No terminal da raiz do projeto:

```bash
npm ci
npm run check
npx expo start --clear
```

Leia o QR Code com o cliente Expo compatível. No terminal do Expo, `a` abre um emulador Android já configurado e `w` abre a versão web. Também é possível executar:

```bash
npm run android
npm run web
```

`npm run android` inicia o servidor de desenvolvimento para Android; não gera um APK de instalação.

### Configurações do projeto

- Entrada: `expo-router/entry`; rotas em `src/app`.
- Alias `@/`: aponta para `src/`, configurado no `tsconfig.json`.
- NativeWind: `babel.config.js`, `metro.config.js`, `tailwind.config.js` e `src/global.css` já incluídos.
- Tema: modo claro; identificação Android `com.rotapa.guia`.
- Não é necessário configurar `.env`, API key, URL de backend, servidor ou credenciais de banco para executar esta versão.
- As permissões de câmera e galeria são solicitadas ao usar as funções correspondentes. PDF e compartilhamento exigem recursos nativos e não estão disponíveis integralmente na versão web.

### Primeiro acesso e demonstração

1. Cadastre a conta local do guia e guarde o código de recuperação apresentado.
2. Confira seu perfil e mantenha o status ativo para emitir reservas.
3. Use um passeio inicial ou cadastre outro com foto, orientações e preço sugerido.
4. Em Parceiros, confira os exemplos ou cadastre seu restaurante e seus pratos.
5. Crie um pacote com data futura, horário, preço, alimentação opcional e um nome para cada pagante.
6. Abra a reserva, registre o pagamento individual e acompanhe a situação parcial/total.
7. Gere o PDF no aplicativo nativo e confira os dados antes de compartilhar.

Use dados fictícios em demonstrações. O armazenamento do Expo Go, da versão web e de um APK instalado pode ser diferente; uma conta criada em um ambiente não implica acesso aos dados dos outros.

## 7. Comandos e validação

| Comando | Resultado |
| --- | --- |
| `npm ci` | Instala as versões resolvidas no lockfile |
| `npm run typecheck` | Verifica os tipos TypeScript sem gerar JavaScript |
| `npm test` | Executa os testes com Node e tsx |
| `npm run check` | Executa tipagem e testes |
| `npx expo install --check` | Confere as versões em relação ao Expo instalado |
| `npm run export:android` | Exporta o bundle Android; não é um APK |

Os testes cobrem regras de domínio, persistência, participantes, pagamentos, ajustes de menus, reservas, documentos, backup e regressões. Testes automatizados não substituem a demonstração no aparelho real, especialmente para câmera, permissões, compartilhamento e impressão.

## 8. Backup e limites da versão

O backup de dados é exportado de forma criptografada e protegido por senha. Guarde essa senha: não há recuperação automática. A conta local possui fluxo próprio de recuperação; não confunda seu código com a senha do backup.

- Não há servidor, sincronização automática ou compartilhamento de uma base entre aparelhos.
- O QR identifica o voucher local; validação centralizada e prevenção de uso duplicado entre dispositivos exigiriam backend.
- O financeiro registra informações fornecidas pelo guia; não integra bancos ou sistemas de cobrança.
- Desinstalar ou limpar os dados pode apagar informações locais. Mantenha cópias de backup.
- As fotos de capa têm limites de tamanho para preservar o armazenamento local.
- O alvo de demonstração principal é Android. Compatibilidade de todos os recursos em iOS depende de validação nesse ambiente.

## 9. Entrega acadêmica

O repositório deve conter o **código extraído**, com `src/`, `assets/`, `package.json`, `package-lock.json` e este `README.md` visíveis na raiz. Não envie apenas o arquivo ZIP do projeto como substituto do código versionado.

O vídeo de demonstração, de até 10 minutos, é um entregável separado. Compartilhe o vídeo no Google Drive e envie no AVA o link do repositório GitHub e o link do vídeo, conforme a orientação da disciplina.
