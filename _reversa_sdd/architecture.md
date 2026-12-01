# Arquitetura — KitManager Pro (Residencial Rocha)

> Gerado pelo **Arquiteto** em 2026-12-01. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA
> Diagramas: `c4-context.md`, `c4-containers.md`, `c4-components.md`, `erd-complete.md`. ADRs em `adrs/`.

## 1. Estilo arquitetural

**SPA "thick client" + BaaS (Supabase)** 🟢:

- Toda a lógica de leitura, agregação e relatórios roda **no navegador**, sobre listas completas carregadas do banco (`repository.list(entity)` traz todos os registros ativos da entidade) 🟢
- Escritas simples vão direto à tabela via PostgREST protegido por RLS; escritas financeiras críticas vão por **RPC plpgsql transacional** e são reforçadas por **triggers** 🟢
- Um único webhook (Edge Function Deno) recebe eventos externos 🟢
- Persistência documental: uma tabela `records` com JSONB por entidade (ADR-001) 🟢

## 2. Camadas no front-end

| Camada | Pastas | Responsabilidade |
|--------|--------|------------------|
| Apresentação | `pages/`, `modules/*/pages`, `components/`, `layouts/` | Telas, formulários (`EntityPage` declarativo), hubs de abas |
| Estado/hooks | `hooks/`, `modules/*/hooks` | Carregar listas, recarregar com `useEntitySync` |
| Domínio (puro) | `services/*.js`, `modules/*/services` | Regras e agregações sem IO (`build*`, `calculate*`) — testadas com Vitest |
| Aplicação/IO | `services/*Service` com `async`, `modules/*/repository` | Orquestram `repository` |
| Persistência | `repository/index.js` → `supabaseDataClient` / `localClient` | Interface única: list/create/update/removeSoft + operações financeiras |

A separação domínio puro × IO é seguida na maior parte dos serviços 🟢; telas grandes (`Expenses.jsx` 686 l., `contracts/pages` 662 l., `CreditCards.jsx` 610 l.) ainda concentram orquestração e algumas regras 🟡.

## 3. Containers (resumo)

| Container | Tecnologia | Papel |
|-----------|------------|-------|
| PWA "Residencial Rocha" | React 18 + Vite + Tailwind, hospedado na Vercel | UI, regras, relatórios |
| Supabase Auth | GoTrue | Login e-mail/senha |
| Supabase PostgREST + Postgres | Postgres 15+ com RLS | `records`, `profiles`, `notifications`, `transactions`, `audit_log`, RPCs/triggers |
| Supabase Realtime | WebSocket | Eventos de `records` para sincronizar telas |
| Supabase Storage | bucket `documents` | PDFs de contratos/vistorias/locatários |
| Edge Function `receive-notification` | Deno | Webhook do MacroDroid |
| localStorage | navegador | Modo local e preferências por dispositivo |

## 4. Integrações externas

| Integração | Direção | Protocolo/formato | Conf. |
|------------|---------|-------------------|-------|
| MacroDroid (Android) → Edge Function | entrada | HTTPS POST JSON `{package, title, text, received_at}` + Bearer | 🟢 |
| Bancos (Nubank, Inter, Itaú, Caixa, Mercado Pago) | indireta | texto de notificação | 🟢 |
| Extrato Nubank | upload | CSV `Data,Valor,Identificador,Descrição` | 🟢 |
| Faturas de cartão (Nubank, Bradescard/Amazon, Santander...) | upload | XLSX/CSV com aliases de coluna | 🟢 |
| WhatsApp | saída | link `https://wa.me/55…?text=` | 🟢 |
| E-mail (Resend) | saída | **não implementado** (simulado) | 🟢 |
| GitHub Actions → Supabase REST | saída | `GET /rest/v1/records` keep-alive | 🟢 |
| Vercel | deploy | push em `main` | 🟡 |

## 5. ERD resumido (detalhe em `erd-complete.md`)

```mermaid
erDiagram
  KITNET ||--o{ CONTRACT : "aluga"
  TENANT ||--o{ CONTRACT : "assina"
  CONTRACT ||--o{ RECEIVABLE : "gera carnê"
  RECEIVABLE ||--o{ PAYMENT : "é baixado por"
  BANK_ACCOUNT ||--o{ PAYMENT : "recebe"
  KITNET ||--o{ EXPENSE : "custo de"
  CREDIT_CARD ||--o{ PERSONAL_INCOME : "compras (card_name)"
  NOTIFICATIONS_TBL ||--|| TRANSACTIONS_TBL : "origina"
  TRANSACTIONS_TBL ||--o| PERSONAL_INCOME : "confirmada como"
  WEALTH_ASSET ||--o{ WEALTH_VALUATION : "posições"
```

## 6. Qualidades e decisões transversais

| Atributo | Como é atendido | Conf. |
|----------|-----------------|-------|
| Integridade financeira | RPC transacional, locks, idempotência, triggers, índices únicos parciais | 🟢 |
| Auditoria | `audit_log` para Payment/Receivable/Contract/Expense (campos sensíveis omitidos) | 🟢 |
| Segurança | RLS por papel, grants por coluna, anon sem privilégios, DELETE físico bloqueado | 🟢 |
| Recuperação | Backup v2 com PDFs + restauração com controle de revisão | 🟢 |
| Disponibilidade | Plano gratuito + keep-alive | 🟢 |
| Desempenho | Lazy loading por tela; listas completas paginadas por 500 | 🟢 / 🟡 (cresce linearmente com os dados) |
| Sincronização multi-dispositivo | Realtime + recarga em foco; *last write wins* em updates genéricos | 🟢 / 🟡 |
| Fuso horário | Datas locais no front; `America/Sao_Paulo` na RPC da caixa | 🟢 |

## 7. Dívidas técnicas

| # | Dívida | Evidência | Impacto | Conf. |
|---|--------|-----------|---------|-------|
| DT-01 | Status `revisado` gravado pela RPC da caixa de entrada não é reconhecido pelos relatórios (fora do ledger, fora da prévia de revisão, aparece como pendente no Extrato) | RPC `20260717010849:46-60` × `financialClassification.js:12`, `monthlyAnalysisService.js:58` | Gastos no cartão capturados por notificação somem do resultado até a fatura ser importada | 🔴 (confirmar intenção) |
| DT-02 | Agregações com `Number` em ponto flutuante em vários serviços, apesar de `money.js` | `forecastService`, `cardInvoiceService`, `cardBalanceService`, `dashboardService`, `cashReconciliationService`, `extraIncomeService` | Centavos de diferença em totais | 🟢 |
| DT-03 | Duas chaves de preferência para janela de contratos: `@kitmanager/settings` (Settings/Dashboard/Recebimentos) e `@kitmanager/notification-settings` (Central) | `Settings.jsx:9`, `dashboardService.ts:15`, `notificationService.js:14` | Configurar numa tela não afeta a outra | 🟢 |
| DT-04 | "Precisa de você" do dashboard inclui recebíveis `cancelado` ativos (filtra só `!== 'pago'`) | `dashboardService.ts:33-37` | Vacância aparece como cobrança | 🟢 |
| DT-05 | Lógica duplicada JS×SQL (pagamento, rescisão, ciclo da fatura, alertas de aluguel) | `financialMutations.js`, `localClient.js`, migrations | Divergência silenciosa | 🟢 |
| DT-06 | RPC e trigger atualizam o mesmo recebível na baixa | `register_receivable_payment` + `maintain_payment_balance` | Redundância; risco se uma mudar | 🟢 |
| DT-07 | Código morto (Tenants.jsx, modules/tenants, GenericModule.jsx, OverdueAlert.jsx, cashflowService.js, métodos `list*`/`getNextReceiptNumber`) | Scout | Confusão de manutenção | 🟢 |
| DT-08 | Dados pessoais e nomes de contas fixos no código/migrations | `Sidebar.jsx:102`, `20260716022644`, aliases Santander, padrão "Mercado Pago" | Instalação única; difícil reaproveitar | 🟢 |
| DT-09 | Envio de e-mail simulado marca notificação como `enviada` | `notificationDeliveryService.js` | Falsa sensação de envio | 🟢 |
| DT-10 | `update` genérico é read-merge-write sem controle de versão | `supabaseDataClient.js:97-123` | Edições simultâneas se sobrescrevem | 🟢 |
| DT-11 | Leitura de listas completas para cada tela/relatório | `repository.list` | Custo cresce com o histórico | 🟡 |
| DT-12 | Dois lockfiles (pnpm e npm); CI usa npm | `package.json`, workflows | Versões divergentes | 🟢 |
| DT-13 | Policies do bucket `documents` não versionadas | migrations | Banco não 100% reproduzível | 🔴 |
| DT-14 | `README` cita `0002_realtime.sql` (renomeada) e "Entidades mapeadas" desatualizadas | `README.md` | Documentação defasada | 🟢 |
| DT-15 | Telas grandes sem teste (Expenses, CreditCards, EntityPage, Contratos) | contagem de testes | Regressões de UI | 🟡 |
