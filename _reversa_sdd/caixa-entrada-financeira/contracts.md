# Caixa de Entrada Financeira, Contratos

## Webhook `receive-notification`
`POST https://<projeto>.supabase.co/functions/v1/receive-notification`

Headers: `Authorization: Bearer <token>` (sha256 deve bater com `TOKEN_SHA256`), `Content-Type: application/json`.

Corpo:
```json
{ "package": "com.nu.production", "title": "Compra aprovada", "text": "R$ 45,90 PADARIA ...", "received_at": "2026-07-10T10:00:00-03:00" }
```
(`package_name` e `receivedAt`/`"received at"` também aceitos) 🟢

| Status | Corpo | Quando |
|--------|-------|--------|
| 200 | `{success:true, parsed:false, ignored:true, reason:'non_financial_notification'}` | propaganda |
| 200 | `{success:true, duplicate:true, notification_id, transaction_id, parsed}` | dedupe |
| 200 | `{success:true, parsed:false, notification_id, transaction_id:null}` | não reconhecida |
| 200 | `{success:true, parsed:true, duplicate:false, notification_id, transaction_id, internal_transfer_matched, transaction:{type, direction, amount, merchant, due_date, category_suggested, cost_center_suggested, bank_account_id}}` | sucesso |
| 400 | `invalid_json` / `package_and_content_are_required` | entrada inválida |
| 401 | `unauthorized` | token |
| 405 | `method_not_allowed` | não-POST |
| 500 | `server_not_configured` / `admin_owner_not_found` / `notification_insert_failed` / `transaction_insert_failed` | falhas |

## RPCs (PostgREST)

| RPC | Parâmetros | Retorno |
|-----|-----------|---------|
| `confirm_financial_inbox_transaction` | `p_transaction_id uuid, p_category text, p_cost_center text, p_bank_account_id text?, p_credit_card_id text?, p_due_date date?` | `{success, transaction_id, record_id, record_entity:'PersonalIncome', already_confirmed}` |
| `confirm_internal_transfer` | `p_transaction_id uuid, p_source_account_id text, p_destination_account_id text` | `{success, transaction_id, record_id, record_entity:'BankMovement', already_confirmed}` |
| `unpair_internal_transfer` | `p_transaction_id uuid` | `{success, transaction_id}` |
| `ignore_financial_inbox_transaction` | `p_transaction_id uuid` | `{success, transaction_id}` |

Erros (texto): "Sem permissao...", "Movimentacao nao encontrada", "Movimentacao nao esta pendente", "Selecione a conta bancaria do Pix", "Selecione as contas de origem e destino", "As contas de origem e destino devem ser diferentes", "Conta de origem/destino invalida", "Movimentacao confirmada nao pode ser ignorada" 🟢.
