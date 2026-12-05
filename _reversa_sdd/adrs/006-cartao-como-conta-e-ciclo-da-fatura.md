# ADR-006 — Cartão como conta (dívida) e ciclo de fatura cadastrado

- **Status:** Aceito · **Data:** 2026-07-16 → 2026-07-17 · **Confiança:** 🟢
- **Evidência:** commits "fix: cartao como conta e pagamento de fatura sem contar gasto duas vezes", "feat: ciclo da fatura - cartao sabe fechamento/vencimento"; `cardCycleService.js`, `card_invoice_due_date` (SQL espelhado)

## Decisão
Compra (`card_transaction`) aumenta a dívida do cartão e é gasto no mês de vencimento da fatura; `card_payment` abate a dívida e sai do banco. Fechamento/vencimento ficam no cadastro do cartão.

## Consequências
- ➕ Sem dupla contagem; fatura com período claro.
- ➖ Lógica do ciclo existe em JS e SQL (manter em sincronia).
