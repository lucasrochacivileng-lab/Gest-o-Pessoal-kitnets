# Fluxo — patrimonio

```mermaid
flowchart TD
  A[Cadastrar bem/dívida] --> B{nome, tipo válido, início <= hoje?} -- não --> X1[Erro]
  B -- sim --> C[WealthAsset]
  D[Registrar posição] --> E{data entre início e hoje, valor 0..1e12, participação 0..100, fonte e motivo?} -- não --> X2[Erro]
  E -- sim --> F[WealthValuation imutável]
  G[Patrimônio na data D] --> H[Por bem: última posição <= D]
  H --> I[valor × participação]
  I --> J{todos os bens com posição?} -- sim --> K[Líquido = ativos - dívidas]
  J -- não --> L[Líquido = não apurado]
```
