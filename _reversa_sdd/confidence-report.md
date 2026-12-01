# Relatório de Confiança — KitManager Pro (Residencial Rocha)

> Gerado pelo **Revisor** em 2026-12-01 · modo autônomo · `doc_level = completo` · `answer_mode = file`
> Método: contagem de marcadores nas specs das 10 units (`requirements.md`, `design.md`, `tasks.md`, `contracts.md`), ignorando cabeçalhos de seção. Revisão cruzada via Codex: **não realizada** (plugin indisponível nesta sessão).

---

## Resumo Geral

| Nível | Quantidade | Percentual |
|-------|-----------|------------|
| 🟢 CONFIRMADO | 385 | 86.7% |
| 🟡 INFERIDO   | 49 | 11.0% |
| 🔴 LACUNA     | 10 | 2.3% |
| **Total**     | 444 | 100% |

**Confiança geral:** 92% (🟢 + metade dos 🟡)

---

## Por Spec

| Spec | 🟢 | 🟡 | 🔴 | Confiança |
|------|----|----|-----|-----------|
| `caixa-entrada-financeira/` | 42 | 7 | 1 | 91% |
| `cartoes/` | 40 | 6 | 2 | 90% |
| `despesas/` | 31 | 4 | 0 | 94% |
| `imoveis-locacoes/` | 36 | 7 | 1 | 90% |
| `notificacoes/` | 39 | 4 | 0 | 95% |
| `nucleo-dados/` | 43 | 4 | 2 | 92% |
| `patrimonio/` | 25 | 1 | 0 | 98% |
| `recebiveis-pagamentos/` | 46 | 5 | 3 | 90% |
| `receitas-financas-pessoais/` | 28 | 3 | 0 | 95% |
| `relatorios-indicadores/` | 55 | 8 | 1 | 92% |

---

## Lacunas Pendentes 🔴

### caixa-entrada-financeira / cartoes / relatorios-indicadores
- **Compras confirmadas pela Caixa de Entrada ficam com status `revisado`**, que o ledger não conta como confirmado e a prévia de revisão não mostra — o gasto some do "Meu mês" até a fatura ser importada. → `questions.md#pergunta-1`

### recebiveis-pagamentos
- **Não há ação na interface para marcar um mês como `cancelado` (vacância / mês perdoado)** — o status existe e é respeitado em todo o app, mas só a rescisão o grava. → `questions.md#pergunta-2`
- **Conta de destino padrão "Mercado Pago" na RPC de pagamento.** → `questions.md#pergunta-3`

### nucleo-dados
- **Processo de criação/ativação de perfis** (novo usuário nasce `KITNET_MANAGER` inativo, sem trigger versionado). → `questions.md#pergunta-4`
- **Policies do bucket `documents` não versionadas.** → `questions.md#pergunta-5`

### imoveis-locacoes
- **Regra de reajuste anual** (índice, aplicação, comunicação) inexistente no código — só alerta. → `questions.md#pergunta-6`

### notificacoes
- **Envio de e-mail simulado** marca a notificação como `enviada`. → `questions.md#pergunta-7`

### permissões
- **KITNET_MANAGER enxerga todas as `Expense` e `BankAccount`**, inclusive despesas pessoais/perícias lançadas como Expense. → `questions.md#pergunta-8`
- **Janela de "contrato a vencer" com duas configurações independentes.** → `questions.md#pergunta-9`
- **Entidades `Loan` e `Import` citadas na RLS sem uso.** → `questions.md#pergunta-10`

---

## Recomendações

- [ ] **Prioridade 1** — decidir o status de compras vindas da Caixa de Entrada (P1) e alinhar RPC + ledger + prévia de revisão.
- [ ] **Prioridade 1** — criar a ação "mês vago / perdoado" (status `cancelado`) ou remover o status do vocabulário de UI.
- [ ] Unificar a chave de preferência da janela de contratos (`@kitmanager/settings` × `@kitmanager/notification-settings`).
- [ ] Excluir recebíveis `cancelado` do "Precisa de você" no dashboard.
- [ ] Migrar somas de `forecastService`, `cardInvoiceService`, `cardBalanceService`, `dashboardService`, `cashReconciliationService`, `extraIncomeService` para `money.js`.
- [ ] Remover código morto (`Tenants.jsx`, `modules/tenants`, `GenericModule.jsx`, `OverdueAlert.jsx`, `cashflowService.js`, `receivableRepository.list*`/`getNextReceiptNumber`).
- [ ] Unificar os classificadores embutidos (fatura/CSV × webhook).
- [ ] Versionar policies do Storage e o fluxo de ativação de perfis.
- [ ] Atualizar o README (migration `0002_realtime.sql` não existe mais; lista de entidades).

---

## Histórico de Reclassificações

| De | Para | Afirmação | Evidência |
|----|------|-----------|-----------|
| 🟡 | 🔴 | Recebível pode ser cancelado manualmente pela edição (vacância) | `src/modules/receivables/components/ReceivableForm.jsx:209` (status somente leitura); nenhuma escrita de `cancelado` fora da rescisão |
| 🟡 | 🟢 | Campos do `ImportBatch` e vínculo com PersonalIncome | `src/pages/CreditCards.jsx:326-356` (`imported_batch_id`, `superseded_by_batch_id`) |
| 🟡 | 🟢 | Conciliação de caixa pode somar pagamentos estornados | estorno grava `active=false` e `repository.list` exclui inativos |
| — | 🟡 | Classificação do webhook usa lista própria (não a do front) | `supabase/functions/receive-notification/nubank-parser.ts:160-170` |
| — | ✏️ | Cenário de aceitação do webhook corrigido ("PADARIA" não é regra embutida; trocado por "RESTAURANTE") | idem |

## Revisão Cruzada
- Engine externa consultada: nenhuma (Codex indisponível)
- Apontamentos recebidos: 0
