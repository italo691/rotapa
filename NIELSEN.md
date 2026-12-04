# Heurísticas de Nielsen aplicadas ao RotaPA 1.3.0

| Heurística | Implementação |
|---|---|
| Visibilidade do estado | Carregamento de credenciais, status local/offline, confirmação de gravação, erro de rascunho, status do voucher. |
| Mundo real | Passeio, responsável, grupo, alimentação, pagamento e repasse; dinheiro em reais e exibição de datas no fuso da Bahia. |
| Controle e liberdade | Retorno entre etapas, edição antes de salvar, confirmação de descarte de perfil, cancelamento de voucher com confirmação. |
| Consistência | Componentes globais, quatro abas estáveis, azul para ação principal, rótulos de ação explícitos. |
| Prevenção de erros | Zod, validação de participantes/datas, bloqueio de envio repetido, gravações em fila e idempotência. |
| Reconhecimento | Catálogo visível, etapas nomeadas, resumo de contratação, condições dos parceiros acessíveis. |
| Eficiência | Atalhos no início, busca/filtros e edição da etapa a partir da revisão. |
| Minimalismo | Avatar leva ao perfil; início sem formulário de edição; ilustrações locais compactas, texto legível. |
| Recuperação de erros | Mensagens, repetição de leitura, preservação de dados corrompidos e código de recuperação local. |
| Ajuda | Tela Preferências e ajuda com instruções e limites reais das funções. |

Aplicação dos critérios não equivale a aprovação de usabilidade. Validar com um guia em tarefas reais e com leitor de tela, teclado aberto, fonte grande e luz externa.

## Persona de referência

Carlos Rafael é uma persona ilustrativa de guia local, com necessidade de organizar grupos, consultar vouchers sem conexão e operar o aparelho ao ar livre. A conta real usa o nome cadastrado pelo usuário. Não são atribuídos automaticamente Cadastur, foto, pontos ou certificações à conta.

## Ampliação 1.3.0

Calendário e seletor de horário reduzem erros de formato. Campos individuais evitam memorizar a regra de nomes por linha. Preços negociados explicitam pessoa/grupo e condução incluída. Arquivamento reversível mantém histórico. A restauração exige prévia e confirmação, com senha independente e validação antes de gravar. Agenda sinaliza conflitos, financeiro distingue pagamentos e repasses.
