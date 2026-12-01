# Fluxo — despesas

## Lançar despesa (entrada guiada `AddExpenseModal`)
```mermaid
flowchart TD
  A[Lançar → Adicionar despesa] --> B{Tipo}
  B -- kitnet/perícia/projeto/trabalho --> C[Expense com segment fixo + vínculo condicional]
  B -- pessoal --> D[PersonalIncome type expense]
  B -- cartão --> E[Tela de cartões / lançamento card_transaction]
  B -- pagamento de fatura --> F[PersonalIncome type card_payment<br/>valor sugerido = saldo devedor do cartão]
  C & D --> G{Duplicidade? mesmo mês e mesmo valor+bucket ou mesma descrição+valor ±2%}
  G -- sim --> H[Aviso antes de salvar]
  G -- não --> I[Grava]
```

## Gerar recorrentes do mês
```mermaid
flowchart LR
  A[Despesas recurring=true] --> B[Modelo = mais recente por kitnet+descrição]
  B --> C{Já existe no mês?} -- não --> D[Cria Expense pendente com mesmo dia clampado, segmento e vínculos]
```
