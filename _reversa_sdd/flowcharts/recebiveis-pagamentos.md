# Fluxo — recebiveis-pagamentos

## Status exibido (`getReceivableStatus`)
```mermaid
flowchart TD
  A[Receivable] --> B{status=cancelado?} -- sim --> C[cancelado]
  B -- não --> D{status=pago?} -- sim --> E[pago]
  D -- não --> F{due_date < hoje local?} -- sim --> G[vencido]
  F -- não --> H{status=parcial?} -- sim --> I[parcial]
  H -- não --> J[pendente]
```

## Baixa (`registerPayment` → RPC)
```mermaid
flowchart TD
  A[Valores do diálogo] --> B{numéricos e >= 0?} -- não --> X1[Erro]
  B -- sim --> C[paid padrão = saldo em aberto]
  C --> D{novo e paid > saldo?} -- sim --> X2[Erro: maior que saldo]
  D -- não --> E[Resolve bank_account_id e rótulo pelo id]
  E --> F[RPC: advisory lock payment_id + FOR UPDATE no recebível]
  F --> G{Payment com mesmo id existe?}
  G -- sim, dados iguais --> H[Replay idempotente]
  G -- sim, dados diferentes --> X3[PAYMENT_IDEMPOTENCY_CONFLICT]
  G -- não --> I[Recibo AAAA-NNNN sob lock do ano]
  I --> J[INSERT Payment → trigger maintain_payment_balance]
  J --> K[Recebível: paid_value += pago; status pago/parcial]
  K --> L[Triggers fecham alerta rent_due quando quitado]
```

## Correção / estorno (`amend_receivable_payment`)
```mermaid
flowchart TD
  A[Justificativa obrigatória] --> B[Lock recebível → lock pagamento]
  B --> C{pagamento ativo?} -- não --> D{é estorno?} -- sim --> E[Replay idempotente]
  D -- não --> X1[Erro: estornado não pode ser corrigido]
  C -- sim --> F{data @> snapshot anterior?} -- não --> X2[Erro: mudou em outro dispositivo]
  F -- sim --> G[UPDATE com campos permitidos; estorno = active false]
  G --> H[Trigger recalcula paid_value e status do recebível]
```
