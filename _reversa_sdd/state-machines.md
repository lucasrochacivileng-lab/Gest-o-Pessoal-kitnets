# Máquinas de Estado — KitManager Pro

> Gerado pelo **Detetive** em 2026-12-01. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA

## 1. Receivable (cobrança)

Estados gravados: `pendente`, `parcial`, `pago`, `cancelado`. Estado **derivado**: `vencido` (exibição/filtros) 🟢.

```mermaid
stateDiagram-v2
  [*] --> pendente: carnê / geração do mês / multa de quebra
  pendente --> parcial: pagamento < saldo
  pendente --> pago: pagamento quita
  parcial --> pago: pagamento quita o restante
  parcial --> pendente: estorno zera o pago (trigger: total=0 e estorno)
  pago --> parcial: estorno/correção reduz o pago
  pendente --> cancelado: rescisão (competência futura, sem pagamento)
  cancelado --> [*]
  note right of pendente: exibido como "vencido" se due_date < hoje
  note right of parcial: exibido como "vencido" se due_date < hoje
```

| Transição | Gatilho | Onde | Conf. |
|-----------|---------|------|-------|
| → pendente | `createRental`, `generateForCompetence`, rescisão com multa | serviços / RPC | 🟢 |
| → parcial / pago | `register_receivable_payment` + trigger `maintain_payment_balance` | banco | 🟢 |
| pago/parcial → parcial/pendente | `amend_receivable_payment` (estorno/correção) | banco | 🟢 |
| → cancelado | `terminate_rental_contract` (que também grava `active=false`) | banco | 🟢 |
| → cancelado manual (vacância, mês perdoado) | **não há tela**: o campo status do formulário de recebível é somente leitura (`ReceivableForm.jsx:209`) | — | 🔴 `[Revisor: 🟡→🔴]` |
| cancelado → pago | **bloqueado** | RPC/trigger | 🟢 |

## 2. Payment

```mermaid
stateDiagram-v2
  [*] --> parcial: baixa que não quita
  [*] --> pago: baixa que quita
  parcial --> parcial: correção (amend)
  pago --> pago: correção (amend)
  parcial --> estornado: estorno (active=false)
  pago --> estornado: estorno (active=false)
  estornado --> [*]: imutável
```
🟢 (status do Payment espelha o do recebível no momento da baixa)

## 3. Contract

```mermaid
stateDiagram-v2
  [*] --> ativo: Novo aluguel
  ativo --> encerrado: terminate_rental_contract (saída antecipada ou fim)
  encerrado --> [*]
```
Não há transição automática para `encerrado` quando `end_date` passa — só o alerta "Contrato a vencer" 🟢. Renovação não existe como operação: é feita editando o contrato ou criando outro 🟡.

## 4. Kitnet

```mermaid
stateDiagram-v2
  vaga --> ocupada: Novo aluguel
  ocupada --> vaga: rescisão sem outro contrato ativo
  vaga --> manutencao: edição manual
  manutencao --> vaga: edição manual
  ocupada --> manutencao: edição manual (sem validação)
```
🟢 transições automáticas · 🟡 manuais (o cadastro permite qualquer valor sem checar contratos).

## 5. Tenant
`ativo` ⇄ `inativo`: ativo ao entrar em contrato; inativo (e `kitnet_id` vazio) quando seu último contrato ativo é encerrado 🟢.

## 6. Notification (alertas do app)

```mermaid
stateDiagram-v2
  [*] --> pendente: generateDueNotifications
  pendente --> enviada: WhatsApp aberto / e-mail (simulado)
  pendente --> erro: falha no envio
  pendente --> confirmada: usuário confirma pagamento
  enviada --> confirmada
  pendente --> ignorada
  enviada --> ignorada
  pendente --> pendente: adiar (scheduled_for = amanhã)
  pendente --> resolvida: dado cadastrado já resolveu (sync / trigger)
  enviada --> resolvida
  resolvida --> pendente: recebível reaberto (estorno) — trigger SQL rent_due
  confirmada --> pendente: recebível reaberto — trigger SQL rent_due
```
Reabertura só ocorre para `rent_due` via trigger `sync_rent_notification_state` e espelho local `syncLocalRentNotifications` 🟢.

## 7. Transaction (caixa de entrada — tabela `transactions`)

```mermaid
stateDiagram-v2
  [*] --> pending: webhook / CSV
  pending --> confirmed: confirm_financial_inbox_transaction / confirm_internal_transfer
  pending --> ignored: ignore_financial_inbox_transaction
  pending --> pending: unpair_internal_transfer (volta a pix_sent/pix_received)
  confirmed --> [*]
  ignored --> [*]
```
Estado `error` existe no CHECK mas nenhum fluxo o grava 🟡 (a Edge Function marca a **notificação** como `erro`).

## 8. PersonalIncome (movimento pessoal / cartão)

| Origem | Status inicial | Próximos | Conf. |
|--------|----------------|----------|-------|
| Lançamento manual | `pendente`/`pago`/`recebido`/`previsto` | edição livre | 🟢 |
| Renda recorrente | `previsto` | → `recebido` (Receitas) | 🟢 |
| Importação de fatura | `revisar` (ou `ignorar` se estornada) | → `pago` (revisão) / `ignorar` | 🟢 / 🟡 (fluxo exato de "revisar → pago" na tela de Cartões não conferido) |
| Caixa de entrada (compra) | **`revisado`** | — | 🟢 |
| Caixa de entrada (Pix) | `pago` / `recebido` | — | 🟢 |
| Caixa de entrada (boleto) | `previsto` | → `pago` | 🟡 |
| Notificação substituída pela fatura | → `ignorar` | — | 🟢 |

🔴 `revisado` não pertence ao vocabulário que os relatórios consideram confirmado (`pago`/`recebido`) nem ao de revisão (`revisar`/`sugerido`). Ver `questions.md`.

## 9. ExpertReport / ComplementaryProject
`em andamento` → `entregue` → `recebido` (o recebimento grava `received_date`); só `recebido` entra no resultado 🟢.

## 10. Construction
`pendente` → `em andamento` → `concluida` (manual, sem efeito financeiro automático) 🟢.
