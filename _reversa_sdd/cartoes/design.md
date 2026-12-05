# Cartões de Crédito, Design Técnico

## Interface

| Símbolo | Assinatura | Retorno | Observação |
|---------|-----------|---------|------------|
| `invoiceForPurchase` | `({card, purchaseDate})` | `{month, dueDate, closingDate}` \| null | espelho SQL |
| `invoicePeriod` / `describeInvoice` | `({card, month})` | período / texto | — |
| `findCardByName` | `(cards, name)` | card \| null | exato, depois "contém" |
| `parseStatementFile` / `parseStatementRows` | `(file|rows, {defaultCardName})` | linhas com `source_index`, `purchase_date`, `value`, `installment_*`, `refunded?` | — |
| `buildInstallmentPreview` | `({transactions, statementMonth, dueDay, defaultCardName, existingTransactions, kitnets, rules})` | linhas `card_transaction` com `duplicate`, `supersedes_*` | — |
| `matchStatementAgainstNotifications` | `({transactions, existing})` | `Map<source_index, row>` | 1-a-1 |
| `buildCardInvoices` / `buildCardInvoiceSummary` / `selectInvoiceItems` | — | faturas/totais | — |
| `buildCardBalances` | `({personal, upToMonth})` | `{cards[], totalCharged, totalPaid, totalBalance}` | — |
| `applyRules` / `planRuleUpdates` | `(rules, tx|txs)` | ações / updates | puras |

## Fluxo Principal — importação
1. Usuário escolhe cartão cadastrado (vencimento vem do cadastro), mês e arquivo (`CreditCards.jsx:244-262`).
2. `parseStatementFile` → linhas; `buildInstallmentPreview` → prévia com classificação, dedupe e substituições.
3. Usuário ajusta categoria/segmento/vínculo e desmarca linhas.
4. Cria `ImportBatch`; cria `PersonalIncome` para as selecionadas (sem campos `supersedes_*`).
5. Atualiza notificações substituídas para `status: ignorar`.

## Fluxos Alternativos
- **Sem ciclo:** `describeInvoice` pede para cadastrar fechamento/vencimento.
- **Data ambígua dd/mm × mm/dd:** assume dia primeiro, salvo se o 2º número > 12.
- **Parcela malformada "5/3":** total ajustado para 5.

## Dependências
- `caixa-entrada-financeira` (compras com `source_notification_id`)
- `despesas` (faturas exibidas na tela Despesas, pagamento de fatura)
- `relatorios-indicadores` (card_transaction confirmado entra no ledger)

## Decisões de Design Identificadas

| Decisão | Evidência no código | Confiança |
|---------|---------------------|-----------|
| Fatura identificada pelo mês de vencimento | `cardCycleService.js:86-91` | 🟢 |
| Estorno não some: entra `ignorar` | `cardStatementImportService.js:425-430` | 🟢 |
| Chave estável sem descrição de parcela | `:261-284` | 🟢 |
| Notificação é aposentada, não apagada | `CreditCards.jsx:348-356` | 🟢 |

## Estado Interno
Status de `card_transaction`: `revisar` → (`pago`🟡) / `ignorar`; `revisado` quando vem da caixa de entrada 🔴.

## Observabilidade
`ImportBatch` registra cada importação 🟡.

## Riscos e Lacunas
- 🔴 Compras com status `revisado` (caixa de entrada) e `revisar` ficam fora do resultado — confirmar quando uma compra de cartão é considerada "confirmada".
- 🟡 Vínculo compra↔cartão é pelo nome textual.
- 🟡 Alias Santander fixo no código.
