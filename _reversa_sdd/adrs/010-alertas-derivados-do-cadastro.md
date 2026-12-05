# ADR-010 — Alertas como projeção do cadastro (auto-resolução)

- **Status:** Aceito · **Data:** 2026-08-11 · **Confiança:** 🟢
- **Evidência:** commit "fix: pendencias refletem o cadastro - alerta de item ja pago some sozinho"; `notificationService.syncWithRegisteredData`; triggers `sync_rent_notification_state`/`guard_rent_notification_state`

## Decisão
Uma notificação gravada só permanece aberta enquanto o recálculo a partir dos dados atuais a reproduzir; caso contrário é `resolvida`. Para aluguel, o banco também fecha/reabre o alerta na mesma transação do pagamento.

## Consequências
- ➕ A central nunca mostra como pendente algo já pago.
- ➖ Geração é sob demanda (abrir a central / "Verificar"); não há agendador. 🟡
