# Funções e Procedures

> **Data Master** · 2026-12-01 · 🟢 DDL direto. Todas com `search_path` fixo.

| Função | Segurança | Parâmetros | Retorno | Lógica |
|--------|-----------|-----------|---------|--------|
| `current_app_role()` | definer | — | app_role | papel do perfil ativo do `auth.uid()` |
| `is_admin()` / `can_manage_kitnets()` | definer | — | boolean | usados nas policies |
| `admin_update_profile_access` | definer | user_id, role, active | profiles | só ADMIN; muda papel/ativo |
| `register_receivable_payment` | invoker | receivable_id, payment_id, payment_data jsonb | jsonb `{schema_version:1, payment, receivable, receipt_number, outstanding_value, idempotent_replay?}` | baixa idempotente; erros `PAYMENT_*` |
| `amend_receivable_payment` | invoker | payment_id, values, previous, reverse, justification | jsonb `{payment, receivable}` | correção/estorno com concorrência otimista |
| `terminate_rental_contract` | invoker | contract_id, exit_date, launch_fine | jsonb `{canceledReceivables, fineReceivable, fine{...}}` | rescisão idempotente |
| `export_application_backup` | invoker (+ checa admin) | — | jsonb backup v2 + `revision` md5 | snapshot consistente |
| `restore_application_backup` | invoker (+ checa admin) | backup, expected_revision | `{restored, records}` | troca total com lock |
| `confirm_financial_inbox_transaction` | invoker (+ admin) | transaction_id, category, cost_center, bank_account_id?, credit_card_id?, due_date? | `{success, record_id, ...}` | cria PersonalIncome |
| `confirm_internal_transfer` | invoker (+ admin) | transaction_id, source, destination | idem | cria BankMovement transferência |
| `unpair_internal_transfer` | invoker (+ admin) | transaction_id | `{success}` | desfaz pareamento pendente |
| `ignore_financial_inbox_transaction` | invoker (+ admin) | transaction_id | `{success}` | ignora item/grupo |
| `card_invoice_due_date` | invoker, stable | card_id, purchase_date | date \| null | espelho de `invoiceForPurchase` |
| `credit_card_display_name` | invoker, stable | card_id | text | `card_name → name → bank` |
| `wealth_access()` | invoker | — | boolean | = `is_admin()` |
| `set_updated_at`, `stamp_record_actor`, `write_record_audit`, `maintain_payment_balance`, `sync/guard_rent_notification_state`, `protect_record_deletion`, `validate_wealth_record` | trigger | — | trigger | ver `business-rules.md` |

Views / materialized views: **nenhuma** 🟢. Extensões explícitas: nenhuma além das padrão do Supabase 🟢.
