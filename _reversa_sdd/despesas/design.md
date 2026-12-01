# Despesas, Design Técnico

## Interface

| Símbolo | Assinatura | Retorno | Observação |
|---------|-----------|---------|------------|
| `buildRecurringExpenses` | `(expenses, competence)` | payloads | pura |
| `recurringExpenseService.generateForCompetence` | `(competence)` | `{created}` | — |
| `findExpenseDuplicateOf` | `(candidate, existing)` | Expense \| null | usado pelo EntityPage ao criar |
| `findAllDuplicates` | `({expenses, personal})` | grupos `{reason, items, origin}` | varredura |
| `classifyExpensePaymentMethod` / `applyPaymentMethodFix` | — | `'boleto'|'pix'|null` / contagem | correção |
| `EXPENSE_CATEGORY_OPTIONS`, `CATEGORY_LABELS` | — | — | catálogo único |

## Fluxo Principal
1. Usuário abre `/despesas` (ou "Lançar → Adicionar despesa").
2. EntityPage monta o formulário de `fields` com vínculos condicionais (`Expenses.jsx:39-80`).
3. Ao criar: piso zero, limpeza de campos escondidos, checagem de duplicidade.
4. `repository.create('Expense', ...)`; auditoria no banco.
5. Painéis (forma de pagamento, categoria, segmento, faturas) recalculam a partir das linhas recebidas via `onRowsChange`.

## Fluxos Alternativos
- **Pessoal:** `PersonalIncome {type:'expense'}`.
- **Pagamento de fatura:** `PersonalIncome {type:'card_payment', card_name, value=saldo}`.
- **Recorrentes:** botão "Gerar" com seletor de mês.

## Dependências
- `cartoes` (`buildCardInvoices`, saldo do cartão)
- `relatorios-indicadores` (consome Expense `pago`)
- `notificacoes` (`expense_due`)

## Decisões de Design Identificadas

| Decisão | Evidência no código | Confiança |
|---------|---------------------|-----------|
| Kitnet na chave de recorrência | `recurringExpenseService.js:3-11` | 🟢 |
| Tolerância de 2% para duplicidade por descrição | `duplicateCheckService.js:22-36` | 🟢 |
| Data exibida no extrato usa `paid_at` quando no mesmo mês | `statementService.js:16-24` | 🟢 |

## Estado Interno
Status `pendente` → `pago` (manual ou via confirmação de alerta, que grava `paid_at`).

## Observabilidade
`audit_log` (Expense) 🟢.

## Riscos e Lacunas
- 🟡 `payment_method` legado em texto livre ainda existe em registros antigos.
- 🟡 `paid_at` × `paid_date`: dois nomes para a data de pagamento (`movementDate` usa `paid_date`, extrato usa `paid_at`).
