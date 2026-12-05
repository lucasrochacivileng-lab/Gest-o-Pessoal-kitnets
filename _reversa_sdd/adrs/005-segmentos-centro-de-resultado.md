# ADR-005 — Segmento (centro de resultado) substitui o "contexto"

- **Status:** Aceito · **Data:** 2026-07-12 · **Confiança:** 🟢
- **Evidência:** commits "feat: cartao com segmento e vinculo (pericia/projeto)", "fix: auditoria do segmento — recorrente perde segmento..."; `financialClassification.js`

## Decisão
Campo `segment` ∈ {kitnets, projetos, pericias, trabalho, pessoal}. Registros antigos sem segmento são resolvidos pelo `context` (`obra` ⇒ kitnets) ou por padrão da entidade (Expense ⇒ kitnets; PersonalIncome ⇒ pessoal).

## Consequências
- ➕ Resultado por frente de trabalho.
- ➖ Convivem `segment`, `context` e `origin` (este último gravado pela RPC da caixa de entrada). 🟡
