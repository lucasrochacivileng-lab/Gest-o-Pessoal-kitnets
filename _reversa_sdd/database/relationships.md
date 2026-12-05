# Relacionamentos

> **Data Master** · 2026-12-01

## FKs físicas 🟢
| Origem | Destino | Cardinalidade | Ação |
|--------|---------|---------------|------|
| profiles.id | auth.users.id | 1:1 | ON DELETE CASCADE |
| notifications.owner_id | profiles.id | N:1 | — |
| transactions.owner_id | profiles.id | N:1 | — |
| transactions.notification_id | notifications.id | 1:1 (unique) | ON DELETE CASCADE |

## Relações lógicas em `records.data` (sem FK) 🟢
| Origem.campo | Destino | Card. | Garantia |
|--------------|---------|-------|----------|
| Contract.kitnet_id / tenant_id | Kitnet / Tenant | N:1 | código |
| Receivable.contract_id | Contract | N:1 | índice único (contrato, competência, tipo) |
| Payment.receivable_id | Receivable | N:1 | trigger (existência, imutável) |
| *.bank_account_id | BankAccount | N:1 | RPC valida só em transferências |
| BankMovement.destination_account_id | BankAccount | N:1 | RPC `confirm_internal_transfer` |
| Expense/PersonalIncome.kitnet_id/expert_report_id/project_id | Kitnet/ExpertReport/ComplementaryProject | N:1 | código (+ sentinela `geral`) |
| PersonalIncome.card_id / card_name | CreditCard | N:1 | por **nome** na maioria dos fluxos |
| Notification.entity + entity_id | 5 entidades | polimórfica | código |
| NotificationEvent.notification_id | Notification | N:1 | código |
| WealthValuation.asset_id | WealthAsset | N:1 | trigger valida existência |
| transactions.confirmed_record_id | records.id | 1:1 | RPC |

## Riscos de integridade 🟡
- Exclusão lógica de uma Kitnet/Contract não propaga para dependentes.
- Vínculo cartão↔compra por nome textual (`card_name`) — renomear cartão "desconecta" o histórico (mitigado por `findCardByName` com correspondência parcial).
