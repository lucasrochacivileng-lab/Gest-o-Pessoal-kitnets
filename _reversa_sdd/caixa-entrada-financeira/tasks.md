# Caixa de Entrada Financeira, Tarefas de Implementação

## Pré-requisitos
- [ ] Tabelas `notifications` (colunas da caixa) e `transactions`
- [ ] Segredo do webhook (gerar token e gravar seu sha256)
- [ ] Contas bancárias com `notification_provider`

## Tarefas
- [ ] T-01, Parser por banco + sugestão por regras
  - Origem no legado: `supabase/functions/receive-notification/nubank-parser.ts`
  - Critério de pronto: `nubank-parser.test.ts`
  - Confiança: 🟢
- [ ] T-02, Edge Function (auth, dedupe, gravação, pareamento)
  - Origem no legado: `supabase/functions/receive-notification/index.ts`
  - Critério de pronto: respostas da tabela de contratos
  - Confiança: 🟢
- [ ] T-03, RPCs de confirmação, transferência, desfazer e ignorar
  - Origem no legado: migrations `20260715015308`, `20260717010849`
  - Critério de pronto: confirmação idempotente
  - Confiança: 🟢
- [ ] T-04, Importação CSV Nubank
  - Origem no legado: `src/services/bankStatementImportService.js`
  - Critério de pronto: `bankStatementImportService.test.js`
  - Confiança: 🟢
- [ ] T-05, Tela Caixa de Entrada
  - Origem no legado: `src/pages/FinancialInbox.jsx`
  - Critério de pronto: confirmar/ignorar/desfazer/importar
  - Confiança: 🟡

## Tarefas de Teste
- [ ] TT-01, Pareamento ±15 min entre bancos diferentes
- [ ] TT-02, Pix estornado no CSV não entra
- [ ] TT-03, Pix para "BANCO SANTANDER" (emissor) é pulado; Pix para pessoa com banco Santander não

## Ordem Sugerida
T-01 → T-02 → T-03 → T-04 → T-05

## Lacunas Pendentes (🔴)
- Status final de compras confirmadas (`revisado`) e sua contagem nos relatórios
