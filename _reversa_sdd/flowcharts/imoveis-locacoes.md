# Fluxo — imoveis-locacoes

## Novo aluguel (`contractService.createRental`)
```mermaid
flowchart TD
  A[Formulário Novo aluguel] --> B{end_date < start_date?}
  B -- sim --> X1[Erro: término antes do início]
  B -- não --> C{Kitnet já tem contrato ativo?}
  C -- sim --> X2[Erro: encerre o contrato atual]
  C -- não --> D{tenantId informado?}
  D -- sim --> E[Atualiza Tenant status ativo + kitnet_id]
  D -- não --> F[Cria Tenant ativo]
  E & F --> G[Cria Contract ativo<br/>rent_value>=0, due_day 1..31, fine_months>=0]
  G --> H[Kitnet.status = ocupada]
  H --> I[Para cada competência start..end: cria Receivable se não existir]
```

## Rescisão (`terminate_rental_contract`)
```mermaid
flowchart TD
  A[Data de saída + lançar multa?] --> B{Contrato já encerrado?}
  B -- sim --> R[Retorna termination_result anterior - idempotente]
  B -- não --> C{saída >= início?}
  C -- não --> X[Erro]
  C -- sim --> D[Multa = fine_months × aluguel × dias_restantes/dias_totais]
  D --> E[Cancela recebíveis com competência > mês da saída, sem pagamento]
  E --> F{launchFine e multa>0?}
  F -- sim --> G[Cria Receivable type multa_quebra vencendo na saída]
  F -- não --> H
  G --> H[Contrato: status encerrado, end_date=saída, original_end_date]
  H --> I[Kitnet vaga se não houver outro contrato ativo]
  I --> J[Tenant inativo e kitnet_id vazio se não houver outro contrato ativo]
```
