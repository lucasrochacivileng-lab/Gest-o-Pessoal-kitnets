# Cartões de Crédito, Tarefas de Implementação

## Pré-requisitos
- [ ] Entidades CreditCard, PersonalIncome, ClassificationRule, ImportBatch

## Tarefas
- [ ] T-01, Ciclo da fatura (JS + SQL espelhado)
  - Origem no legado: `src/services/cardCycleService.js`, migration `20260717010725`
  - Critério de pronto: `cardCycleService.test.js`
  - Confiança: 🟢
- [ ] T-02, Parser de fatura (aliases, datas, valores, parcelas, pagamentos, estornos)
  - Origem no legado: `cardStatementImportService.js:30-327`
  - Critério de pronto: `cardStatementImportService.test.js`
  - Confiança: 🟢
- [ ] T-03, Prévia de parcelas com dedupe e classificação
  - Origem no legado: `cardStatementImportService.js:335-456`
  - Critério de pronto: reimportação não duplica
  - Confiança: 🟢
- [ ] T-04, Casamento com notificações
  - Origem no legado: `notificationPurchaseMatchService.js`
  - Critério de pronto: `notificationPurchaseMatchService.test.js`
  - Confiança: 🟢
- [ ] T-05, Faturas e saldos
  - Origem no legado: `cardInvoiceService.js`, `cardBalanceService.js`
  - Critério de pronto: testes homônimos
  - Confiança: 🟢
- [ ] T-06, Regras de classificação + tela
  - Origem no legado: `classificationRuleService.js`, `src/pages/ClassificationRules.jsx`
  - Critério de pronto: `classificationRuleService.test.js`
  - Confiança: 🟢
- [ ] T-07, Tela Cartões (cadastro, importação, lançamento manual, reclassificação com irmãs)
  - Origem no legado: `src/pages/CreditCards.jsx`
  - Critério de pronto: `CreditCards.test.js` + manual
  - Confiança: 🟡

## Tarefas de Teste
- [ ] TT-01, Ciclos Nubank (3/10) e Amazon (24/10)
- [ ] TT-02, Fevereiro com fechamento dia 31
- [ ] TT-03, Duas compras iguais no mesmo dia não se anulam

## Ordem Sugerida
T-01 → T-02 → T-03 → T-04 → T-05 → T-06 → T-07

## Lacunas Pendentes (🔴)
- Definição de "compra confirmada" (`revisar` × `revisado` × `pago`)
