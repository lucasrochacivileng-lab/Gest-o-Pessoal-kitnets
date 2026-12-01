# ADR-004 — Resultado em regime de caixa com ledger único

- **Status:** Aceito · **Data:** 2026-07-12 → 2026-09-29 · **Confiança:** 🟢
- **Evidência:** `src/services/financialLedger.js:20-50` ("Fonte comum dos indicadores de resultado"), comentário em `financialService.ts` ("antes cada tela reimplementava isso"), commits "fix: separa aplicacoes de gastos", "fix: cartao como conta e pagamento de fatura sem contar gasto duas vezes"

## Decisão
Todas as telas de resultado consomem `buildFinancialLedger`: só confirmado entra; aluguel pelo líquido; cartão é gasto no vencimento da fatura; transferências e pagamento de fatura nunca são gastos.

## Consequências
- ➕ Totais idênticos entre Meu mês, Consolidado, Por kitnet, Categorias e Dashboard.
- ➖ Previsão, Extrato, Faturas e Conciliação ainda têm agregadores próprios (com `Number` em ponto flutuante). 🟡
