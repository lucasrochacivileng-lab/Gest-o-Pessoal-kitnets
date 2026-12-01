# ERD do Banco (físico) — Supabase / PostgreSQL

> **Data Master** · 2026-12-01 · Fonte: `supabase/migrations/*.sql` (🟢 DDL direto)

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "id (FK on delete cascade)"
  PROFILES ||--o{ NOTIFICATIONS : "owner_id (FK)"
  PROFILES ||--o{ TRANSACTIONS : "owner_id (FK)"
  NOTIFICATIONS ||--o| TRANSACTIONS : "notification_id (FK unique, on delete cascade)"
  RECORDS ||--o{ AUDIT_LOG : "entity_id (lógico, via trigger)"

  AUTH_USERS {
    uuid id PK
  }
  PROFILES {
    uuid id PK
    text name
    text avatar_url
    app_role role
    boolean active
    uuid created_by
    uuid updated_by
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at
  }
  RECORDS {
    text id PK
    text entity
    boolean active
    jsonb data
    timestamptz created_at
    timestamptz updated_at
  }
  NOTIFICATIONS {
    uuid id PK
    uuid owner_id FK
    text target_entity
    text target_id
    text title
    text message
    text status
    text source
    text package_name
    text raw_title
    text raw_text
    timestamptz received_at
    jsonb payload
    text parser_name
    text parse_status
    text dedupe_key UK
    timestamptz confirmed_at
    timestamptz deleted_at
  }
  TRANSACTIONS {
    uuid id PK
    uuid owner_id FK
    uuid notification_id FK
    text provider
    text transaction_type
    text direction
    numeric amount
    text merchant
    text description
    timestamptz occurred_at
    date due_date
    text category_suggested
    text cost_center_suggested
    text category_confirmed
    text cost_center_confirmed
    text bank_account_id
    text credit_card_id
    text status
    text confirmed_record_entity
    text confirmed_record_id
    uuid transfer_group_id
    boolean is_transfer_primary
    text destination_bank_account_id
    jsonb raw_parse
    timestamptz deleted_at
  }
  AUDIT_LOG {
    uuid id PK
    uuid actor_id
    timestamptz occurred_at
    text entity
    text entity_id
    text action
    jsonb before_data
    jsonb after_data
    text origin
    text justification
  }
```

O ERD lógico das entidades dentro de `records.data` está em `../erd-complete.md`.

## ERD parcial por domínio (lógico em `records`)

```mermaid
erDiagram
  Contract ||--o{ Receivable : contract_id
  Receivable ||--o{ Payment : receivable_id
  Kitnet ||--o{ Contract : kitnet_id
  Tenant ||--o{ Contract : tenant_id
  WealthAsset ||--o{ WealthValuation : asset_id
  Notification ||--o{ NotificationEvent : notification_id
```
