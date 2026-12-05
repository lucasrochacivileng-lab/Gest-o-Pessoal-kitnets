# Receitas e Finanças Pessoais, Design Técnico

## Interface

| Símbolo | Assinatura | Retorno |
|---------|-----------|---------|
| `buildRecurringIncomes` | `(incomes, competence)` | payloads |
| `lastBusinessDayOf` | `(competence)` | dia |
| `recurringIncomeService.generateForCompetence` | `(competence)` | `{created}` |
| `buildIncomeInbox` | `({payments, receivables, contracts, kitnets, tenants, projects, expertReports, personal, month})` | `{rows, summary:{received, previsto, total}}` |
| `buildExtraIncomeRows` / `buildExtraIncomeSummary` / `incomeDate` | — | — |

## Fluxo Principal — tela Receitas
1. Carrega entidades e monta `buildIncomeInbox` do mês.
2. "Marcar recebido": PersonalIncome ⇒ `status recebido`; perícia/projeto ⇒ `status recebido` + `received_date`; aluguel ⇒ diálogo de baixa (`registerPayment`) (`Income.jsx:66-78`).

## Fluxos Alternativos
- Renda pessoal com `status` `revisar`/`ignorar` não aparece.
- Recebível cancelado não aparece como previsto.

## Dependências
- `recebiveis-pagamentos` (baixa e geração)
- `relatorios-indicadores` (consome os confirmados)

## Decisões de Design Identificadas

| Decisão | Evidência no código | Confiança |
|---------|---------------------|-----------|
| Caixa de receitas é só leitura sobre fontes existentes (sem entidade nova) | `incomeInboxService.js:1-5` | 🟢 |
| Salário no último dia útil | `recurringIncomeService.js:5-8` | 🟢 |

## Estado Interno
`PersonalIncome.status` e `ExpertReport/ComplementaryProject.status`.

## Observabilidade
Nenhuma específica.

## Riscos e Lacunas
- 🟡 Feriados não são considerados no "último dia útil".
- 🟡 `incomeInboxService` usa `row.context === 'trabalho'` para salário, enquanto o ledger usa `segment` — registros só com `segment` podem ser rotulados como "pessoal" na caixa de receitas.
- 🟡 `extraIncomeService` soma com `Number` (sem centavos).
