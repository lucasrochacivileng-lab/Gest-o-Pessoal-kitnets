# Imóveis e Locações, Design Técnico

## Interface

| Símbolo | Assinatura | Retorno | Observação |
|---------|-----------|---------|------------|
| `contractService.createRental` | `({tenant?, tenantId?, contract})` | `{tenant, contract, receivables[]}` | sequência de escritas (não transacional) |
| `contractService.terminateContract` | `(contract, {exitDate, launchFine})` | `{canceledReceivables, fine, fineReceivable}` | via `repository.terminateContract` |
| `calculateBreakFine` | `(contract, exitDate)` | `{fine, baseFine, fineMonths, totalDays, remainingDays}` | pura |
| `listCompetences` | `(start, end)` | `string[]` | pura |
| `generateScheduleForContract` | `(contract)` | `Receivable[]` criados | idempotente |
| `upsertRentalDocument` | `({documents, file, type, kitnet, contract, tenant, source})` | Document | upload + registro |
| `openRentalDocument` | `(document)` | void | abre nova aba |
| RPC `terminate_rental_contract` | `(p_contract_id text, p_exit_date date, p_launch_fine bool)` | jsonb | ver `contracts.md` de recebíveis |

## Fluxo Principal — Novo aluguel
1. Valida datas e contrato ativo existente (`contractService.js:100-116`).
2. Atualiza ou cria `Tenant` (`status ativo`, `kitnet_id`) (`:118-120`).
3. Cria `Contract` normalizado (`:122-135`).
4. Atualiza `Kitnet.status = ocupada` (`:137-139`).
5. `generateScheduleForContract` cria os recebíveis (`:141`).

## Fluxos Alternativos
- **Locatário existente:** `tenantId` ⇒ update em vez de create.
- **Falha no meio:** como são escritas separadas, pode sobrar locatário/contrato sem carnê 🟡 (validações foram movidas para antes da 1ª escrita para reduzir o risco).
- **Rescisão local:** `localClient.terminateContract` replica a RPC (`localClient.js:101-134`).

## Dependências
- `recebiveis-pagamentos` (`buildReceivablesForCompetence`)
- `nucleo-dados` (`repository`, Storage)
- `notificacoes` (deep link e ações sobre alertas de contrato)

## Decisões de Design Identificadas

| Decisão | Evidência no código | Confiança |
|---------|---------------------|-----------|
| Multa proporcional em dias (Lei 8.245 art. 4º) | `contractService.js:42-46` | 🟢 |
| Carnê gerado inteiro na criação | `contractService.js:3-6` | 🟢 |
| Arquivo do documento com caminho determinístico e `upsert` | `rentalDocumentService.js:97,103` | 🟢 |
| Contrato encerrado guarda `termination_result` para idempotência | RPC | 🟢 |

## Estado Interno
`Contract.status`, `Kitnet.status`, `Tenant.status/kitnet_id` evoluem conforme `state-machines.md` §3–5.

## Observabilidade
Auditoria de `Contract` no `audit_log` (create/update/soft_delete) 🟢.

## Riscos e Lacunas
- 🟡 Unicidade de contrato ativo por kitnet não tem garantia no banco.
- 🟡 Não existe renovação/reajuste aplicado automaticamente — só alerta.
- 🔴 Regras de reajuste (índice, data efetiva) não estão no código.
