# Recebíveis e Pagamentos, Tarefas de Implementação

## Pré-requisitos
- [ ] Índices únicos de recebível e recibo
- [ ] Triggers `maintain_payment_balance`, `sync/guard_rent_notification_state`, auditoria

## Tarefas
- [ ] T-01, Tipos e status (`RECEIVABLE_STATUS`, filtros)
  - Origem no legado: `src/modules/receivables/types/receivable.types.js`
  - Critério de pronto: enum inclui `cancelado`
  - Confiança: 🟢
- [ ] T-02, Funções puras de status, saldo, geração do mês, filtros e resumo
  - Origem no legado: `receivableService.js:13-197`
  - Critério de pronto: `receivableService.test.js`, `receivableGeneration.test.js`
  - Confiança: 🟢
- [ ] T-03, Guarda de status na escrita
  - Origem no legado: `receivableRepository.js:13-29`
  - Critério de pronto: `receivableRepository.test.js`
  - Confiança: 🟢
- [ ] T-04, RPC de baixa idempotente com recibo
  - Origem no legado: migration `20260929132748:238-444`
  - Critério de pronto: pgTAP `financial_core_authenticated.sql`
  - Confiança: 🟢
- [ ] T-05, Trigger de saldo e RPC de correção/estorno
  - Origem no legado: migration `20260929132748:37-117`
  - Critério de pronto: pgTAP `financial_operations.sql`
  - Confiança: 🟢
- [ ] T-06, `registerPayment` no cliente (validações, conta, rótulo)
  - Origem no legado: `receivableService.js:234-308`
  - Critério de pronto: testes de resolução de conta
  - Confiança: 🟢
- [ ] T-07, Espelho local `mutateLocalPayment`
  - Origem no legado: `src/services/financialMutations.js:38-86`
  - Critério de pronto: `financialMutations.test.js`
  - Confiança: 🟢
- [ ] T-08, Telas Recebimentos e Pagamentos
  - Origem no legado: `src/modules/receivables/pages/ReceivablesPage.jsx`, `src/pages/Payments.jsx`
  - Critério de pronto: correção exige motivo; estorno pede motivo
  - Confiança: 🟡

## Tarefas de Teste
- [ ] TT-01, Parcial → total
- [ ] TT-02, Excesso recusado
- [ ] TT-03, Replay idempotente e conflito
- [ ] TT-04, Estorno reabre alerta de aluguel
- [ ] TT-05, Recibos sequenciais por ano sem colisão concorrente

## Tarefas de Migração de Dados
- [ ] TM-01, Normalizar status legados (`previsto`, `não alugada`) para o enum (já corrigido em produção segundo commit `8faee6f` 🟡)

## Ordem Sugerida
1. T-01 → T-02 → T-03
2. T-04 → T-05 (banco) e T-07 (local)
3. T-06 → T-08

## Lacunas Pendentes (🔴)
- Conta padrão "Mercado Pago" na RPC
