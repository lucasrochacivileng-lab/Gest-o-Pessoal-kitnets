# Despesas, Tarefas de Implementação

## Pré-requisitos
- [ ] Catálogo de categorias e segmentos

## Tarefas
- [ ] T-01, Catálogo de categorias
  - Origem no legado: `src/services/categoryCatalog.js`
  - Critério de pronto: listas únicas importadas por todas as telas
  - Confiança: 🟢
- [ ] T-02, Recorrência
  - Origem no legado: `src/services/recurringExpenseService.js`
  - Critério de pronto: `recurringExpenseService.test.js`
  - Confiança: 🟢
- [ ] T-03, Duplicidade
  - Origem no legado: `src/services/duplicateCheckService.js`
  - Critério de pronto: `duplicateCheckService.test.js`
  - Confiança: 🟢
- [ ] T-04, Tela Despesas (cards, chips, faturas, lista)
  - Origem no legado: `src/pages/Expenses.jsx`
  - Critério de pronto: `Expenses.test.js` + teste manual
  - Confiança: 🟡
- [ ] T-05, Entrada guiada
  - Origem no legado: `src/pages/expenses/AddExpenseModal.jsx`
  - Critério de pronto: cada tipo grava na entidade certa
  - Confiança: 🟢
- [ ] T-06, Correção de forma de pagamento
  - Origem no legado: `src/services/paymentMethodFixService.js`, `supabase/fixes/2026-07-11_forma_pagamento_boleto_pix.sql`
  - Critério de pronto: `paymentMethodFixService.test.js`
  - Confiança: 🟢

## Tarefas de Teste
- [ ] TT-01, Recorrente de duas kitnets com mesma descrição
- [ ] TT-02, Equatorial com valores distintos não é duplicidade

## Ordem Sugerida
T-01 → T-02 → T-03 → T-05 → T-04 → T-06

## Lacunas Pendentes (🔴)
- Nenhuma bloqueante
