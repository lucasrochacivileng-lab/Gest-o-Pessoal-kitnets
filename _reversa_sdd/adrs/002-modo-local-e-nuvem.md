# ADR-002 — Dois backends atrás de um repositório único (localStorage × Supabase)

- **Status:** Aceito · **Data:** 2026-07 · **Confiança:** 🟢
- **Evidência:** `src/repository/index.js`, `src/services/localClient.js`, `src/services/supabaseClient.js:12-16`

## Decisão
`repository` escolhe o cliente na carga: Supabase se URL/chave existem (há padrões embutidos) e `VITE_SUPABASE_DISABLE !== 'true'` e não é teste; senão `localStorage` com seed.

## Consequências
- ➕ Testes rodam 100% em memória; desenvolvimento sem rede.
- ➖ Toda operação financeira precisa de **duas implementações** (RPC SQL e `financialMutations.js`) que podem divergir.
- ➖ Em produção o modo local é praticamente inalcançável (padrões embutidos) — o seed só serve a testes. 🟡
