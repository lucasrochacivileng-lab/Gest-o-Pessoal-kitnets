# Fluxo — receitas-financas-pessoais

## Adicionar receita (`AddIncomeModal`)
```mermaid
flowchart TD
  A[Lançar → Adicionar receita] --> B{Tipo}
  B -- salário/renda --> C[PersonalIncome type income]
  B -- perícia/projeto --> D[Seleciona item → status recebido + received_date]
  B -- aluguel --> E[Seleciona contrato + competência]
  E --> F{Recebível existe?} -- não --> G[generateForCompetence]
  F -- sim --> H
  G --> H[Diálogo de baixa → registerPayment]
```

## Rendas recorrentes
```mermaid
flowchart LR
  A[income recurring] --> B[Modelo por contexto+descrição] --> C{existe no mês?} -- não --> D[Cria previsto no último dia útil]
```
