# Code/Spec Matrix — KitManager Pro

> Redator · 2026-12-01. Cada arquivo de código (sem testes) e a unit que o especifica. 🟢 coberto · 🟡 coberto parcialmente / código morto · n/a sem unit.

| Arquivo do legado | Unit correspondente | Cobertura |
|---------|---------------------|-----------|
| `src/app/App.jsx` | `nucleo-dados/` | 🟢 |
| `src/app/providers/AppProviders.jsx` | `nucleo-dados/` | 🟢 |
| `src/app/providers/AuthProvider.jsx` | `nucleo-dados/` | 🟢 |
| `src/app/routes/AppRoutes.jsx` | `nucleo-dados/` | 🟢 |
| `src/components/ScrollToTop.jsx` | `nucleo-dados/` | 🟢 |
| `src/components/dashboard/ActionCenter.jsx` | `relatorios-indicadores/` | 🟢 |
| `src/components/dashboard/ExpenseChart.jsx` | `relatorios-indicadores/` | 🟢 |
| `src/components/dashboard/MetricCard.jsx` | `relatorios-indicadores/` | 🟢 |
| `src/components/dashboard/OccupancyChart.jsx` | `relatorios-indicadores/` | 🟢 |
| `src/components/dashboard/OverdueAlert.jsx` | `relatorios-indicadores/` | 🟡 (código morto) |
| `src/components/dashboard/ProfitChart.jsx` | `relatorios-indicadores/` | 🟢 |
| `src/components/dashboard/RevenueChart.jsx` | `relatorios-indicadores/` | 🟢 |
| `src/components/financial/MovementDetails.jsx` | `relatorios-indicadores/` | 🟢 |
| `src/components/financial/ReportFilters.jsx` | `relatorios-indicadores/` | 🟢 |
| `src/components/ui/EntityPage.jsx` | `nucleo-dados/` | 🟢 |
| `src/components/ui/HubLayout.jsx` | `relatorios-indicadores/` | 🟢 |
| `src/components/ui/ModalShell.jsx` | `nucleo-dados/` | 🟢 |
| `src/components/ui/MonthChips.jsx` | `relatorios-indicadores/` | 🟢 |
| `src/components/ui/PageHeader.jsx` | `nucleo-dados/` | 🟢 |
| `src/components/ui/StatePanel.jsx` | `nucleo-dados/` | 🟢 |
| `src/components/ui/toaster.jsx` | `nucleo-dados/` | 🟢 |
| `src/data/mockData.js` | `nucleo-dados/` | 🟢 |
| `src/hooks/useDashboard.ts` | `relatorios-indicadores/` | 🟢 |
| `src/hooks/useEntitySync.js` | `nucleo-dados/` | 🟢 |
| `src/hooks/useFinancialData.js` | `relatorios-indicadores/` | 🟢 |
| `src/hooks/useReportFilters.js` | `relatorios-indicadores/` | 🟢 |
| `src/index.css` | `nucleo-dados/` | 🟢 |
| `src/layouts/AppLayout.jsx` | `nucleo-dados/` | 🟢 |
| `src/layouts/Sidebar.jsx` | `nucleo-dados/` | 🟢 |
| `src/main.jsx` | `nucleo-dados/` | 🟢 |
| `src/modules/contracts/pages/index.jsx` | `imoveis-locacoes/` | 🟢 |
| `src/modules/contracts/services/contractService.js` | `imoveis-locacoes/` | 🟢 |
| `src/modules/dashboard/pages/index.jsx` | `relatorios-indicadores/` | 🟢 |
| `src/modules/kitnets/pages/index.jsx` | `imoveis-locacoes/` | 🟢 |
| `src/modules/notifications/components/DailyInbox.jsx` | `notificacoes/` | 🟢 |
| `src/modules/notifications/components/NotificationActionDialog.jsx` | `notificacoes/` | 🟢 |
| `src/modules/notifications/components/NotificationCard.jsx` | `notificacoes/` | 🟢 |
| `src/modules/notifications/components/NotificationSettings.jsx` | `notificacoes/` | 🟢 |
| `src/modules/notifications/pages/NotificationsPage.jsx` | `notificacoes/` | 🟢 |
| `src/modules/notifications/services/notificationDeliveryService.js` | `notificacoes/` | 🟢 |
| `src/modules/notifications/services/notificationService.js` | `notificacoes/` | 🟢 |
| `src/modules/notifications/types/notification.types.js` | `notificacoes/` | 🟢 |
| `src/modules/receivables/components/ReceivableCard.jsx` | `recebiveis-pagamentos/` | 🟢 |
| `src/modules/receivables/components/ReceivableFilters.jsx` | `recebiveis-pagamentos/` | 🟢 |
| `src/modules/receivables/components/ReceivableForm.jsx` | `recebiveis-pagamentos/` | 🟢 |
| `src/modules/receivables/components/ReceivableHistoryDialog.jsx` | `recebiveis-pagamentos/` | 🟢 |
| `src/modules/receivables/components/ReceivableSummary.jsx` | `recebiveis-pagamentos/` | 🟢 |
| `src/modules/receivables/components/ReceivableTable.jsx` | `recebiveis-pagamentos/` | 🟢 |
| `src/modules/receivables/components/ReceivePaymentDialog.jsx` | `recebiveis-pagamentos/` | 🟢 |
| `src/modules/receivables/hooks/useReceivables.js` | `recebiveis-pagamentos/` | 🟢 |
| `src/modules/receivables/pages/ReceivablesPage.jsx` | `recebiveis-pagamentos/` | 🟢 |
| `src/modules/receivables/repository/receivableRepository.js` | `recebiveis-pagamentos/` | 🟢 |
| `src/modules/receivables/services/extraIncomeService.js` | `receitas-financas-pessoais/` | 🟢 |
| `src/modules/receivables/services/receivableService.js` | `recebiveis-pagamentos/` | 🟢 |
| `src/modules/receivables/types/receivable.types.js` | `recebiveis-pagamentos/` | 🟢 |
| `src/modules/tenants/pages/index.jsx` | `imoveis-locacoes/` | 🟡 (código morto) |
| `src/pages/CashReconciliation.jsx` | `relatorios-indicadores/` | 🟢 |
| `src/pages/CategoryReport.jsx` | `relatorios-indicadores/` | 🟢 |
| `src/pages/ClassificationRules.jsx` | `cartoes/` | 🟢 |
| `src/pages/ComplementaryProjects.jsx` | `receitas-financas-pessoais/` | 🟢 |
| `src/pages/Consolidated.jsx` | `relatorios-indicadores/` | 🟢 |
| `src/pages/ConstructionPage.jsx` | `imoveis-locacoes/` | 🟢 |
| `src/pages/CreditCards.jsx` | `cartoes/` | 🟢 |
| `src/pages/Documents.jsx` | `imoveis-locacoes/` | 🟢 |
| `src/pages/Expenses.jsx` | `despesas/` | 🟢 |
| `src/pages/ExpertReports.jsx` | `receitas-financas-pessoais/` | 🟢 |
| `src/pages/FinancialInbox.jsx` | `caixa-entrada-financeira/` | 🟢 |
| `src/pages/FinancialOverview.jsx` | `relatorios-indicadores/` | 🟢 |
| `src/pages/Forecast.jsx` | `relatorios-indicadores/` | 🟢 |
| `src/pages/GenericModule.jsx` | — | 🟡 (código morto) |
| `src/pages/Income.jsx` | `receitas-financas-pessoais/` | 🟢 |
| `src/pages/KitnetResult.jsx` | `relatorios-indicadores/` | 🟢 |
| `src/pages/LoginPage.jsx` | `nucleo-dados/` | 🟢 |
| `src/pages/MonthlyAnalysis.jsx` | `relatorios-indicadores/` | 🟢 |
| `src/pages/Payments.jsx` | `recebiveis-pagamentos/` | 🟢 |
| `src/pages/PersonalFinances.jsx` | `receitas-financas-pessoais/` | 🟢 |
| `src/pages/Reports.jsx` | `relatorios-indicadores/` | 🟢 |
| `src/pages/Settings.jsx` | `nucleo-dados/` | 🟢 |
| `src/pages/Statement.jsx` | `relatorios-indicadores/` | 🟢 |
| `src/pages/Tenants.jsx` | `imoveis-locacoes/` | 🟡 (código morto) |
| `src/pages/Wealth.jsx` | `patrimonio/` | 🟢 |
| `src/pages/expenses/AddExpenseModal.jsx` | `despesas/` | 🟢 |
| `src/pages/income/AddIncomeModal.jsx` | `receitas-financas-pessoais/` | 🟢 |
| `src/pwa/registerServiceWorker.js` | `nucleo-dados/` | 🟢 |
| `src/repository/dashboardRepository.ts` | `relatorios-indicadores/` | 🟢 |
| `src/repository/index.js` | `nucleo-dados/` | 🟢 |
| `src/services/backupValidation.js` | `nucleo-dados/` | 🟢 |
| `src/services/bankStatementImportService.js` | `caixa-entrada-financeira/` | 🟢 |
| `src/services/cardBalanceService.js` | `cartoes/` | 🟢 |
| `src/services/cardCycleService.js` | `cartoes/` | 🟢 |
| `src/services/cardInvoiceService.js` | `cartoes/` | 🟢 |
| `src/services/cardStatementImportService.js` | `cartoes/` | 🟢 |
| `src/services/cashReconciliationService.js` | `relatorios-indicadores/` | 🟢 |
| `src/services/cashflowService.js` | `relatorios-indicadores/` | 🟡 (código morto) |
| `src/services/categoryCatalog.js` | `despesas/` | 🟢 |
| `src/services/categoryReportService.js` | `relatorios-indicadores/` | 🟢 |
| `src/services/classificationRuleService.js` | `cartoes/` | 🟢 |
| `src/services/dashboardService.ts` | `relatorios-indicadores/` | 🟢 |
| `src/services/dateUtils.js` | `nucleo-dados/` | 🟢 |
| `src/services/duplicateCheckService.js` | `despesas/` | 🟢 |
| `src/services/financialClassification.js` | `relatorios-indicadores/` | 🟢 |
| `src/services/financialInboxService.js` | `caixa-entrada-financeira/` | 🟢 |
| `src/services/financialLedger.js` | `relatorios-indicadores/` | 🟢 |
| `src/services/financialMutations.js` | `recebiveis-pagamentos/` | 🟢 |
| `src/services/financialService.ts` | `relatorios-indicadores/` | 🟢 |
| `src/services/forecastService.js` | `relatorios-indicadores/` | 🟢 |
| `src/services/incomeInboxService.js` | `receitas-financas-pessoais/` | 🟢 |
| `src/services/kitnetResultService.js` | `relatorios-indicadores/` | 🟢 |
| `src/services/localClient.js` | `nucleo-dados/` | 🟢 |
| `src/services/money.js` | `nucleo-dados/` | 🟢 |
| `src/services/monthlyAnalysisService.js` | `relatorios-indicadores/` | 🟢 |
| `src/services/notificationPurchaseMatchService.js` | `cartoes/` | 🟢 |
| `src/services/paymentClassifier.js` | `relatorios-indicadores/` | 🟢 |
| `src/services/paymentMethodFixService.js` | `despesas/` | 🟢 |
| `src/services/personalMovementClassifier.js` | `relatorios-indicadores/` | 🟢 |
| `src/services/realtimeSync.js` | `nucleo-dados/` | 🟢 |
| `src/services/recurringExpenseService.js` | `despesas/` | 🟢 |
| `src/services/recurringIncomeService.js` | `receitas-financas-pessoais/` | 🟢 |
| `src/services/remoteBackupService.js` | `nucleo-dados/` | 🟢 |
| `src/services/rentalDocumentService.js` | `imoveis-locacoes/` | 🟢 |
| `src/services/segmentConsolidationService.js` | `relatorios-indicadores/` | 🟢 |
| `src/services/statementService.js` | `relatorios-indicadores/` | 🟢 |
| `src/services/supabaseClient.js` | `nucleo-dados/` | 🟢 |
| `src/services/supabaseDataClient.js` | `nucleo-dados/` | 🟢 |
| `src/services/wealthService.js` | `patrimonio/` | 🟢 |
| `src/services/whatsappService.js` | `notificacoes/` | 🟢 |
| `src/styles/animations.css` | `nucleo-dados/` | 🟢 |
| `src/styles/globals.css` | `nucleo-dados/` | 🟢 |
| `src/styles/scrollbar.css` | `nucleo-dados/` | 🟢 |
| `src/styles/theme.css` | `nucleo-dados/` | 🟢 |
| `src/styles/variables.css` | `nucleo-dados/` | 🟢 |
| `supabase/functions/receive-notification/index.ts` | `caixa-entrada-financeira/` | 🟢 |
| `supabase/functions/receive-notification/nubank-parser.ts` | `caixa-entrada-financeira/` | 🟢 |
| `supabase/migrations/20260708090000_application_foundation.sql` | `nucleo-dados/` | 🟢 |
| `supabase/migrations/20260708102302_records.sql` | `nucleo-dados/` | 🟢 |
| `supabase/migrations/20260708102400_realtime.sql` | `nucleo-dados/` | 🟢 |
| `supabase/migrations/20260708102500_security_hardening.sql` | `nucleo-dados/` | 🟢 |
| `supabase/migrations/20260713014942_receivable_integrity.sql` | `recebiveis-pagamentos/` | 🟢 |
| `supabase/migrations/20260713024420_financial_core_hardening.sql` | `nucleo-dados/` | 🟢 |
| `supabase/migrations/20260715003806_financial_notification_inbox.sql` | `caixa-entrada-financeira/` | 🟢 |
| `supabase/migrations/20260715004111_financial_inbox_confirm_fix.sql` | `caixa-entrada-financeira/` | 🟢 |
| `supabase/migrations/20260715013755_financial_inbox_boleto.sql` | `caixa-entrada-financeira/` | 🟢 |
| `supabase/migrations/20260715015308_internal_transfer_reconciliation.sql` | `caixa-entrada-financeira/` | 🟢 |
| `supabase/migrations/20260716022644_bank_notification_accounts.sql` | `caixa-entrada-financeira/` | 🟢 |
| `supabase/migrations/20260717010725_card_invoice_due_date_helper.sql` | `cartoes/` | 🟢 |
| `supabase/migrations/20260717010803_notification_purchase_uses_invoice_month.sql` | `caixa-entrada-financeira/` | 🟢 |
| `supabase/migrations/20260717010818_fix_card_name_fallback_on_confirm.sql` | `cartoes/` | 🟢 |
| `supabase/migrations/20260717010849_confirm_uses_card_display_name.sql` | `caixa-entrada-financeira/` | 🟢 |
| `supabase/migrations/20260812132029_revoke_anon_records_privileges.sql` | `nucleo-dados/` | 🟢 |
| `supabase/migrations/20260820112443_reconcile_data_api_privileges.sql` | `nucleo-dados/` | 🟢 |
| `supabase/migrations/20260929132748_financial_operations_and_recovery.sql` | `recebiveis-pagamentos/` | 🟢 |
| `supabase/migrations/20260929132757_wealth_positions_security.sql` | `patrimonio/` | 🟢 |

**Cobertura:** 151/152 arquivos mapeados (99%).

## Sem unit (candidatos a análise)

- `src/pages/GenericModule.jsx`
