# ADR-003 — Operações financeiras atômicas no PostgreSQL (RPC + triggers)

- **Status:** Aceito · **Data:** 2026-07-12 → 2026-09-29 · **Confiança:** 🟢
- **Evidência:** commits "fix: torna pagamentos de aluguel atomicos", "fix: endurece pagamentos e auditoria financeira", "feat: integrate monthly analysis and wealth with reliable financial operations"; migrations `20260713014942`, `20260713024420`, `20260929132748`; `docs/ANALISE_FUNCIONAL_2026-09-25.md` (achado P1: pagamento editado sem atualizar a cobrança)

## Contexto
Baixas feitas em duas escritas pelo cliente (Payment + Receivable) podiam ficar pela metade, duplicar recibos ou divergir quando o pagamento era editado pelo CRUD genérico.

## Decisão
- `register_receivable_payment`: idempotente por `payment_id`, `FOR UPDATE`, advisory locks, recibo sequencial anual.
- `amend_receivable_payment`: correção/estorno com justificativa e concorrência otimista.
- Trigger `maintain_payment_balance`: **qualquer** escrita em Payment recalcula o recebível.
- `terminate_rental_contract`, `export/restore_application_backup`, bloqueio de DELETE físico, auditoria (`audit_log`).

## Consequências
- ➕ Integridade financeira mesmo com retries de rede e dois dispositivos.
- ➖ Redundância: RPC e trigger atualizam o recebível na mesma transação. 🟡
- ➖ Regras duplicadas em JS (modo local) e SQL.
