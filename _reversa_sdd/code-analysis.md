# Análise de Código — KitManager Pro

> Gerado pelo **Arqueólogo** (Reversa) em 2026-12-01. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA
> Fluxogramas por módulo em `flowcharts/`. Dicionário completo em `data-dictionary.md`.

## Padrões transversais

| Padrão | Onde | Confiança |
|--------|------|-----------|
| **Repositório único com dois backends**: `repository` escolhe `supabaseDataClient` (Supabase ativo) ou `localClient` (localStorage) na carga do módulo | `src/repository/index.js:5` | 🟢 |
| **Documento em tabela**: toda entidade é `{id, entity, active, data}`; `update` faz *merge* raso do JSON (`{...data, ...payload}`) | `supabaseDataClient.js:97-123`, `localClient.js:156-169` | 🟢 |
| **Exclusão lógica**: `removeSoft` = `update({active:false})`; `list` sempre filtra `active !== false` | `supabaseDataClient.js:65-82,125` | 🟢 |
| **Serviços puros + página orquestra IO**: regras ficam em funções puras testáveis (`build*`), telas chamam `repository` | `src/services/*.js` | 🟢 |
| **Dinheiro em centavos**: `money.js` (`toCents`, `addMoney`, `sumMoney`, `parseMoneyInput` com "último separador é decimal") | `src/services/money.js` | 🟢 |
| ...mas vários serviços ainda somam com `Number()` de ponto flutuante (`forecastService`, `cardInvoiceService`, `cardBalanceService`, `dashboardService`, `cashReconciliationService`, `extraIncomeService`) | idem | 🟢 (fato) / 🟡 (risco de centavos) |
| **"Hoje" no fuso local** (`todayLocalISO`, `currentMonthLocal`) para não virar o dia às 21h (UTC) | `src/services/dateUtils.js:27-40` | 🟢 |
| **Datas como texto ISO** `YYYY-MM-DD`, competências `YYYY-MM`; comparação lexicográfica de strings | em todo o domínio | 🟢 |
| **Sincronização**: `notifyEntity` local + canal Realtime `records-sync` + recarga em `focus/online/storage/visibilitychange`, *debounce* 400 ms | `src/services/realtimeSync.js` | 🟢 |
| **Operações financeiras críticas no banco** (RPC transacional com `FOR UPDATE` e advisory locks) com espelho local em `financialMutations.js` | migrations `20260929…`, `financialMutations.js` | 🟢 |
| **CRUD genérico** `EntityPage` (665 l.): formulário declarativo por `fields`, piso zero para números (exceto `allowNegative`), checagem de duplicidade ao criar, limpeza de campos condicionais escondidos | `src/components/ui/EntityPage.jsx:191-213` | 🟢 |

---

## Módulo 1 — `nucleo-dados`

**Propósito:** persistência, autenticação, sincronização, backup, utilidades de dinheiro/data.

| Função | Assinatura | Comportamento | Conf. |
|--------|-----------|---------------|-------|
| `supabaseDataClient.list` | `(entity) → Promise<Row[]>` | Pagina por cursor em `id` (lotes de 500) até página vazia; aborta se o cursor não avança | 🟢 |
| `supabaseDataClient.create` | `(entity, payload)` | Gera UUID (`crypto.randomUUID` ou `local-<ts>-<rand>`), insere `{id, entity, active, data}` | 🟢 |
| `supabaseDataClient.update` | `(entity, id, payload)` | SELECT + merge + UPDATE (não atômico: *last write wins* entre dispositivos) | 🟢 / 🟡 risco |
| `payReceivable` | `(receivable, payload)` | RPC `register_receivable_payment`; valida resposta `schema_version=1`, recibo coerente; traduz códigos `PAYMENT_*` para mensagens pt-BR | 🟢 |
| `correctPayment` / `reversePayment` | `(payment, values|justification)` | RPC `amend_receivable_payment` com *snapshot* anterior (concorrência otimista) | 🟢 |
| `terminateContract` | `(contractId, {exitDate, launchFine})` | RPC `terminate_rental_contract` | 🟢 |
| `localClient.*` | mesma interface | Lê/grava JSON inteiro em `localStorage['@kitmanager/db']`; JSON corrompido é guardado em chave `.corrupted-<ts>` e lança erro (nunca reseta) | 🟢 |
| `exportRemoteBackup` | `() → backup v2` | RPC `export_application_backup` (snapshot MVCC + `revision = md5`), baixa PDFs do bucket `documents` em base64 | 🟢 |
| `importRemoteBackup` | `(backup, {expectedRevision})` | Exige revisão atual; valida e decodifica tudo antes de escrever; reenvia PDFs para `restored/<uuid>.pdf`; RPC `restore_application_backup` | 🟢 |
| `parseMoneyInput` | `(value) → number` | Aceita `1234.56`, `1.234,56`, `1,234.56`; último separador é decimal; inválido → 0 | 🟢 |
| `AuthProvider` | contexto | Supabase Auth e-mail/senha; modo local = usuário `local-user` sempre autenticado | 🟢 |

Entidades tocadas: todas. Dependências: Supabase, `mockData.js`.

---

## Módulo 2 — `imoveis-locacoes`

**Propósito:** kitnets, locatários, contratos ("Novo aluguel"), rescisão com multa, documentos PDF, obra.

| Função | Regra / algoritmo | Local | Conf. |
|--------|-------------------|-------|-------|
| `listCompetences(start, end)` | Lista `YYYY-MM` de início a fim (inclusive); trava de 120 meses | `contractService.js:18-40` | 🟢 |
| `calculateBreakFine(contract, exit)` | `multa = fine_months(padrão 3) × aluguel × dias_restantes / dias_totais`, arredondada a centavos; proporcionalidade em **dias** (Lei 8.245, art. 4º) | `contractService.js:47-63` | 🟢 |
| `createRental({tenant, tenantId, contract})` | Valida fim ≥ início; bloqueia 2º contrato **ativo** na mesma kitnet; cria/reativa locatário; cria contrato (`rent_value ≥ 0`, `due_day` 1–31 padrão 10, `fine_months ≥ 0`, `status ativo`); marca kitnet `ocupada`; gera carnê completo | `contractService.js:94-144` | 🟢 |
| `generateScheduleForContract` | Para cada competência, `buildReceivablesForCompetence([contract])` — idempotente por `contract_id|competence` | `contractService.js:69-83` | 🟢 |
| `terminateContract` | Valida data ISO ≥ início; delega à RPC/local: cancela recebíveis futuros **sem pagamento**, encerra contrato (guarda `original_end_date`), libera kitnet (`vaga`) e inativa locatário se não houver outro contrato ativo; opcionalmente lança recebível `type: multa_quebra` | `contractService.js:151-159`, RPC `terminate_rental_contract` | 🟢 |
| `upsertRentalDocument` | Só PDF; limite 50 MB (Supabase) ou 3 MB (local, base64 no localStorage); caminho `rentals/<contrato>/<tipo>.pdf` com `upsert`; 1 documento por (contrato, tipo) | `rentalDocumentService.js:88-140` | 🟢 |
| `openRentalDocument` | Data URL → Blob; ou URL assinada de 10 min do Storage | `rentalDocumentService.js:51-78` | 🟢 |

Tipos de documento: `contrato_pdf`, `termo_vistoria_pdf`, `termo_recebimento_chaves_pdf`, `documento_locatario_pdf` 🟢.

---

## Módulo 3 — `recebiveis-pagamentos`

**Propósito:** cobranças mensais de aluguel (carnê), baixa de pagamentos, recibos, correção/estorno.

| Função | Regra | Local | Conf. |
|--------|-------|-------|-------|
| `getReceivableStatus(r, hoje)` | Ordem: `cancelado` → `pago` → `vencido` (se `due_date < hoje`) → `parcial` → `pendente`. Status desconhecido vira `pendente` | `receivableService.js:13-22` | 🟢 |
| `calculateOutstandingValue` | `max(expected − paid, 0)` em centavos | `:28-30` | 🟢 |
| `buildReceivablesForCompetence(contracts, receivables, comp)` | Contratos `ativo` (ou sem status) vigentes na competência e sem recebível; `due_day` limitado ao último dia do mês | `:54-87` | 🟢 |
| `registerPayment(receivable, payload)` | Rejeita não numéricos e negativos; valor padrão = saldo em aberto (`??`, 0 é válido); bloqueia valor > saldo; resolve conta bancária (payload → recebível → contrato) e rótulo **a partir do id**; delega à RPC | `:234-308` | 🟢 |
| `getSummary(list, {month})` | "A receber hoje", "Em atraso", "Próximos 7 dias" por `due_date`; "Recebido no mês" por competência | `:178-197` | 🟢 |
| RPC `register_receivable_payment` | Advisory lock por `payment_id`; bloqueia recebível ativo não cancelado; centavos; **idempotente** (mesmo id + mesmos dados → replay; dados diferentes → `PAYMENT_IDEMPOTENCY_CONFLICT`); recibo `AAAA-NNNN` sequencial por ano sob advisory lock; `destination_account` padrão `'Mercado Pago'` | migration `20260929132748:238-444` | 🟢 |
| Trigger `maintain_payment_balance` | Em qualquer INSERT/UPDATE de `Payment`: recalcula `net_value`, impede trocar vínculo ou reativar estornado, atualiza `paid_value`/status do recebível, bloqueia excesso | `:37-84` | 🟢 |
| RPC `amend_receivable_payment` | Correção/estorno com justificativa obrigatória e verificação `payment.data @> p_previous` | `:86-117` | 🟢 |
| `mutateLocalPayment` | Espelho local de tudo acima (inclui histórico `change_history`) | `financialMutations.js:38-86` | 🟢 |

Fórmula: `net_value = paid_value − discount + fine + interest` (nunca negativo) 🟢.

---

## Módulo 4 — `despesas`

| Função | Regra | Local | Conf. |
|--------|-------|-------|-------|
| `buildRecurringExpenses(expenses, comp)` | Modelo = lançamento recorrente mais recente por `kitnet_id|descrição`; não duplica se já existe no mês; preserva segmento e vínculos; nasce `pendente` | `recurringExpenseService.js:22-70` | 🟢 |
| `findExpenseDuplicateOf` / `findAllDuplicates` | Mesmo mês **e** (mesmo valor + mesma kitnet) **ou** (mesma descrição + mesma kitnet + valor a ≤ 2%) | `duplicateCheckService.js` | 🟢 |
| `classifyExpensePaymentMethod` | Esquadria/móvel → pix; solar → ignora; água/energia/luz/internet → boleto (correção pontual) | `paymentMethodFixService.js:21-29` | 🟢 |
| `AddExpenseModal` | Entrada guiada: despesa direta (`Expense`, segmento pelo tipo), pessoal (`PersonalIncome` type `expense`), pagamento de fatura (`PersonalIncome` type `card_payment`, sugere saldo devedor) | `pages/expenses/AddExpenseModal.jsx` | 🟢 |

Status: `pendente` / `pago`; tipo: `fixa` / `variavel` 🟢. Segmento legado ausente ⇒ "kitnets" (`resolveExpenseSegment(row,'kitnets')`) 🟢.

---

## Módulo 5 — `cartoes`

| Função | Regra | Local | Conf. |
|--------|-------|-------|-------|
| `invoiceForPurchase({card, purchaseDate})` | Compra entra na 1ª fatura que fecha a partir dela; vence no mesmo mês se `due_day > closing_day`, senão no mês seguinte; dias inexistentes são "clampados" | `cardCycleService.js:65-83` (espelho SQL `card_invoice_due_date`) | 🟢 |
| `invoicePeriod({card, month})` | Período de compras da fatura que **vence** no mês (dia seguinte ao fechamento anterior → fechamento) | `:92-118` | 🟢 |
| `parseStatementRows` | Detecta colunas por aliases, valor absoluto, parcela "N/M" ou "N de M" (total ≥ atual), separa pagamentos (descartados) e estornos (anulam 1-a-1 a compra anterior mais recente de mesmo valor/nome) | `cardStatementImportService.js:291-327` | 🟢 |
| `classifyTransaction(desc)` | Regras embutidas por palavra-chave (ordem importa: "mercadolivre" antes de "mercado") | `:10-28,216-223` | 🟢 |
| `buildInstallmentPreview` | Projeta parcelas atual..total em meses consecutivos com `date` = vencimento; status `revisar` (ou `ignorar` se estornada); dedupe por `origin_hash` e por chave estável `cartão|vencimento|estabelecimento|parcela` com tolerância `max(0,05; 0,01×parcelas)`; casa com compra já capturada por notificação e marca `supersedes_id` | `:335-456` | 🟢 |
| `matchStatementAgainstNotifications` | Mesmo cartão, valor total (parcela×n) com tolerância `0,01×n+0,01`, data ±3 dias; desempate por similaridade de tokens e distância | `notificationPurchaseMatchService.js:109-143` | 🟢 |
| `applyRules` / `planRuleUpdates` | 1ª regra ativa por prioridade cuja palavra-chave está contida na descrição (sem acento/caixa), opcionalmente restrita ao cartão | `classificationRuleService.js` | 🟢 |
| `buildCardInvoices` / `buildCardBalances` | Agrupa por cartão as compras do mês (exceto `ignorar`), separa origem pessoal/kitnets e custo investimento/financiamento; saldo = compras − pagamentos de fatura | `cardInvoiceService.js`, `cardBalanceService.js` | 🟢 |
| `findSiblingTransactions` | Irmãs de parcela: mesma descrição, cartão e valor (e data de compra quando ambas têm) — propaga reclassificação | `cardInvoiceService.js:54-61` | 🟢 |
| `normalizeCardName` | Alias fixo `santander 7535`/`santander 7909` → `Santander 7535/7909` | `cardStatementImportService.js:51-63` | 🟢 |

---

## Módulo 6 — `caixa-entrada-financeira`

| Função | Regra | Local | Conf. |
|--------|-------|-------|-------|
| Edge `receive-notification` | Token Bearer comparado por SHA-256 fixo; dono = primeiro perfil `ADMIN` ativo; `dedupe_key = sha256(pacote|título|texto|recebido_em)`; parser por banco (Nubank, Inter, Itaú, Caixa, Mercado Pago); ignora propaganda; sugere categoria por regras; conta primária por `notification_provider`; pareia Pix out/in de bancos diferentes, mesmo valor, ±15 min ⇒ `internal_transfer` | `supabase/functions/receive-notification/index.ts` | 🟢 |
| `parseNubankStatementCsv` + `excludeReversedPix` | CSV `Data,Valor,Identificador,Descrição`; Pix original + estorno com mesmo identificador e soma ≈ 0 são descartados | `bankStatementImportService.js:33-75` | 🟢 |
| `classifyStatementRow` | Pula "pagamento de fatura" e saídas cuja **contraparte** é emissor de cartão (IBI/Bradescard/Santander/Itaú Unibanco Holding); Aplicação/Resgate RDB ⇒ transferência interna com as duas contas em branco | `:83-159` | 🟢 |
| RPC `confirm_financial_inbox_transaction` | Só ADMIN; `purchase`→`card_transaction` status **`revisado`**, data = vencimento da fatura (`card_invoice_due_date`); `pix_received`→`income` `recebido`; `pix_sent`→`expense` `pago`; `boleto_issued`→`expense` `previsto` (data = vencimento) | migration `20260717010849` | 🟢 |
| RPC `confirm_internal_transfer` | Cria `BankMovement` `type: transferencia` origem→destino (contas distintas e ativas) e confirma o grupo | `20260715015308` | 🟢 |

---

## Módulo 7 — `receitas-financas-pessoais`

| Função | Regra | Local | Conf. |
|--------|-------|-------|-------|
| `buildRecurringIncomes` | Modelo por `contexto|descrição`; data = **último dia útil** do mês; nasce `previsto` | `recurringIncomeService.js` | 🟢 |
| `buildIncomeInbox` | Une aluguel recebido (Payment), aluguel previsto (saldo de recebíveis não pagos/cancelados), perícias/projetos (recebido × previsto), renda pessoal (`income`, exceto revisar/ignorar) | `incomeInboxService.js` | 🟢 |
| `incomeDate(row)` | `received_date → received_at → expected_payment_date → due_date` | `extraIncomeService.js:4-10` | 🟢 |
| `AddIncomeModal` | Salário/renda → `PersonalIncome income`; perícia/projeto → `status recebido` + data; aluguel → garante recebível do mês e abre baixa | `pages/income/AddIncomeModal.jsx` | 🟢 |

Status de `PersonalIncome`: `previsto`, `pendente`, `pago`, `recebido`, `revisar`, `ignorar` (+ `revisado`, `sugerido` vindos de outros fluxos); tipos: `income`, `expense`, `transfer`, `card_transaction`, `card_payment`, `investment_transfer` 🟢.

---

## Módulo 8 — `relatorios-indicadores`

| Função | Regra | Local | Conf. |
|--------|-------|-------|-------|
| `buildFinancialLedger` | **Fonte única** dos resultados (regime de caixa): aluguel = Payment com vínculo de aluguel, não estornado, valor líquido, segmento kitnets; Expense `pago`; PersonalIncome confirmado (`pago`/`recebido`) dos tipos `income`/`expense`/`card_transaction`; projetos/perícias `recebido`. Transferências e pagamento de fatura **ficam fora** | `financialLedger.js:22-50` | 🟢 |
| `spendingMethod` | `card_transaction` → cartão; senão `payment_method` contém pix/boleto/cartão/crédito; senão descrição começa com "pix"/"boleto"; senão outros | `:8-20` | 🟢 |
| `buildMonthlyAnalysis` | Totais do mês, comparação com mês anterior **até o mesmo dia** quando o mês é o atual, tendência 12 meses, gastos por categoria, compras de cartão em revisão como prévia (fora dos totais) | `monthlyAnalysisService.js:38-86` | 🟢 |
| `buildSegmentConsolidation` / `buildKitnetResults` / `buildCategoryReport` | Recortes do ledger por segmento, por kitnet (com pagamento resolvido via recebível→contrato) e por categoria normalizada (aliases legados) | serviços homônimos | 🟢 |
| `buildForecast` | Aluguéis de contratos vigentes (recebível existente ou valor do contrato; cancelado não entra), projetos/perícias previstos com **rolagem de atrasados para o mês atual**, recorrentes (modelo mais recente) + lançamentos do mês | `forecastService.js:35-171` | 🟢 |
| `buildStatement` | Extrato do mês: realizados × pendentes; data exibida usa `paid_at` se no mesmo mês | `statementService.js:32-147` | 🟢 |
| `buildCashReconciliation` | Saldo calculado = saldo de partida + movimentos entre `opening_date` (exclusivo) e `balance_date` (inclusivo); compra no cartão **não** sai do banco, `card_payment` sai | `cashReconciliationService.js:14-80` | 🟢 |
| `dashboardService.getDashboardData` | Receita/despesa/lucro do mês (consolidação), em atraso, prevista, ocupação, contratos a vencer, status por unidade, 6 meses, "precisa de você" (vencidos/vencendo em 3 dias) | `dashboardService.ts:59-159` | 🟢 |

---

## Módulo 9 — `notificacoes`

| Função | Regra | Local | Conf. |
|--------|-------|-------|-------|
| `collectCandidates` | Recalcula a partir dos dados atuais: despesa (atrasada ou em ≤ `expenseAlertDays`=3), aluguel (atrasado ou ≤ 5 dias, com saldo), contrato a vencer (30/60 dias), reajuste anual (aniversário ≤ fim do contrato), projeto/perícia no dia ou atrasado | `notificationService.js:373-393` | 🟢 |
| `syncWithRegisteredData` | Notificação aberta sem candidato ⇒ `resolvida`; com texto diferente ⇒ reescrita (`refreshed`) | `:448-503` | 🟢 |
| `confirmTarget` | Marca o alvo como pago/recebido — aluguel passa por `registerPayment` com o **saldo em aberto** | `:395-428,616-627` | 🟢 |
| `sendNow` | Envio por e-mail **simulado** (`local-simulated`) — marca `enviada` sem enviar | `notificationDeliveryService.js` | 🟢 (fato) |
| WhatsApp | `wa.me/55…?text=` com telefone normalizado | `whatsappService.js` | 🟢 |
| Triggers SQL | `sync_rent_notification_state` / `guard_rent_notification_state` fecham/reabrem alertas de aluguel no próprio banco | migration `20260929132748` | 🟢 |

---

## Módulo 10 — `patrimonio`

| Função | Regra | Local | Conf. |
|--------|-------|-------|-------|
| `validateAsset` | Nome, tipo ∈ {imovel, investimento, conta, bem, divida}, início ISO ≤ hoje | `wealthService.js:8-11` | 🟢 |
| `validateValuation` | Data entre início do bem e hoje; valor 0..1e12; participação (0,100]; fonte e motivo obrigatórios | `:12-20` | 🟢 |
| `wealthAtDate` | Última posição ≤ data por bem; valor × participação; patrimônio líquido só existe se **todos** os bens têm posição válida | `:21-35` | 🟢 |
| Trigger `validate_wealth_record` + policy restritiva | Posição é imutável (corrige-se registrando outra); tipo/início/ativo do bem imutáveis; só ADMIN acessa | migration `20260929132757` | 🟢 |

---

## Tabela resumida de entidades (detalhe em `data-dictionary.md`)

| Entidade (`records.entity`) | Módulo dono |
|------------------------------|-------------|
| Kitnet, Tenant, Contract, Document, Construction | imoveis-locacoes |
| Receivable, Payment | recebiveis-pagamentos |
| Expense | despesas |
| CreditCard, ClassificationRule, ImportBatch | cartoes |
| BankAccount, BankMovement | relatorios-indicadores (Caixa) / caixa-entrada |
| PersonalIncome | receitas-financas-pessoais (+ cartões, despesas) |
| ExpertReport, ComplementaryProject | receitas-financas-pessoais |
| Notification, NotificationEvent | notificacoes |
| WealthAsset, WealthValuation | patrimonio |
| *(tabelas próprias)* profiles, notifications, transactions, audit_log | nucleo-dados / caixa-entrada |
