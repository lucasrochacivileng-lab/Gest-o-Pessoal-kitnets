# Fluxo — cartoes

## Importação de fatura
```mermaid
flowchart TD
  A[Arquivo XLSX/CSV + cartão + mês] --> B[parseStatementRows: aliases de coluna, valor absoluto, parcela N/M]
  B --> C[Remove linhas de pagamento; estorno anula 1-a-1 a compra correspondente]
  C --> D[buildInstallmentPreview]
  D --> E[Classificação: regra do usuário > regras embutidas]
  E --> F[Projeta parcelas atual..total com date = vencimento de cada mês]
  F --> G{origin_hash ou chave estável já existe?}
  G -- sim --> H[Marca duplicate - não grava]
  G -- não --> I{Casa com compra capturada por notificação?}
  I -- sim --> J[1ª parcela recebe supersedes_id]
  I -- não --> K[Linha nova status revisar]
  J & K --> L[Usuário revisa e confirma]
  L --> M[Cria ImportBatch + PersonalIncome card_transaction]
  M --> N[Notificações substituídas → status ignorar]
```

## Ciclo da fatura (`invoiceForPurchase`)
```mermaid
flowchart TD
  A[Data da compra + cartão] --> B{Cartão tem closing_day e due_day?} -- não --> X[null: mantém data da compra]
  B -- sim --> C{dia da compra <= fechamento do mês?}
  C -- sim --> D[fecha neste mês] --> F
  C -- não --> E[fecha no mês seguinte] --> F
  F{due_day > closing_day?} -- sim --> G[vence no mês do fechamento]
  F -- não --> H[vence no mês seguinte ao fechamento]
```
