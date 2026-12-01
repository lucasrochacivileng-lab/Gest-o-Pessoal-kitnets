# ERD Completo — KitManager Pro

> Arquiteto · 2026-12-01. Relações **lógicas** (FKs inexistentes no banco para entidades em `records`; ligadas por ids dentro do JSON). 🟢 relação usada em código · 🟡 inferida.

```mermaid
erDiagram
  PROFILES ||--o{ NOTIFICATIONS_TBL : "owner_id (FK)"
  PROFILES ||--o{ TRANSACTIONS_TBL : "owner_id (FK)"
  NOTIFICATIONS_TBL ||--|| TRANSACTIONS_TBL : "notification_id (FK unique)"
  TRANSACTIONS_TBL }o--o| PERSONAL_INCOME : "confirmed_record_id"
  TRANSACTIONS_TBL }o--o| BANK_MOVEMENT : "confirmed_record_id (transferência)"
  TRANSACTIONS_TBL }o--o| BANK_ACCOUNT : "bank_account_id"
  TRANSACTIONS_TBL }o--o| CREDIT_CARD : "credit_card_id"

  KITNET ||--o{ CONTRACT : kitnet_id
  TENANT ||--o{ CONTRACT : tenant_id
  KITNET |o--o{ TENANT : "kitnet_id (atual)"
  CONTRACT ||--o{ RECEIVABLE : contract_id
  CONTRACT }o--o| BANK_ACCOUNT : bank_account_id
  RECEIVABLE ||--o{ PAYMENT : receivable_id
  PAYMENT }o--o| BANK_ACCOUNT : bank_account_id
  CONTRACT ||--o{ DOCUMENT : contract_id
  KITNET ||--o{ CONSTRUCTION : kitnet_id

  KITNET |o--o{ EXPENSE : "kitnet_id ou 'geral'"
  EXPERT_REPORT |o--o{ EXPENSE : expert_report_id
  COMPLEMENTARY_PROJECT |o--o{ EXPENSE : project_id
  EXPENSE }o--o| BANK_ACCOUNT : bank_account_id

  CREDIT_CARD ||--o{ PERSONAL_INCOME : "card_name / card_id"
  IMPORT_BATCH ||--o{ PERSONAL_INCOME : "lote de importação 🟡"
  PERSONAL_INCOME }o--o| BANK_ACCOUNT : bank_account_id
  PERSONAL_INCOME |o--o| PERSONAL_INCOME : "supersedes (notificação aposentada)"
  KITNET |o--o{ PERSONAL_INCOME : kitnet_id
  EXPERT_REPORT |o--o{ PERSONAL_INCOME : expert_report_id
  COMPLEMENTARY_PROJECT |o--o{ PERSONAL_INCOME : project_id

  BANK_ACCOUNT ||--o{ BANK_MOVEMENT : "bank_account_id / destination_account_id"
  EXPERT_REPORT }o--o| BANK_ACCOUNT : bank_account_id
  COMPLEMENTARY_PROJECT }o--o| BANK_ACCOUNT : bank_account_id

  NOTIFICATION ||--o{ NOTIFICATION_EVENT : notification_id
  NOTIFICATION }o--|| ALVO : "entity + entity_id (Expense/Receivable/Contract/Project/ExpertReport)"
  WEALTH_ASSET ||--o{ WEALTH_VALUATION : asset_id

  KITNET {
    text id PK
    text name
    text status
    number rent_value
  }
  TENANT {
    text id PK
    text name
    text phone
    text whatsapp
    text status
    text kitnet_id
  }
  CONTRACT {
    text id PK
    text kitnet_id
    text tenant_id
    date start_date
    date end_date
    number rent_value
    int due_day
    number fine_months
    text status
  }
  RECEIVABLE {
    text id PK
    text contract_id
    text competence
    text type
    number expected_value
    number paid_value
    date due_date
    text status
  }
  PAYMENT {
    text id PK
    text receivable_id
    number paid_value
    number net_value
    date payment_date
    text receipt_number UK
    text status
  }
  EXPENSE {
    text id PK
    date date
    text segment
    text category
    number value
    text status
    bool recurring
  }
  PERSONAL_INCOME {
    text id PK
    text type
    text status
    date date
    date purchase_date
    number value
    text segment
    text category
    text card_name
    text installment
    text origin_hash
  }
  CREDIT_CARD {
    text id PK
    text card_name
    int closing_day
    int due_day
  }
  BANK_ACCOUNT {
    text id PK
    text name
    number opening_balance
    date opening_date
    number actual_balance
    date balance_date
  }
  BANK_MOVEMENT {
    text id PK
    date date
    text type
    number value
    text bank_account_id
    text destination_account_id
  }
  EXPERT_REPORT {
    text id PK
    text process_number
    number fee_value
    date expected_payment_date
    text status
  }
  COMPLEMENTARY_PROJECT {
    text id PK
    text client
    number value
    date expected_payment_date
    text status
  }
  NOTIFICATION {
    text id PK
    text type
    text entity
    text entity_id
    text status
  }
  WEALTH_ASSET {
    text id PK
    text name
    text kind
    date start_date
  }
  WEALTH_VALUATION {
    text id PK
    text asset_id
    date date
    number value
    number ownership_percent
  }
  PROFILES {
    uuid id PK
    text role
    bool active
  }
  NOTIFICATIONS_TBL {
    uuid id PK
    uuid owner_id FK
    text target_entity
    text status
    text source
    text dedupe_key UK
  }
  TRANSACTIONS_TBL {
    uuid id PK
    uuid notification_id FK
    text transaction_type
    text direction
    numeric amount
    text status
    uuid transfer_group_id
  }
```

## Cardinalidades-chave

| Relação | Cardinalidade | Garantia | Conf. |
|---------|---------------|----------|-------|
| Kitnet → Contract ativo | 1 : 0..1 | só código (`createRental`) | 🟢 |
| Contract → Receivable por (competência, tipo) | 1 : 0..1 ativo não cancelado | índice único parcial | 🟢 |
| Receivable → Payment | 1 : N | trigger impede excesso | 🟢 |
| Payment.receipt_number | único global | índice único | 🟢 |
| notifications → transactions | 1 : 0..1 | FK unique | 🟢 |
| Notification → alvo | N : 1 polimórfico | código | 🟢 |
