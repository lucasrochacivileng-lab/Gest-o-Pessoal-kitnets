# Notificações e Pendências, Design Técnico

## Interface

| Símbolo | Assinatura | Retorno |
|---------|-----------|---------|
| `notificationService.loadCenterData` | `()` | `{notifications(+events), settings}` |
| `generateDueNotifications` | `(currentDate=hoje)` | `{created, skipped, totalCandidates}` |
| `syncWithRegisteredData` | `(currentDate)` | `{resolved, refreshed}` |
| `getWhatsAppLink` / `registerWhatsAppSent` | `(notificationId[, tenantName])` | `{link, tenantName}` / Notification |
| `sendNow` / `sendPendingNow` | `(id)` / `()` | Notification(s) |
| `markOpenedByTarget` / `confirmTarget` / `snoozeTarget` / `ignoreTarget` | `(entity, id)` | — |
| `getNextAdjustmentDate` | `(startDate, currentDate)` | `YYYY-MM-DD` |
| `buildWhatsAppLink` / `normalizePhoneBR` | — | URL / dígitos |

## Fluxo Principal
1. Abrir a central chama `syncWithRegisteredData` e depois lista Notification + NotificationEvent.
2. "Verificar agora" chama `generateDueNotifications` (cria só o que falta).
3. Ação do usuário altera o alvo (quando confirmar) e o status das notificações do alvo, gravando eventos.

## Fluxos Alternativos
- Erro no envio ⇒ status `erro` + evento `error`.
- Sem telefone ⇒ erro com orientação.

## Dependências
- `recebiveis-pagamentos` (`registerPayment`, saldo)
- `imoveis-locacoes`, `despesas`, `receitas-financas-pessoais` (alvos)

## Decisões de Design Identificadas

| Decisão | Evidência no código | Confiança |
|---------|---------------------|-----------|
| Alertas como projeção do cadastro | `notificationService.js:361-372` | 🟢 |
| Confirmar aluguel passa pela baixa oficial | `:410-420` | 🟢 |
| Guarda contra alvo vazio | `:347-351` | 🟢 |

## Estado Interno
`Notification.status` conforme `state-machines.md` §6; eventos em `NotificationEvent`.

## Observabilidade
Trilha de eventos por notificação 🟢.

## Riscos e Lacunas
- 🟡 Não há agendador: alertas só nascem quando o app é aberto/verificado.
- 🟡 Janela de contratos com duas chaves de configuração diferentes no app.
- 🟢 E-mail simulado.
