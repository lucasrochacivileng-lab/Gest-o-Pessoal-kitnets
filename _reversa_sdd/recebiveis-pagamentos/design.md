# Recebíveis e Pagamentos, Design Técnico

## Interface

| Símbolo | Assinatura | Retorno | Observação |
|---------|-----------|---------|------------|
| `getReceivableStatus` | `(receivable, currentDate=hoje)` | status | pura |
| `calculateOutstandingValue` | `(receivable)` | number | centavos |
| `calculatePaymentNetValue` | `({paid_value, discount, fine, interest})` | number | — |
| `buildReceivablesForCompetence` | `(contracts, receivables, competence)` | payloads | pura |
| `receivableService.registerPayment` | `(receivable, payload)` | `{payment, receivable, receiptNumber, netValue, status, ...}` | — |
| `receivableService.generateForCompetence` | `(competence)` | `{created}` | — |
| `receivableService.filterReceivables` / `getSummary` | — | — | puras |
| `repository.correctPayment` / `reversePayment` | — | — | RPC `amend_receivable_payment` |

Contratos de banco detalhados em `contracts.md`.

## Fluxo Principal (baixa)
1. Diálogo envia valores; `registerPayment` valida e normaliza em centavos (`receivableService.js:234-258`).
2. Resolve conta (payload → recebível → contrato) e rótulo pelo nome da conta (`:261-280`).
3. `repository.payReceivable` → RPC com `payment_id` (gerado se ausente).
4. RPC trava, calcula, gera recibo, insere Payment; trigger atualiza recebível; trigger de notificações fecha `rent_due`.
5. Cliente valida a resposta (`schema_version`, ids, recibo coerente) e notifica Payment/Receivable/Notification.

## Fluxos Alternativos
- **Replay:** RPC retorna `idempotent_replay: true`.
- **Conflito:** `PAYMENT_IDEMPOTENCY_CONFLICT` → "identificador já usado com dados diferentes".
- **Rede caiu:** mensagem avisa que pode ter sido salvo; conferir histórico.
- **Correção pela tela Pagamentos:** exige mesmo `receivable_id` e justificativa; vai por `amend`.
- **Modo local:** `mutateLocalPayment` faz tudo em uma leitura/gravação; histórico em `change_history`.

## Dependências
- `nucleo-dados` (repository, money, dateUtils)
- `notificacoes` (fechamento/reabertura de `rent_due`)
- `imoveis-locacoes` (contrato fornece valores e conta)

## Decisões de Design Identificadas

| Decisão | Evidência no código | Confiança |
|---------|---------------------|-----------|
| `vencido` derivado, não persistido | `receivableService.js:13-22` | 🟢 |
| Idempotência por `payment_id` gerado no cliente | `supabaseDataClient.js:129-147` | 🟢 |
| Recibo sequencial sob advisory lock do ano | RPC `:588-595` | 🟢 |
| Trigger mantém saldo para qualquer escrita em Payment | `maintain_payment_balance` | 🟢 |
| `??` em vez de `||` para aceitar zero | comentários `receivableService.js:189-196,235-240` | 🟢 |

## Estado Interno
`Receivable.paid_value` é um agregado mantido pelo banco; `Payment.status` registra o estado do recebível no momento da baixa.

## Observabilidade
`audit_log` com `origin = register_receivable_payment` e justificativa (≤ 500 caracteres) 🟢.

## Riscos e Lacunas
- 🟡 RPC e trigger atualizam o recebível na mesma transação (redundância).
- 🟡 `receivableRepository.getNextReceiptNumber` (conta registros) é código morto e geraria número diferente do banco.
- 🔴 "Mercado Pago" como conta padrão.
