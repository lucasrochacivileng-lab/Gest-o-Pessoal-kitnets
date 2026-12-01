# Fluxo — caixa-entrada-financeira

## Webhook MacroDroid (`receive-notification`)
```mermaid
flowchart TD
  A[POST pacote/título/texto] --> B{Bearer sha256 == TOKEN_SHA256?} -- não --> X1[401]
  B -- sim --> C[Dono = 1º profile ADMIN ativo]
  C --> D[parseBankNotification por pacote]
  D --> E{relevante?} -- não --> R1[200 ignorado - propaganda]
  E -- sim --> F{dedupe_key existe?} -- sim --> R2[200 duplicate]
  F -- não --> G[INSERT notifications source macrodroid]
  G --> H{reconhecido?} -- não --> R3[200 parsed false - fica em não reconhecidas]
  H -- sim --> I[Sugere categoria por regras + conta primária do provedor]
  I --> J[INSERT transactions pending]
  J --> K{Pix oposto, outro banco, mesmo valor, ±15min?}
  K -- sim --> L[Agrupa como internal_transfer - primário = saída]
  K -- não --> M[200 parsed true]
```

## Confirmação na tela
```mermaid
flowchart TD
  A[Item pendente] --> B{internal_transfer?}
  B -- sim --> C[RPC confirm_internal_transfer → BankMovement transferencia]
  B -- não --> D[RPC confirm_financial_inbox_transaction]
  D --> E{tipo}
  E -- purchase --> F[PersonalIncome card_transaction status revisado, date = vencimento fatura]
  E -- pix_received --> G[PersonalIncome income recebido]
  E -- pix_sent --> H[PersonalIncome expense pago]
  E -- boleto_issued --> I[PersonalIncome expense previsto, date = vencimento]
  A --> J[Ignorar → transactions ignored + notifications ignorada]
```
