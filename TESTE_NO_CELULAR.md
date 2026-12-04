# Roteiro de teste no celular — versão 1.6.0

1. Abra o projeto no mesmo Expo Go, entre com a conta existente e confira se as reservas foram mantidas. Não limpe os dados.
2. Confira logo, rio ilustrado, avatar e quatro abas. Em telas pequenas, role o conteúdo: a barra inferior deve continuar acessível.
3. Toque no avatar, abra Editar perfil, altere o nome e volte. Escolha continuar editando; depois cancele e confirme descarte. O nome anterior deve permanecer.
4. Edite e salve nome, contato e especialidades. Reabra o app e entre: o perfil deve persistir. O identificador de login permanece o original.
5. Abra Preferências e ajuda, ligue Texto ampliado e Contraste reforçado. Confira cards, botões e rolagem. Reabra para verificar persistência.
6. Na aba Criar, selecione Serra do Umbuzeiro, 3 pagantes, desative Condução do guia incluída e informe taxa de 50,00, data futura e horário. Ative alimentação, Restaurante Demo Centro, Almoço regional. Confira R$ 411,50.
7. Na revisão informe responsável, telefone, encontro e três nomes, um por linha. Use Editar passeio/Editar alimentação e retorne: os campos devem permanecer.
8. Salve a reserva e confira voucher e QR. Gere PDF no Android/iOS, compartilhe e abra em um leitor externo.
9. Consulte a reserva pela busca e pelos filtros. Cancelar voucher exige confirmação, retira o QR e inclui o registro no filtro Canceladas, preservando financeiro.
10. Abra Parceiros, alterne Centro/Ilha/BTN, consulte condições e menus na tela de detalhes e volte.
11. Desative o status do guia no perfil. A gravação de nova reserva deve ser impedida com orientação. Reative depois.
12. Depois de carregar o app no Metro, teste as operações locais sem internet. Ao encerrar completamente, o Expo Go pode precisar do Metro para carregar o projeto novamente.

Também conferir: teclado não esconde os campos, botão voltar físico do Android, gestos no iOS, leitor de tela, fonte grande do sistema e legibilidade sob luz externa.

## Novas funções

1. Em Perfil → Meus passeios, crie Trilha do Mirante, duração 120 minutos, descrição, orientações e preço a combinar. Reabra o app e confira persistência.
2. Abra Criar e selecione o novo passeio. Tentar avançar sem preço deve falhar. Preencha R$ 80 por pessoa e 4 pagantes: subtotal do passeio R$ 320, sem taxa se condução incluída.
3. Troque para Fechado por grupo, informe R$ 250: o passeio deve totalizar R$ 250, não R$ 1.000. Adicione Demo Centro para 4 pessoas: alimentação R$ 180, desconto R$ 18, total R$ 412 sem taxa adicional.
4. Informe os quatro participantes em campos separados. Use um deles como responsável. Remover pessoa preenchida deve pedir confirmação.
5. Salve, depois edite o preço e a duração no catálogo. A reserva e o PDF devem manter os valores originais. Arquive o passeio: some da seleção, mas a reserva continua disponível. Reative pelo filtro Arquivados.
6. Crie outro passeio com horário sobreposto. O aplicativo deve avisar antes de salvar e a Agenda deve identificar o conflito. Horários de término/início exatamente iguais não são sobrepostos.
7. Confira no Financeiro o mês da data do passeio. Registre manualmente um pagamento ou repasse e confirme os totais. Cancelar voucher não elimina valores financeiros.
8. Exporte um backup com senha de pelo menos 12 caracteres e guarde fora do aparelho. Se cancelar o compartilhamento, não considere a cópia externa salva.
9. Selecione o arquivo e teste senha errada: nada deve ser restaurado. Use a senha certa e confira a prévia. Exporte o banco atual antes de confirmar uma substituição.
10. Após restaurar, confira catálogo, rascunho, reservas, preferências e a conta atual preservada. Gere os PDFs novamente. Em outro aparelho, crie uma conta e repita o fluxo.
11. Abra uma reserva e toque em Compartilhar orientações: confira texto, data, encontro e itens contratados antes de escolher um destinatário no aplicativo de sua preferência.

## Conferência da reprodução visual

- Confira se o rio e a ponte aparecem no início e nos cabeçalhos, e se catálogo, reservas e parceiros exibem miniaturas. As imagens precisam continuar presentes sem internet após o carregamento.
- Compare as oito telas com REFERENCIA_UI.md. No financeiro, verifique os indicadores em duas colunas; na agenda, os dias numa faixa horizontal; no montador, modos de preço lado a lado e controle de quantidade compacto.
- Abra Exportar backup: o formulário de senha deve aparecer na etapa seguinte, e Voltar deve fechar sem gravar nem apagar dados. Selecione um arquivo para conferir a senha e a prévia antes da confirmação.
- Confira que o preço fechado continua único por grupo e que a alimentação permanece por pessoa.
- Teste fonte ampliada e aparelho estreito: deve haver rolagem, sem esconder as ações. O nome real e os estados vazios são esperados quando não existem reservas; os dados fictícios dos protótipos não são inseridos automaticamente.

## Revisão 1.6.0

1. Ative o modo noturno do celular, entre no RotaPA e retorne após alternar de aplicativo. O RotaPA deve continuar claro.
2. Alterne Início/Criar/Parceiros/Reservas; abra e feche um detalhe em cada fluxo. Não deve haver cabeçalho trocado nem tela presa.
3. Crie reserva com alimentação; repita seleção do parceiro e troque por outro. Confira menu, desconto e total.
4. Na agenda, selecione outro dia e confira que a semana não muda de posição; teste setas e Hoje.
5. Gere PDF de um voucher válido, escolha um destino no compartilhamento e abra o arquivo. Verifique o QR com outro leitor.
6. Reabra a reserva: um PDF atual deve continuar disponível para compartilhar. Depois de registrar um pagamento ou repasse, gere uma nova versão antes de compartilhar.
7. Confira Salvar, Cancelar, Continuar, Ver detalhes e Entrar com fonte normal e ampliada.
