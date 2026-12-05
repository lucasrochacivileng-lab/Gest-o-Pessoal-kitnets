# Legacy Impact & Entrega — Feature 001 (Highcharts Dashboards)

- **Spec de referência:** `_reversa_sdd/sdd/analytics-charts.md` (`SDD-ANALYTICS-001`)
- **Motor adotado:** `highcharts@11.4.8` + `highcharts-react-official@^3.2.3`
- **Padrões aplicados:** `reversa-highcharts-visualizer` (locale pt-BR, acessibilidade, exportação PNG/SVG/CSV/Tela cheia, responsividade `ResizeObserver`, tema Light/Dark dinâmico).

## Arquivos Criados
- `src/components/charts/highchartsSetup.js` — inicialização única dos módulos Highcharts (`highcharts-more`, `treemap`, `sankey`, `exporting`, `export-data`, `accessibility`, `no-data-to-display`), locale `pt-BR` e formatadores BRL/compacto/percentual.
- `src/components/charts/useChartTheme.js` — tema dinâmico Light/Dark via `MutationObserver` em `document.documentElement`.
- `src/components/charts/HighchartBox.jsx` — wrapper responsivo com `ResizeObserver` + `chart.reflow()`.
- `src/components/charts/ChartCard.jsx` — card analítico padrão com KPI/badge, controles segmentados e estado vazio.
- `src/services/chartDataBuilders.js` — transformadores puros para categorias, estatísticas de lucro, Sankey de fluxo mensal, alocação patrimonial, comparativo por kitnet, Waterfall consolidado e linha do tempo diária da previsão.
- `src/services/chartDataBuilders.test.js` — 7 testes unitários cobrindo todos os builders.

## Arquivos Evoluídos (7 Telas Analíticas + Build)
- `vite.config.js` — chunk `charts` migrado para `highcharts` + `highcharts-react-official`.
- `src/components/dashboard/RevenueChart.jsx` — combo Colunas + Spline de lucro, margem %, zoom horizontal, clique para `/extrato`.
- `src/components/dashboard/ProfitChart.jsx` — `areaspline` com zonas positivo/negativo, linha zero, linha média 6m e melhor mês.
- `src/components/dashboard/ExpenseChart.jsx` — alternador Barras horizontais / Treemap, clique para `/despesas`.
- `src/components/dashboard/OccupancyChart.jsx` — barra visual de adimplência/recebimento sobre o grid clicável por unidade.
- `src/pages/MonthlyAnalysis.jsx` — Sankey de fluxo do mês, combo 12m clicável, resultado 12m com zonas/média, entradas empilhadas `R$/%` e Treemap/Lista de gastos.
- `src/pages/CategoryReport.jsx` — Treemap/Barras interativo + evolução 6m com linha média e clique para navegar no mês.
- `src/pages/Wealth.jsx` — evolução multi-série (Patrimônio líquido + Ativos + Dívidas, respeitando `connectNulls: false`) + Donut de alocação de ativos com índice de endividamento.
- `src/pages/KitnetResult.jsx` — novo gráfico de rentabilidade por unidade (Aluguel × Despesas ou Resultado líquido, ordenável por Lucro ou Nome).
- `src/pages/Consolidated.jsx` — novo gráfico Waterfall (Ponte do Resultado Global) + colunas Entradas × Saídas por segmento, ambos clicáveis para detalhar lançamentos.
- `src/pages/Forecast.jsx` — nova Curva de Caixa Prevista dia a dia (Entradas +, Saídas − e Saldo acumulado com alerta de menor folga) + gráfico de Peso por Origem.

## Regras de Negócio Preservadas
- 🟢 Nenhuma regra do `financialLedger`, `dashboardService`, `monthlyAnalysisService`, `categoryReportService`, `wealthService`, `kitnetResultService`, `segmentConsolidationService` ou `forecastService` foi alterada.
- 🟢 Suíte Vitest completa passando: **47 arquivos / 381 testes**.
