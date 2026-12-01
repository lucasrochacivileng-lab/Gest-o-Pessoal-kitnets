# Dicionário de Dados — KitManager Pro

> Gerado pelo **Arqueólogo** em 2026-12-01. Entidades de `public.records.data` (JSON livre — **sem schema no banco**, exceto onde há trigger/índice). Fonte: formulários (`fields`), serviços, RPCs e `mockData.js`.
> Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA. "Obr." = obrigatório na prática (validação em código).

Campos presentes em **toda** entidade: `id` (text, UUID), `active` (bool, exclusão lógica), `created_at`, `updated_at`, `created_by`, `updated_by` (preenchidos por trigger `stamp_record_actor` no Supabase ou `local-user` no modo local) 🟢.

## Kitnet
| Campo | Tipo | Obr. | Valores / regra | Conf. |
|-------|------|------|-----------------|-------|
| name | text | sim | "Kitnet 01"... (número extraído p/ casar compras de cartão) | 🟢 |
| status | enum | sim | `vaga` · `ocupada` · `manutencao` | 🟢 |
| rent_value | number | não | sugerido no "Novo aluguel" | 🟢 |

## Tenant (locatário)
| Campo | Tipo | Valores / regra | Conf. |
|-------|------|-----------------|-------|
| name, cpf, phone, whatsapp, email, notes | text | `whatsapp` tem prioridade sobre `phone` nos links | 🟢 |
| kitnet_id | ref Kitnet | limpo (`''`) ao encerrar o último contrato | 🟢 |
| status | enum | `ativo` · `inativo` | 🟢 |

## Contract
| Campo | Tipo | Regra | Conf. |
|-------|------|-------|-------|
| kitnet_id, tenant_id | ref | 1 contrato `ativo` por kitnet (validação em código, não no banco) | 🟢 |
| start_date, end_date | date | fim ≥ início | 🟢 |
| rent_value | number | ≥ 0 | 🟢 |
| due_day | int | 1..31, padrão 10 | 🟢 |
| fine_months | number | ≥ 0, padrão 3 (multa de quebra) | 🟢 |
| bank_account_id | ref BankAccount | conta padrão copiada para os recebíveis | 🟢 |
| status | enum | `ativo` · `encerrado` | 🟢 |
| original_end_date, terminated_at, termination_result | — | gravados na rescisão | 🟢 |

## Receivable (cobrança/recebível)
| Campo | Tipo | Regra | Conf. |
|-------|------|-------|-------|
| contract_id, kitnet_id, tenant_id, bank_account_id | ref | copiados do contrato na geração | 🟢 |
| competence | `YYYY-MM` | único por (contrato, competência, tipo) entre ativos não cancelados (índice) | 🟢 |
| type | enum | ausente = aluguel · `multa_quebra` | 🟢 |
| expected_value | number | valor do aluguel / multa | 🟢 |
| paid_value | number | soma dos pagamentos ativos (mantida por trigger) | 🟢 |
| due_date | date | `competência-dia` (dia limitado ao mês) | 🟢 |
| status | enum gravado | `pendente` · `parcial` · `pago` · `cancelado` (escrita validada em `receivableRepository`); `vencido` é **derivado** na leitura | 🟢 |
| notes, destination_account | text | — | 🟢 |

## Payment
| Campo | Tipo | Regra | Conf. |
|-------|------|-------|-------|
| receivable_id | ref | imutável após criado (trigger) | 🟢 |
| contract_id, kitnet_id, tenant_id, competence | — | derivados do recebível pela RPC | 🟢 |
| paid_value, discount, fine, interest | number ≥ 0 | 2 casas | 🟢 |
| net_value | number | `paid − discount + fine + interest` ≥ 0 | 🟢 |
| payment_date | date | padrão hoje | 🟢 |
| payment_method | text | padrão `pix` | 🟢 |
| bank_account_id / destination_account | ref / text | rótulo vem do nome da conta; padrão RPC `'Mercado Pago'` | 🟢 |
| receipt_number | `AAAA-NNNN` | único (índice), sequencial por ano | 🟢 |
| status | enum | `pago` · `parcial` · `estornado` | 🟢 |
| change_history | array | só no modo local (no Supabase o histórico vai para `audit_log`) | 🟢 |
| receipt_url, notes | text | — | 🟢 |

## Expense (despesa direta)
| Campo | Tipo | Regra | Conf. |
|-------|------|-------|-------|
| date | date | competência/data do lançamento | 🟢 |
| segment | enum | `kitnets` · `projetos` · `pericias` · `trabalho` · `pessoal`; vazio = kitnets | 🟢 |
| context | text legado | `obra` ⇒ kitnets/investimento | 🟢 |
| category | enum | `EXPENSE_CATEGORY_OPTIONS` (manutencao, agua, luz, energia_solar, moveis, internet, iptu, seguro, limpeza, material, obra, outro) | 🟢 |
| type | enum | `fixa` · `variavel` | 🟢 |
| kitnet_id / expert_report_id / project_id | ref | condicional ao segmento; `geral` = sentinela "todas as unidades" | 🟢 |
| value | number ≥ 0 | — | 🟢 |
| payment_method | enum | `boleto` · `pix` · outros (texto legado: "Pix", "Boleto bancário") | 🟢 |
| bank_account_id, account | ref / text legado | — | 🟢 |
| status | enum | `pendente` · `pago` | 🟢 |
| paid_at / paid_date | date | dia real do pagamento | 🟢 |
| recurring | bool | modelo de recorrência | 🟢 |
| cost_type | text | `custeio`/`investimento` (derivado se ausente) | 🟡 |

## PersonalIncome (movimento pessoal / cartão)
| Campo | Tipo | Regra | Conf. |
|-------|------|-------|-------|
| type | enum | `income` · `expense` · `transfer` · `investment_transfer` · `card_transaction` · `card_payment` (seed legado: `receita`) | 🟢 |
| status | enum | `previsto` · `pendente` · `pago` · `recebido` · `revisar` · `ignorar` · `sugerido` · **`revisado`** (RPC da caixa de entrada) | 🟢 |
| date | date | para cartão = **vencimento da fatura** | 🟢 |
| purchase_date | date | dia da compra (cartão) | 🟢 |
| value | number | — | 🟢 |
| segment / context | enum / legado | idem Expense; `context` `trabalho` = salário | 🟢 |
| category | text | vocabulário de cartão (`CARD_CATEGORY_OPTIONS`) ou `CATEGORY_LABELS` | 🟢 |
| card_name, card_id, installment (`N/M`) | — | cartão | 🟢 |
| origin_hash | text | `cartão|compra|descrição|valor|parcela` (dedupe de importação) | 🟢 |
| imported_batch_id / superseded_by_batch_id | ref ImportBatch | lote que criou a linha / lote cuja fatura aposentou esta compra de notificação `[Revisor]` | 🟢 |
| source_notification_id, financial_inbox_transaction_id | uuid | origem caixa de entrada | 🟢 |
| bank_account_id | ref | — | 🟢 |
| kitnet_id, expert_report_id, project_id | ref | vínculo por segmento | 🟢 |
| recurring | bool | — | 🟢 |

## CreditCard
| Campo | Tipo | Regra | Conf. |
|-------|------|-------|-------|
| card_name / name / bank | text | nome exibido = `card_name → name → bank` | 🟢 |
| closing_day, due_day | int 1..31 | definem o ciclo da fatura | 🟢 |
| limit_value, last_digits, owner, notes | — | — | 🟢 |

## ClassificationRule
`keyword` (obr.), `category`, `segment` (opcional), `card_name` (opcional), `priority` (menor primeiro, padrão 0), `enabled` (padrão true) 🟢.

## BankAccount
`name`, `institution`, `opening_date`, `opening_balance` (pode ser negativo), `balance_date`, `actual_balance`, `notification_provider` (`nubank`/`inter`/`itau`/…), `is_primary_transaction_account`, `type` 🟢.

## BankMovement
`date`, `description`, `value`, `type` (`entrada` · `saida` · `ajuste_entrada` · `ajuste_saida`🟡 · `transferencia`), `bank_account_id`, `destination_account_id` (só transferência), `status` (`confirmado`), `notes` 🟢.

## ExpertReport (perícia) / ComplementaryProject (projeto)
| Campo | ExpertReport | ComplementaryProject | Conf. |
|-------|--------------|----------------------|-------|
| identificação | process_number, client, court, report_type | client, project_type, address | 🟢 |
| valor | fee_value | value | 🟢 |
| datas | due_date (prazo laudo), expected_payment_date, received_date/received_at | idem | 🟢 |
| status | `em andamento` · `entregue` · `recebido` | idem | 🟢 |
| bank_account_id | ref | ref | 🟢 |

## Document
`title`, `type` (`contrato_pdf`…), `file_name`, `file_type`, `file_data` (base64, modo local), `file_path` (Storage), `file_url`, `kitnet_id`, `tenant_id`, `contract_id`, `uploaded_at`, `notes` 🟢.

## Construction (obra)
`date`, `kitnet_id`, `is_general`, `service`, `supplier`, `value`, `receipt_url`, `status` (`pendente` · `em andamento` · `concluida`), `notes` 🟢.

## Notification (records) / NotificationEvent
| Campo | Regra | Conf. |
|-------|-------|-------|
| type | `expense_due` · `rent_due` · `contract_due` · `contract_adjust` · `project_payment_due` | 🟢 |
| entity / entity_id | alvo (`Expense`, `Receivable`, `Contract`, `ComplementaryProject`, `ExpertReport`) | 🟢 |
| status | `pendente` · `enviada` · `confirmada` · `erro` · `ignorada` · `resolvida` | 🟢 |
| title, message, due_date, deep_link, scheduled_for, recipient_email | — | 🟢 |
| sent_at, opened_at, confirmed_at, ignored_at, resolved_at, resolution_source, delivery_payload, error_message | — | 🟢 |
| NotificationEvent | `notification_id`, `action` (`created`, `sent`, `opened`, `confirmed`, `snoozed`, `ignored`, `error`, `resolved`, `refreshed`), `notes` | 🟢 |

## WealthAsset / WealthValuation
| Entidade | Campos | Conf. |
|----------|--------|-------|
| WealthAsset | `name`, `kind` (`imovel`·`investimento`·`conta`·`bem`·`divida`), `start_date`, `notes` | 🟢 |
| WealthValuation | `asset_id`, `date`, `value` (0..1e12), `ownership_percent` (0..100], `source`, `reason`, `recorded_at` | 🟢 |

## ImportBatch
`file_name`, `file_type` (`card_statement`), `source` (cartão), `status` (`importado`), `rows_total`, `rows_imported`, `metadata {statementMonth, dueDay, duplicateCount}` (`CreditCards.jsx:326-339`) 🟢 `[Revisor: 🟡→🟢]`

## Entidades legadas citadas na RLS mas sem tela 🔴
`Loan`, `Import` — aparecem na policy `records_role_access` e na migração inicial de dados ("loans"), sem uso no front-end atual.

---

## Tabelas relacionais (fora de `records`) — ver `database/data-dictionary.md`

`profiles`, `notifications` (caixa de entrada + legado), `transactions`, `audit_log`.
