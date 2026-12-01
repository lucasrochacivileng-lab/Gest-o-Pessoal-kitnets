# User Stories — Locação e Cobrança

> Redator · 2026-12-01 · derivadas dos fluxos confirmados no código 🟢

## US-01 Novo aluguel
**Como** proprietário, **quero** cadastrar locatário, contrato e carnê em um passo **para** não esquecer nenhuma cobrança do período.
- Critérios: kitnet com contrato ativo é recusada; término antes do início é recusado; carnê de todos os meses é criado; kitnet fica ocupada. (`imoveis-locacoes` RF-02/RF-03)

## US-02 Receber aluguel
**Como** proprietário, **quero** registrar o pagamento (parcial ou total) com desconto/multa/juros e conta de destino **para** ter recibo e saldo corretos.
- Critérios: não aceita valor acima do saldo; recibo `AAAA-NNNN`; reenviar após queda de rede não duplica. (`recebiveis-pagamentos` RF-04)

## US-03 Corrigir ou estornar
**Como** proprietário, **quero** corrigir ou estornar um pagamento informando o motivo **para** consertar erros sem perder o histórico.
- Critérios: motivo obrigatório; falha se outro dispositivo alterou antes; recebível recalculado; alerta reabre no estorno. (RF-05/RF-06)

## US-04 Cobrar pelo WhatsApp
**Como** proprietário, **quero** abrir o WhatsApp do locatário com a mensagem de cobrança pronta **para** cobrar em um toque.
- Critérios: usa WhatsApp > telefone; prefixo 55; sem telefone, orienta cadastro. (`notificacoes` RF-04)

## US-05 Rescindir contrato
**Como** proprietário, **quero** ver a multa proporcional antes de encerrar e decidir se lanço **para** aplicar a Lei do Inquilinato de forma justa.
- Critérios: multa em dias; meses futuros sem pagamento cancelados; kitnet liberada; repetir não duplica. (`imoveis-locacoes` RF-06)

## US-06 Saber quem pagou no mês
**Como** proprietário, **quero** ver o status do aluguel de cada unidade no mês **para** responder "quem já me pagou?".
- Critérios: status por unidade clicável; vagas sem cobrança identificadas. (`relatorios-indicadores` RF-08)
