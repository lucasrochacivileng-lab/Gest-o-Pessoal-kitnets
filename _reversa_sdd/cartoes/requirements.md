# Cartões de Crédito

## Visão Geral
Trata cada cartão como uma conta de dívida: compras viram gasto no mês de vencimento da fatura e aumentam o saldo devedor; o pagamento da fatura abate o saldo sem contar como gasto. Importa faturas (XLSX/CSV) projetando parcelas, anulando estornos, evitando duplicatas e casando com compras já capturadas por notificação. Aplica regras de classificação do usuário.

## Responsabilidades
- Cadastro de cartões com ciclo (fechamento/vencimento) 🟢
- Calcular em qual fatura cai uma compra e o período de cada fatura 🟢
- Importar fatura com prévia revisável 🟢
- Agrupar faturas do mês e calcular saldo por cartão 🟢
- Regras de classificação (palavra-chave → categoria/segmento) 🟢
- Lançamento manual de compra e reclassificação inline com propagação às parcelas 🟢

## Regras de Negócio
- RN-27 Compra = gasto na data de vencimento da fatura; pagamento de fatura não é gasto 🟢
- RN-28 Compra entra na 1ª fatura que fecha a partir dela; vence no mesmo mês se `due_day > closing_day`, senão no seguinte; dias inexistentes são limitados ao fim do mês 🟢
- Sem ciclo cadastrado: data da compra é usada (comportamento antigo) 🟢
- RN-29 Parcelas atual..total projetadas em meses consecutivos; total nunca < atual 🟢
- Reimportação: não duplica por `origin_hash` nem pela chave `cartão|vencimento|estabelecimento|parcela` com tolerância `max(R$0,05; R$0,01×parcelas)` — tolerância só para parceladas 🟢
- RN-30 Linhas "pagamento recebido/de fatura" são descartadas; estorno anula 1-a-1 a compra de mesmo valor e nome, preferindo a mais recente anterior; a compra estornada entra `ignorar` 🟢
- RN-31 Compra capturada por notificação (mesmo cartão, valor total ±(0,01×n+0,01), ±3 dias) é aposentada (`ignorar`) após salvar a fatura 🟢
- RN-32 Regra do usuário (ativa, menor prioridade) vence o classificador embutido 🟢
- Classificador embutido: combustível, transporte, investimento kitnets (ar-condicionado, solar…), material de construção, marketplace ⇒ outros, mercado, alimentação, farmácia, lazer, assinatura, família, impostos, empréstimos 🟢
- Segmento sugerido: regra > (`obra` ⇒ kitnets) > pessoal 🟢
- Custo: obra/material/construção/solar/investimento ⇒ investimento; empréstimo/financiamento ⇒ financiamento; demais ⇒ custeio 🟢
- Origem na fatura: segmento `kitnets` (ou contexto kitnets/obra) ⇒ kitnets; demais ⇒ pessoal 🟢
- RN-33 Reclassificar uma parcela atualiza as irmãs (mesma descrição, cartão, valor, data de compra) 🟢
- RN-34 "Santander 7535" e "Santander 7909" ⇒ "Santander 7535/7909" 🟢
- Compra com "kit 08"/"kitnet 8" na descrição é vinculada à kitnet de número 8 🟢
- Nome do cartão exibido: `card_name → name → bank` 🟢

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | CRUD de cartões com fechamento, vencimento, limite, final, titular | Must | — |
| RF-02 | Descrever a fatura ("compras de 04/06 a 03/07, vence 10/07") | Should | Texto conforme ciclo |
| RF-03 | Importar fatura com prévia (classificação, segmento, vínculo editáveis; duplicatas e substituições sinalizadas) | Must | — |
| RF-04 | Salvar importação criando lote e lançamentos `revisar` | Must | Notificações casadas viram `ignorar` |
| RF-05 | Faturas do mês por cartão com totais pessoal/kitnets/investimento e itens a revisar | Must | — |
| RF-06 | Saldo devedor por cartão | Should | compras − pagamentos |
| RF-07 | Regras de classificação: CRUD e reaplicar aos lançamentos existentes | Should | Só muda o que difere |
| RF-08 | Lançamento manual de compra | Should | `type card_transaction` |
| RF-09 | Reclassificação inline com propagação às parcelas irmãs | Should | — |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência no código | Confiança |
|------|--------------------|---------------------|-----------|
| Segurança | CreditCard e PersonalIncome só para ADMIN | RLS | 🟢 |
| Robustez | Parser tolera colunas com nomes variados e datas dd/mm/aa, ISO ou serial Excel | `cardStatementImportService.js:30-38,165-196` | 🟢 |

## Critérios de Aceitação

```gherkin
Dado o cartão Nubank com fechamento dia 3 e vencimento dia 10
Quando calculo a fatura de uma compra em 15/06/2026
Então ela cai na fatura de julho/2026, vencendo em 10/07/2026

Dado o cartão Amazon com fechamento 24 e vencimento 10
Quando calculo a fatura de uma compra em 20/06/2026
Então ela fecha em 24/06 e vence em 10/07/2026

Dado uma fatura com "Loja - Parcela 5/12" já projetada por importação anterior
Quando importo a fatura seguinte com "Loja - Parcela 6/12" e 1 centavo de diferença
Então a linha é marcada como duplicata

Dado uma compra de R$ 110 e um estorno "Estorno de \"Google Claude\"" de R$ 110 na mesma fatura
Quando importo
Então a compra entra como ignorada e o total da fatura não a inclui

Dado uma compra de R$ 600 capturada por notificação em 10/07
Quando importo a fatura com "PIZZARIA 1/6" de R$ 100 em 11/07
Então a primeira parcela substitui a notificação, que vira ignorada ao salvar
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| RF-01, RF-03, RF-04, RF-05 | Must | Principal fonte de gastos pessoais |
| RF-02, RF-06, RF-07, RF-08, RF-09 | Should | Qualidade de classificação |

## Rastreabilidade de Código

| Arquivo | Função / Classe | Cobertura |
|---------|-----------------|-----------|
| `src/services/cardCycleService.js` | ciclo | 🟢 |
| `src/services/cardStatementImportService.js` | importação | 🟢 |
| `src/services/notificationPurchaseMatchService.js` | casamento | 🟢 |
| `src/services/cardInvoiceService.js`, `cardBalanceService.js` | faturas/saldo | 🟢 |
| `src/services/classificationRuleService.js`, `src/pages/ClassificationRules.jsx` | regras | 🟢 |
| `src/pages/CreditCards.jsx` | tela | 🟡 |
| SQL `card_invoice_due_date`, `credit_card_display_name` | banco | 🟢 |
