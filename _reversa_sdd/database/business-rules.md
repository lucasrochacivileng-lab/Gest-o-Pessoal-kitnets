# Regras de Negócio no Banco

> **Data Master** · 2026-12-01 · 🟢 DDL/migration direto

## Triggers em `public.records` (ordem alfabética = ordem de execução)
| Trigger | Momento | Função | Regra |
|---------|---------|--------|-------|
| `records_05_payment_balance` | BEFORE INS/UPD | `maintain_payment_balance` | Payment: valores ≥ 0, recalcula `net_value`; vínculo e entidade imutáveis; estornado não reativa; atualiza `paid_value`/status do recebível; bloqueia excesso e recebível cancelado |
| `records_05_protect_delete` | BEFORE DELETE | `protect_record_deletion` | DELETE físico proibido para `authenticated`/`anon` (exceto restauração) |
| `records_06_guard_rent_notification` | BEFORE INS/UPD | `guard_rent_notification_state` | Alerta `rent_due` gravado para recebível quitado/cancelado vira `resolvida` |
| `records_07_wealth_validation` | BEFORE INS/UPD | `validate_wealth_record` | Validações de patrimônio; posição imutável |
| `records_10_stamp_actor` | BEFORE INS/UPD | `stamp_record_actor` | Grava `created_by`/`updated_by` = `auth.uid()`; prepara origem/justificativa de auditoria |
| `records_80_rent_notifications` | AFTER INS/UPD | `sync_rent_notification_state` | Fecha (`resolvida`) ou reabre (`pendente`) alertas de aluguel conforme o recebível |
| `records_90_audit` | AFTER INS/UPD/DEL | `write_record_audit` | Auditoria de Payment, Receivable, Contract, Expense |

## Outras
| Objeto | Regra |
|--------|-------|
| `transactions_protect_delete` | DELETE bloqueado em `transactions` |
| `*_set_updated_at` | `updated_at = clock_timestamp()` em profiles, notifications, transactions |
| Índice único recebível | 1 recebível ativo não cancelado por (contrato, competência, aluguel/multa) |
| Índice único recibo | `receipt_number` único entre Payments |
| CHECKs `transactions` | tipo, direção, valor > 0, status |
| `app.restore_scope='restore'` | desliga triggers de negócio durante a restauração |

## Policies RLS
| Tabela | Policy | Regra |
|--------|--------|-------|
| records | `records_role_access` | ADMIN tudo; KITNET_MANAGER exceto PersonalIncome, CreditCard, Loan, ExpertReport, ComplementaryProject, Import |
| records | `records_wealth_admin_only` (restritiva) | Wealth* só ADMIN |
| profiles | read/update own or admin | — |
| notifications | `notifications kitnet access` | ADMIN tudo; gestor exceto `financial_inbox` |
| transactions | `transactions_admin_access` | só ADMIN |
| audit_log | `audit_log_admin_read` | só leitura ADMIN |
