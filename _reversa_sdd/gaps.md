# Lacunas e Achados — KitManager Pro

> Gerado pelo **Revisor** em 2026-12-01. Itens que permaneceram sem confirmação (aguardando `questions.md`) e achados da revisão cruzada entre units. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA

## Lacunas que dependem de você (ver `questions.md`)

| # | Lacuna | Units | Pergunta |
|---|--------|-------|----------|
| G-01 | Status `revisado` de compras da Caixa de Entrada fora dos totais | caixa-entrada, cartoes, relatorios | 1 |
| G-02 | Sem ação de UI para mês vago/perdoado (`cancelado`) | recebiveis-pagamentos | 2 |
| G-03 | Conta padrão "Mercado Pago" no pagamento | recebiveis-pagamentos | 3 |
| G-04 | Criação/ativação de perfis | nucleo-dados | 4 |
| G-05 | Policies do Storage não versionadas | nucleo-dados | 5 |
| G-06 | Reajuste anual sem regra de aplicação | imoveis-locacoes | 6 |
| G-07 | E-mail simulado marca `enviada` | notificacoes | 7 |
| G-08 | Escopo de `Expense`/`BankAccount` para KITNET_MANAGER | permissões | 8 |
| G-09 | Janela de contratos com duas configurações | notificacoes, relatorios | 9 |
| G-10 | Entidades legadas `Loan`/`Import` | data-dictionary | 10 |

## Inconsistências cruzadas encontradas no código (confirmadas)

| # | Achado | Evidência | Conf. |
|---|--------|-----------|-------|
| X-01 | Dois classificadores embutidos de categoria (fatura/CSV × webhook) com listas diferentes | `cardStatementImportService.js:10-28` × `nubank-parser.ts:160-170` | 🟢 |
| X-02 | Regra do usuário restrita a um cartão é aplicada a qualquer cartão no webhook (ignora `card_name`) | `nubank-parser.ts:183-196` | 🟢 |
| X-03 | Salário identificado por `context === 'trabalho'` na Caixa de Receitas, mas por `segment` no ledger | `incomeInboxService.js` × `financialClassification.js` | 🟢 |
| X-04 | "Precisa de você" do dashboard filtra só `status !== 'pago'` (inclui `cancelado` ativo) | `dashboardService.ts:33-37` | 🟢 |
| X-05 | Data de pagamento de despesa com dois nomes (`paid_at` no extrato/alertas, `paid_date` no `movementDate`) | `statementService.js:16-24`, `financialClassification.js:13`, `notificationService.js:397` | 🟢 |
| X-06 | Somas em ponto flutuante fora de `money.js` em 6 serviços | ver architecture DT-02 | 🟢 |
| X-07 | RPC e trigger atualizam o mesmo recebível na baixa | ADR-003 | 🟢 |
| X-08 | `receivableRepository.getNextReceiptNumber` (não usado) calcularia recibo diferente do banco | `receivableRepository.js:82-88` | 🟢 |
| X-09 | `ImportBatch` não está na lista de exclusão da RLS (a lista cita `Import`) | migration `records` | 🟢 |
| X-10 | README cita `supabase/migrations/0002_realtime.sql` (hoje `20260708102400_realtime.sql`) | `README.md` | 🟢 |

## Units que deveriam existir? 

Nenhuma unit faltando em relação a `surface.json.modules`. A tela **Exportar** (`src/pages/Reports.jsx`) está coberta só superficialmente em `relatorios-indicadores` (RF-09 🟡).

## Matrizes

- `traceability/code-spec-matrix.md`: 151 de 152 arquivos mapeados (99%); único sem unit: `src/pages/GenericModule.jsx` (código morto) 🟢
- `traceability/spec-impact-matrix.md`: dependências conferidas contra imports reais 🟢
