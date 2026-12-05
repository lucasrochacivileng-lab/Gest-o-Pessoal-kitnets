# Matriz de Rastreabilidade Código ↔ Especificação (Gráficos)

| Spec | Tela / Módulo | Arquivo de Código | Serviço / Builder |
|------|---------------|-------------------|-------------------|
| `SDD-ANALYTICS-001 §0` | Core Highcharts & Tema | `src/components/charts/highchartsSetup.js`, `HighchartBox.jsx`, `ChartCard.jsx`, `useChartTheme.js` | `src/services/chartDataBuilders.js` |
| `SDD-ANALYTICS-001 §1` | Dashboard Operacional (`/operacao`) | `src/modules/dashboard/pages/index.jsx`, `src/components/dashboard/*Chart.jsx` | `src/services/dashboardService.ts` |
| `SDD-ANALYTICS-001 §2` | Meu Mês (`/`, `/visao-geral`) | `src/pages/MonthlyAnalysis.jsx` | `src/services/monthlyAnalysisService.js` |
| `SDD-ANALYTICS-001 §3` | Gastos por Categoria (`/gastos-categoria`) | `src/pages/CategoryReport.jsx` | `src/services/categoryReportService.js` |
| `SDD-ANALYTICS-001 §4` | Patrimônio (`/patrimonio`) | `src/pages/Wealth.jsx` | `src/services/wealthService.js` |
| `SDD-ANALYTICS-001 §5` | Resultado por Kitnet (`/resultado-kitnets`) | `src/pages/KitnetResult.jsx` | `src/services/kitnetResultService.js` |
| `SDD-ANALYTICS-001 §6` | Consolidado (`/consolidado`) | `src/pages/Consolidated.jsx` | `src/services/segmentConsolidationService.js` |
| `SDD-ANALYTICS-001 §7` | Previsão (`/previsao`) | `src/pages/Forecast.jsx` | `src/services/forecastService.js` |
