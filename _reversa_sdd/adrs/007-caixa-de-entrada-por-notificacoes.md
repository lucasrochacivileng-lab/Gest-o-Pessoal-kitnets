# ADR-007 — Caixa de Entrada alimentada por notificações do celular (MacroDroid)

- **Status:** Aceito · **Data:** 2026-07-14 → 2026-08-12 · **Confiança:** 🟢
- **Evidência:** commits "feat: add financial notification inbox", "feat: parse notifications from major banks", "feat: reconcile internal bank transfers", "feat: importar extrato bancario (CSV Nubank)"; `docs/MACRODROID_FINANCIAL_INBOX.md`

## Decisão
Sem Open Finance: um app Android (MacroDroid) repassa as notificações bancárias para a Edge Function, que as interpreta e cria itens pendentes; o usuário confirma, e só então vira lançamento. O CSV do Nubank reaproveita a mesma fila.

## Consequências
- ➕ Captura quase em tempo real, custo zero.
- ➖ Depende do texto das notificações de cada banco (parser frágil a mudanças de layout).
- ➖ Token do webhook é um hash fixo no código.
- ➖ Compra confirmada recebe status `revisado`, que os relatórios não reconhecem. 🔴
