# Relatórios e Indicadores, Tarefas de Implementação

## Pré-requisitos
- [ ] Vocabulário fechado de `type`/`status` das entidades financeiras

## Tarefas
- [ ] T-01, Classificadores (aluguel, gasto, transferência, saída do banco, segmento, data)
  - Origem no legado: `paymentClassifier.js`, `personalMovementClassifier.js`, `financialClassification.js`
  - Critério de pronto: `paymentClassifier.test.js`, `personalMovementClassifier.test.js`
  - Confiança: 🟢
- [ ] T-02, Ledger único
  - Origem no legado: `src/services/financialLedger.js`
  - Critério de pronto: `financialService.test.js`, `dashboardService.test.js`
  - Confiança: 🟢
- [ ] T-03, Meu mês
  - Origem no legado: `monthlyAnalysisService.js`, `src/pages/MonthlyAnalysis.jsx`
  - Critério de pronto: `monthlyAnalysisService.test.js`
  - Confiança: 🟢
- [ ] T-04, Consolidado, por kitnet, categorias
  - Origem no legado: serviços homônimos
  - Critério de pronto: testes homônimos
  - Confiança: 🟢
- [ ] T-05, Previsão
  - Origem no legado: `forecastService.js`
  - Critério de pronto: `forecastService.test.js`
  - Confiança: 🟢
- [ ] T-06, Extrato e duplicidades
  - Origem no legado: `statementService.js`, `src/pages/Statement.jsx`
  - Critério de pronto: `statementService.test.js`
  - Confiança: 🟢
- [ ] T-07, Conciliação de caixa
  - Origem no legado: `cashReconciliationService.js`, `src/pages/CashReconciliation.jsx`
  - Critério de pronto: `cashReconciliationService.test.js`
  - Confiança: 🟢
- [ ] T-08, Dashboard operacional
  - Origem no legado: `dashboardService.ts`, `src/modules/dashboard/pages/index.jsx`
  - Critério de pronto: `dashboardService.test.js`, `dashboardService.monthScope.test.js`
  - Confiança: 🟢
- [ ] T-09, Hubs e filtros persistentes
  - Origem no legado: `AppRoutes.jsx`, `HubLayout.jsx`, `useReportFilters.js`
  - Critério de pronto: URL com `?month=2026-05&segment=kitnets` abre filtrado
  - Confiança: 🟢

## Tarefas de Teste
- [ ] TT-01, Pagamento de fatura não aparece em gastos
- [ ] TT-02, Comparação parcial do mês corrente
- [ ] TT-03, Recebível cancelado fora da previsão

## Ordem Sugerida
T-01 → T-02 → T-03/T-04 → T-05..T-08 → T-09

## Lacunas Pendentes (🔴)
- Tratamento de `revisado` no ledger
