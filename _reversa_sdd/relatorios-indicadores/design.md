# Relatórios e Indicadores, Design Técnico

## Interface

| Símbolo | Assinatura | Retorno |
|---------|-----------|---------|
| `buildFinancialLedger` | `({payments, expenses, personal, projects, expertReports})` | `LedgerItem[]` (`id, sourceId, entity, kind, segment, value, date, source, description, category, href, kitnet_id, project_id, expert_report_id, costType, legacySegment, card, paymentMethod`) |
| `selectLedger` / `ledgerTotals` / `monthKeys` / `compareValues` | — | — |
| `buildMonthlyAnalysis` | `(data, {month, segment, today})` | `{items, spendingItems, totals, segments, trend, categories, previousMonth, partial, comparison, reviewCount}` |
| `buildSpendingBreakdown` | `(items, filter)` | por forma de pagamento |
| `buildSegmentConsolidation` | `({monthKey, ...data})` | `{segments, global}` |
| `buildKitnetResults` | `({kitnets, receivables, contracts, monthKey, ...data})` | `{kitnets, geral, totals}` |
| `buildCategoryReport` / `buildCategoryTrend` | — | `{rows, grandTotal, cardTotal, cardCount, cardReviewCount, excluded}` |
| `buildForecast` | `({month, currentMonth, contracts, receivables, kitnets, expenses, personal, projects, expertReports})` | `{incomes, outgoings, totalIn, totalOut, balance}` |
| `buildStatement` | idem + `monthKey` | `{movements, pending, totalIn, totalOut, balance}` |
| `buildCashReconciliation` / `findUnlinkedTransactions` | — | contas com saldo calculado/diferença |
| `dashboardService.getDashboardData` | `()` | indicadores |

## Fluxo Principal (Meu mês)
1. `useFinancialData` carrega Payment, Expense, PersonalIncome, ComplementaryProject, ExpertReport e recarrega por eventos.
2. `useReportFilters` resolve mês/segmento (URL → sessão → mês atual local).
3. `buildMonthlyAnalysis` monta tudo a partir do ledger.

## Fluxos Alternativos
- Mês futuro: comparação total; patrimônio futuro = null.
- Segmento filtrado: tendência e categorias respeitam o filtro.

## Dependências
Todas as entidades financeiras; `categoryCatalog` para rótulos.

## Decisões de Design Identificadas

| Decisão | Evidência no código | Confiança |
|---------|---------------------|-----------|
| `??` para `net_value` 0 legítimo | `financialService.ts:5-13` | 🟢 |
| Compras em revisão como prévia separada | `monthlyAnalysisService.js:48-59` | 🟢 |
| Rolagem de atrasados na previsão | `forecastService.js:28-33,80-82` | 🟢 |
| Cartão não sai do banco na conciliação | `cashReconciliationService.js:36-42` | 🟢 |

## Estado Interno
Sem estado persistido; filtros em URL + `sessionStorage['financial-report-filters']`.

## Observabilidade
Nenhuma.

## Riscos e Lacunas
- 🔴 PersonalIncome `revisado` (vindo da caixa de entrada) fica fora do ledger e fora da prévia de revisão.
- 🟡 "Precisa de você" inclui recebíveis `cancelado` ativos.
- 🟡 Janela de contratos a vencer do dashboard lê `@kitmanager/settings` (diferente da Central).
- 🟡 Somas em ponto flutuante em previsão, caixa e dashboard.
- 🟢 Conciliação não filtra estornados explicitamente, mas estorno grava `active=false` (RPC/local) e `list` exclui inativos — sem efeito prático `[Revisor: 🟡→🟢]`.
