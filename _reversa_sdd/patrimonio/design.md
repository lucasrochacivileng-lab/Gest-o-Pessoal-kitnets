# Patrimônio, Design Técnico

## Interface

| Símbolo | Assinatura | Retorno |
|---------|-----------|---------|
| `validateAsset` | `(value)` | `{name, kind, start_date, notes}` |
| `validateValuation` | `(value, asset)` | `{asset_id, date, value, ownership_percent, source, reason, recorded_at}` |
| `wealthAtDate` | `(assets, valuations, date)` | `{date, rows, missing, totalAssets, debts, net}` |
| `buildWealthHistory` | `(assets, valuations, month, today)` | 12 snapshots |
| `wealthService.createAsset` / `recordValuation` | — | registros |

## Fluxo Principal
1. Cadastro do bem → `validateAsset` → `repository.create('WealthAsset')` → trigger valida.
2. Registrar posição → `validateValuation` → `repository.create('WealthValuation')` → trigger valida e arredonda.
3. Tela calcula `buildWealthHistory` até o mês selecionado.

## Fluxos Alternativos
- KITNET_MANAGER: RLS esconde tudo.

## Dependências
`nucleo-dados`, `financialLedger.monthKeys`.

## Decisões de Design Identificadas

| Decisão | Evidência no código | Confiança |
|---------|---------------------|-----------|
| Histórico imutável (append-only) | trigger | 🟢 |
| Participação percentual por posição | `wealthService.js:12-20` | 🟢 |

## Estado Interno
Somente registros append-only.

## Observabilidade
`recorded_at` por posição 🟢.

## Riscos e Lacunas
- 🟡 Não há vínculo entre patrimônio e saldos de `BankAccount` (conta precisa ser informada manualmente como bem `conta`).
