# Spec Impact Matrix — KitManager Pro

> Arquiteto · 2026-12-01. Linha = módulo alterado; coluna = módulo impactado. **A** = alto (quebra regra/total), **M** = médio (exibição/fluxo), **B** = baixo, — = nenhum. 🟢 derivado de imports e chamadas.

| Altera ↓ / Impacta → | nucleo-dados | imoveis-locacoes | recebiveis-pagamentos | despesas | cartoes | caixa-entrada | receitas-pessoais | relatorios | notificacoes | patrimonio |
|---|---|---|---|---|---|---|---|---|---|---|
| **nucleo-dados** | — | A | A | A | A | M | A | A | A | A |
| **imoveis-locacoes** | — | — | A (carnê, rescisão) | — | B (kitnet por nome) | — | — | M (ocupação, previsão) | A (contrato a vencer, reajuste) | — |
| **recebiveis-pagamentos** | B (RPC) | M (rescisão cancela) | — | — | — | — | M (aluguel na receita) | A (ledger, dashboard) | A (rent_due, confirmar) | — |
| **despesas** | — | — | — | — | M (pagamento de fatura) | — | — | A (ledger, caixa) | M (expense_due) | — |
| **cartoes** | — | — | — | M (faturas na tela Despesas) | — | M (aposenta notificação) | — | A (ledger, categorias) | — | — |
| **caixa-entrada** | — | — | — | — | A (compra vira card_transaction) | — | A (Pix vira income/expense) | A | — | — |
| **receitas-pessoais** | — | — | M (aluguel pela receita) | — | — | — | — | A | M (project_payment_due) | — |
| **relatorios** | — | — | — | — | — | — | — | — | — | — |
| **notificacoes** | — | — | A (confirmar registra pagamento) | M (confirmar marca pago) | — | — | M (confirmar recebido) | — | — | — |
| **patrimonio** | — | — | — | — | — | — | — | B (aba Patrimônio) | — | — |

## Pontos de acoplamento críticos

| Acoplamento | Por quê | Conf. |
|-------------|---------|-------|
| `financialLedger` ⇄ vocabulários de `status`/`type` de todas as entidades | Qualquer status novo (ex.: `revisado`) muda totais | 🟢 |
| `receivableService.buildReceivablesForCompetence` ⇄ `contractService`, `AddIncomeModal`, `forecastService` | Regra de vigência compartilhada | 🟢 |
| `cardCycleService` (JS) ⇄ `card_invoice_due_date` (SQL) | Mesma regra em duas linguagens | 🟢 |
| `financialMutations` (JS) ⇄ RPCs/triggers SQL | Espelho do modo local | 🟢 |
| `categoryCatalog` ⇄ `categoryReportService` aliases ⇄ regras de classificação | Vocabulário de categorias legado | 🟢 |
