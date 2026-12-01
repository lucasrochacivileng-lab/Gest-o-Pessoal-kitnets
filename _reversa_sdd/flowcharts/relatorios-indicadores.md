# Fluxo — relatorios-indicadores

## Ledger único (`buildFinancialLedger`)
```mermaid
flowchart LR
  P[Payment com vínculo de aluguel, não estornado] -->|entrada kitnets, net_value| L[(Ledger)]
  E[Expense status pago] -->|saída, segmento ou kitnets| L
  PI[PersonalIncome pago/recebido<br/>income/expense/card_transaction] -->|entrada ou saída por segmento| L
  CP[ComplementaryProject recebido] -->|entrada projetos| L
  ER[ExpertReport recebido] -->|entrada pericias| L
  T[transfer / card_payment / revisar / ignorar] -.fora.-> L
  L --> M[Meu mês] & S[Consolidado] & K[Por kitnet] & C[Categorias] & D[Dashboard]
```

## Conciliação de caixa
```mermaid
flowchart TD
  A[Conta: saldo de partida em opening_date] --> B[Soma movimentos com data em opening_date..balance_date]
  B --> C[+ aluguel recebido, + receitas confirmadas, + projetos/perícias recebidos]
  B --> D[- despesas pagas, - expense pessoal, - card_payment]
  B --> E[± BankMovement entrada/saída/transferência]
  C & D & E --> F[Saldo calculado] --> G[Diferença = saldo real - calculado]
```
