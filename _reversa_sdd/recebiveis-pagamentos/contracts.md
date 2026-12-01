# Recebíveis e Pagamentos, Contratos (RPC Supabase)

> Expostos via PostgREST `POST /rest/v1/rpc/<nome>` com JWT do usuário. Ver também `../openapi/supabase-api.yaml`.

## `register_receivable_payment`
**Entrada:** `p_receivable_id text`, `p_payment_id text`, `p_payment_data jsonb` com `paid_value?`, `discount`, `fine`, `interest`, `payment_date`, `payment_method`, `bank_account_id`, `destination_account`, `receipt_url`, `notes`, `justification`.
Campos estruturais (`receivable_id`, `contract_id`, `kitnet_id`, `tenant_id`, `competence`, `status`, `receipt_number`, `net_value`...) enviados pelo cliente são **descartados** 🟢.

**Saída:** `{ schema_version: 1, payment, receivable, receipt_number, outstanding_value, idempotent_replay? }` 🟢

| Erro (`message`) | SQLSTATE | Quando |
|------------------|----------|--------|
| `PAYMENT_AUTH_REQUIRED` | 42501 | sem usuário |
| `PAYMENT_INVALID_PAYLOAD` | 22023 | id vazio / payload não-objeto |
| `PAYMENT_RECEIVABLE_NOT_FOUND` | P0002 | recebível inexistente, inativo, cancelado ou sem permissão |
| `PAYMENT_INVALID_AMOUNT` | 22003 | número inválido |
| `PAYMENT_NEGATIVE_AMOUNT` | 22023 | algum valor < 0 |
| `PAYMENT_INVALID_RECEIVABLE_BALANCE` | 22023 | esperado/pago negativos no recebível |
| `PAYMENT_INVALID_DATE` | 22007 | data inválida |
| `PAYMENT_NEGATIVE_NET_VALUE` | 22023 | líquido < 0 |
| `PAYMENT_IDEMPOTENCY_CONFLICT` | 23505 | id reutilizado com outros dados |
| `PAYMENT_EXCEEDS_OUTSTANDING` | 22023 | valor > saldo |

## `amend_receivable_payment`
**Entrada:** `p_payment_id`, `p_values` (só campos editáveis), `p_previous` (snapshot), `p_reverse bool`, `p_justification` (obrigatória).
**Saída:** `{ payment, receivable }` ou `{ payment, idempotentReplay: true }` para estorno repetido.
**Erros:** "Autenticação necessária.", "Informe o motivo...", "Pagamento não encontrado.", "Pagamento estornado não pode ser corrigido.", "O pagamento mudou...", "Data de pagamento inválida.", erros do trigger (excesso, recebível cancelado) 🟢.

## `terminate_rental_contract`
**Entrada:** `p_contract_id text`, `p_exit_date date`, `p_launch_fine bool`.
**Saída:** `{ canceledReceivables: int, fineReceivable: object|null, fine: {fine, baseFine, fineMonths, totalDays, remainingDays} }` 🟢
