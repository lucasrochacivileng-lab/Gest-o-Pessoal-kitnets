# Dicionário de Dados do Banco

> **Data Master** · 2026-12-01 · 🟢 DDL/migration direto · 🟡 inferido

## public.records
| Coluna | Tipo | Null | Default | Observação |
|--------|------|------|---------|------------|
| id | text | não | — | PK; UUID gerado no cliente/RPC |
| entity | text | não | — | nome da entidade (Kitnet, Receivable...) |
| active | boolean | não | true | exclusão lógica |
| data | jsonb | não | `'{}'` | objeto completo da entidade (inclui `id` e `active` duplicados) |
| created_at / updated_at | timestamptz | não | now() | — |

Índices: `records_entity_active_idx (entity) WHERE active`; `records_receivable_contract_competence_uidx` único em `(data->>'contract_id', data->>'competence', aluguel|multa_quebra)` para Receivable ativo não cancelado; `records_payment_receipt_number_uidx` único em `data->>'receipt_number'` para Payment 🟢.
RLS: `records_role_access` (permissiva) + `records_wealth_admin_only` (restritiva) 🟢. Publicação Realtime 🟢.

## public.profiles
| Coluna | Tipo | Null | Default |
|--------|------|------|---------|
| id | uuid | não | FK `auth.users(id)` on delete cascade |
| name | text | não | `''` |
| avatar_url | text | sim | — |
| role | app_role (`ADMIN`,`KITNET_MANAGER`) | não | `KITNET_MANAGER` |
| active | boolean | não | **false** |
| created_by, updated_by | uuid | sim | — |
| created_at, updated_at | timestamptz | não | now() |
| deleted_at | timestamptz | sim | — |
Grants: `authenticated` só `SELECT` e `UPDATE(name, avatar_url)` 🟢.

## public.notifications (alertas legados + caixa de entrada)
| Coluna | Tipo | Observação |
|--------|------|------------|
| id | uuid PK | `gen_random_uuid()` |
| owner_id | uuid FK profiles | — |
| target_entity | text | `financial_inbox` para a caixa de entrada |
| target_id | text | id da `transactions` criada |
| title, message | text | — |
| status | text | `pendente`, `confirmada`, `ignorada`, `erro` (sem CHECK) |
| source | text | `macrodroid`, `csv_import` |
| package_name, raw_title, raw_text, payload, parser_name, parse_status | — | `parse_status`: `parsed`, `unrecognized`, `ignored_noise`, `transaction_error` |
| received_at | timestamptz | — |
| dedupe_key | text | único quando não nulo |
| confirmed_at, deleted_at, created_*, updated_* | — | — |
Índice: `(owner_id, status, created_at desc) WHERE deleted_at IS NULL` 🟢.

## public.transactions
| Coluna | Tipo | Restrição |
|--------|------|-----------|
| id | uuid PK | — |
| owner_id | uuid FK profiles | not null |
| notification_id | uuid FK notifications | not null, unique, cascade |
| provider | text | default `nubank` |
| transaction_type | text | CHECK ∈ `purchase`,`pix_sent`,`pix_received`,`boleto_issued`,`internal_transfer` |
| direction | text | CHECK ∈ `in`,`out` |
| amount | numeric(14,2) | CHECK > 0 |
| merchant, description | text | description not null |
| occurred_at | timestamptz | not null |
| due_date | date | boletos |
| category_suggested/confirmed, cost_center_suggested/confirmed | text | — |
| bank_account_id, credit_card_id, destination_bank_account_id | text | ids lógicos em `records` |
| status | text | CHECK ∈ `pending`,`confirmed`,`ignored`,`error`, default `pending` |
| confirmed_record_entity, confirmed_record_id | text | `PersonalIncome` / `BankMovement` |
| transfer_group_id | uuid | índice parcial |
| is_transfer_primary | boolean | — |
| raw_parse | jsonb | default `{}` |
| created_*/updated_*/confirmed_at/deleted_at | — | — |
RLS: só ADMIN 🟢. DELETE bloqueado por trigger para usuários do app 🟢.

## public.audit_log
`id uuid`, `actor_id uuid`, `occurred_at timestamptz`, `entity text`, `entity_id text`, `action text` (`create`, `update`, `soft_delete`, `cancel`, `reverse`, `delete`), `before_data/after_data jsonb` (sem `notes`, documentos, e-mail, telefone, WhatsApp, anexos), `origin text` (`data_api`, `register_receivable_payment`), `justification text` (≤ 500). Leitura só ADMIN; escrita só via trigger 🟢.

## Tipos
`public.app_role` enum (`ADMIN`, `KITNET_MANAGER`) 🟢.
