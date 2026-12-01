# Caixa de Entrada Financeira, Design Técnico

## Interface
Ver `contracts.md` (webhook e RPCs).

| Símbolo | Assinatura | Retorno |
|---------|-----------|---------|
| `financialInboxService.list` | `()` | `{transactions, unrecognized}` |
| `financialInboxService.confirm` | `(transactionId, {transactionType, category, costCenter, bankAccountId, destinationBankAccountId, creditCardId, dueDate})` | jsonb |
| `financialInboxService.unpair` / `ignore` / `ignoreNotification` | `(id)` | jsonb / void |
| `bankStatementImportService.import` | `({file, bankAccountId, provider='nubank'})` | `{totalRows, imported, duplicates, ignored}` |
| `parseNubankStatementCsv`, `excludeReversedPix`, `classifyStatementRow`, `buildStatementImportPlan` | puras | — |

## Fluxo Principal — webhook
1. Valida método e token (`index.ts:37-44`).
2. Lê `package`, `title`, `text`, `received_at`; exige pacote e conteúdo.
3. Busca dono ADMIN; calcula `dedupe_key`; interpreta.
4. Ignora irrelevante; retorna duplicata; grava `notifications`.
5. Se reconhecida: regras do usuário → sugestão; conta primária do provedor; grava `transactions`; atualiza `notifications.target_id`.
6. Para Pix, procura contraparte ±15 min e agrupa.

## Fluxo Principal — CSV
1. Lê texto, interpreta linhas, cancela pares Pix+estorno.
2. Classifica cada linha; monta plano com `dedupeKey`.
3. Filtra chaves existentes; para cada item grava notification (`source csv_import`) + transaction.

## Fluxos Alternativos
- **Sem Supabase:** lista vazia; importação/ações lançam erro.
- **Falha ao gravar transação (webhook):** notificação marcada `erro/transaction_error`, HTTP 500.
- **CSV com sessão expirada:** erro "Sessão expirada".

## Dependências
- `cartoes` (`card_invoice_due_date`, nome do cartão, casamento posterior com a fatura)
- `relatorios-indicadores` (lançamentos confirmados)
- `classificationRuleService` (regras compartilhadas)

## Decisões de Design Identificadas

| Decisão | Evidência no código | Confiança |
|---------|---------------------|-----------|
| Confirmação humana antes de virar lançamento | RPCs | 🟢 |
| Dono = primeiro ADMIN ativo (instalação única) | `index.ts:68-76` | 🟢 |
| CSV reaproveita a mesma fila e telas | `bankStatementImportService.js:1-10` | 🟢 |
| Emissor de cartão identificado pela contraparte, não pela descrição inteira | `:85-104` | 🟢 |

## Estado Interno
`transactions.status`: pending → confirmed/ignored; `notifications.status`: pendente → confirmada/ignorada/erro.

## Observabilidade
Respostas JSON do webhook trazem `parsed`, `duplicate`, `internal_transfer_matched` 🟢; não há log estruturado além do padrão do Supabase 🟡.

## Riscos e Lacunas
- 🔴 Status `revisado` para compras confirmadas não é reconhecido pelos relatórios.
- 🟡 Parser depende do texto das notificações (mudança de layout do banco quebra a captura).
- 🟡 Existem **dois** classificadores embutidos diferentes (fatura e extrato CSV usam `classifyTransaction`; o webhook usa `BUILT_IN_RULES` do parser, com outra lista) — a mesma descrição pode receber categorias diferentes conforme a origem.
- 🟡 Pareamento escolhe a contraparte mais recente quando há várias candidatas.
- 🟡 Confirmação de `pix_sent` cria `PersonalIncome expense` mesmo quando é custo das kitnets (segmento resolve, mas não cria `Expense`).
