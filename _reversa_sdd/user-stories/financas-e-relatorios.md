# User Stories — Finanças, Cartões e Relatórios

> Redator · 2026-12-01 🟢

## US-07 Capturar gastos automaticamente
**Como** proprietário, **quero** que as notificações do banco virem itens a revisar **para** não digitar cada Pix ou compra.
- Critérios: duplicata ignorada; propaganda ignorada; transferência entre minhas contas detectada; confirmo com categoria/segmento/conta. (`caixa-entrada-financeira` RF-01..RF-04)

## US-08 Importar fatura do cartão
**Como** proprietário, **quero** importar a fatura e ver as parcelas futuras projetadas **para** prever meus gastos dos próximos meses.
- Critérios: estorno anula a compra; reimportação não duplica; compra já capturada por notificação é substituída. (`cartoes` RF-03/RF-04)

## US-09 Pagar a fatura sem contar em dobro
**Como** proprietário, **quero** lançar o pagamento da fatura **para** abater a dívida do cartão sem que vire gasto de novo.
- Critérios: grava `card_payment`; sugere saldo devedor; fora dos gastos; sai do banco na conciliação. (`despesas` RF-07)

## US-10 Ver meu mês
**Como** proprietário, **quero** ver entradas, saídas e resultado por segmento comparando com o mês anterior até o mesmo dia **para** saber se estou melhor ou pior.
- Critérios: só confirmados; pagamento de fatura e transferências fora; compras em revisão como prévia. (`relatorios-indicadores` RF-01)

## US-11 Prever o mês
**Como** proprietário, **quero** uma lista cronológica do que deve entrar e sair **para** planejar o caixa.
- Critérios: aluguel previsto por contrato; mês cancelado não entra; recebimento atrasado rola para o mês atual. (RF-05)

## US-12 Conferir o saldo do banco
**Como** proprietário, **quero** comparar o saldo calculado com o real de cada conta **para** achar lançamentos faltando.
- Critérios: diferença por conta; lista do que está sem conta vinculada. (RF-07)

## US-13 Acompanhar patrimônio
**Como** proprietário, **quero** registrar posições de bens e dívidas **para** acompanhar meu patrimônio líquido.
- Critérios: posição imutável; líquido só com todos os bens avaliados. (`patrimonio` RF-01..RF-04)

## US-14 Receber perícias e projetos
**Como** perito/projetista, **quero** ser lembrado no dia previsto do recebimento **para** confirmar quando o dinheiro cair.
- Critérios: alerta no dia ou atrasado; confirmar marca recebido com data. (`notificacoes`, `receitas-financas-pessoais`)
