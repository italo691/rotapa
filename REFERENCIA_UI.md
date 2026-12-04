# Referência de interface — RotaPA 1.5.0

| Protótipo aprovado | Tela implementada | Correspondência visual |
|---|---|---|
| 01 Agenda | src/app/agenda.tsx | Arte regional, mês com setas, semana horizontal, miniatura, cards e aviso. |
| 02 Meus passeios | src/app/tours.tsx | Filtros Ativos/Arquivados, miniaturas, preço, duração e dupla Editar/Arquivar. |
| 03 Cadastrar passeio | src/app/tour-editor.tsx | Campos rotulados, referência de preço com escolha horizontal e ações de salvar/cancelar. |
| 04 Preço por pessoa | src/app/(tabs)/create-combo.tsx | Seleção compacta, seletores lado a lado, quantidade e modo Por pessoa. |
| 05 Preço fechado por grupo | Mesma tela, modo Fechado por grupo | Valor único do grupo, alimentação e taxa separadas, revisão antes de salvar. |
| 06 Ficha do passeio | src/app/tour/[id].tsx | Imagem, duração/preço em destaques, incluídos, preparação e encontro. |
| 07 Financeiro | src/app/finance.tsx | Indicadores 2x2, período, saldo destacado e pendências. |
| 08 Backup | src/app/backup.tsx | Conteúdo incluído, exportação e restauração como ações principais; senha e prévia em etapa modal. |

## Aplicação ao restante do app

O início mantém a composição com logo/avatar, saudação, duas informações de status, banner, próximo passeio e ações rápidas. Reservas e parceiros usam miniaturas e cards compactos. Login, cadastro e perfil reutilizam as artes e a paleta. As quatro abas permanecem estáveis.

## Dados e comportamento

As imagens de referência possuem nomes, datas e números demonstrativos. A versão implementada usa os registros reais do aparelho, mostrando estados vazios quando necessário. O avatar é ilustrativo e não representa a identidade ou certificação do usuário.

## Aplicação gráfica 1.5.0

Cabeçalhos integrados ao fundo, marca azul/dourada com ondas, faixas de rio, detalhes dourados nos títulos, painéis areia, botões azuis/turquesa e ícones foram implementados em componentes React Native. O cadastro usa duração em horas e prefixo R$, preservando internamente os minutos e centavos.

## Verificação

Inspeção web com conteúdo restrito a 390 px e conferência adicional do início/cadastro a 360 px, incluindo conta e reservas fictícias isoladas. Conferidos início, catálogo, cadastro, ficha, agenda, financeiro, backup e os dois modos de preço. Correções durante a inspeção: gradiente da marca com identificador único, borda duplicada da busca, botão que quebrava em duas linhas, ilustração do backup com ordem de camadas e compactação dos cartões de agenda/financeiro.

Os exemplos de teste não estão incluídos como dados de produção. O conteúdo da tela muda conforme as reservas e o cadastro do guia. Validação em Android/Expo Go, fonte ampliada e teclado nativo permanece no roteiro TESTE_NO_CELULAR.md.
