# Notificações e Pendências

## Visão Geral
Central que transforma o cadastro em pendências acionáveis — aluguel a vencer/vencido, conta a pagar, contrato a vencer, reajuste anual e recebimento de perícia/projeto — com ações de confirmar, adiar, ignorar e cobrar pelo WhatsApp. As pendências se fecham sozinhas quando o dado é resolvido.

## Responsabilidades
- Gerar alertas a partir dos dados atuais, sem duplicar 🟢
- Reconciliar alertas gravados com a realidade (resolver/reescrever) 🟢
- Executar ações do usuário e registrar eventos 🟢
- Gerar link de cobrança no WhatsApp 🟢
- Configurar janelas de alerta por dispositivo 🟢
- Caixa diária de pendências (exibida uma vez por dia) 🟢

## Regras de Negócio
- RN-49 Janelas padrão: conta 3 dias, aluguel 5, contrato "30,60" (lista); valores inválidos caem no padrão 🟢
- Conta: alerta se não paga e (vencida ou dentro da janela) 🟢
- Aluguel: alerta se ativo, não pago/cancelado, com saldo > 0 e (vencido ou na janela); pagamentos gravados são somados ao recebível se o resumo estiver defasado; parcial mostra o saldo 🟢
- Contrato: alerta se ativo e `end_date` na janela 🟢
- Reajuste: próximo aniversário (≥ 1 ano) que não passou, dentro da vigência e na janela; sugere IGP-M/IPCA 🟢
- Projeto/perícia: alerta no dia previsto ou atrasado, se não recebido 🟢
- RN-50 Um alerta aberto por (entidade, id, tipo) 🟢
- RN-51 Sem candidato hoje ⇒ `resolvida`; texto/data diferentes ⇒ reescrito 🟢
- RN-52 Confirmar aluguel registra o saldo em aberto pela baixa oficial; se houver parcial com resumo defasado, recusa 🟢
- Confirmar conta ⇒ `pago` + `paid_at` hoje; projeto/perícia ⇒ `recebido` + `received_at` hoje 🟢
- RN-53 Adiar ⇒ `pendente`, `scheduled_for` = amanhã 🟢
- Ações sobre alerta já fechado são recusadas ("já foi resolvida") 🟢
- Notas sem alvo não são reconciliadas nem afetadas por ações de alvo 🟢
- WhatsApp: telefone `whatsapp` > `phone`, prefixo 55 quando ausente; sem telefone ⇒ erro orientando cadastro 🟢
- RN-54 E-mail é simulado (marca `enviada`) 🟢

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | Verificar agora (gerar alertas) | Must | `{created, skipped, totalCandidates}` |
| RF-02 | Central com histórico de eventos | Must | Sincroniza antes de listar |
| RF-03 | Confirmar / adiar / ignorar por alvo | Must | Eventos registrados |
| RF-04 | Cobrar pelo WhatsApp | Should | Abre wa.me e marca `enviada` |
| RF-05 | Enviar lembretes por e-mail | Could | Hoje simulado |
| RF-06 | Configurar janelas e e-mail padrão | Should | Persistido no dispositivo |
| RF-07 | Pendências de hoje (1x por dia) | Should | — |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência no código | Confiança |
|------|--------------------|---------------------|-----------|
| Consistência | Alertas de aluguel fechados/reabertos no banco na mesma transação do pagamento | triggers SQL | 🟢 |
| Portabilidade | Configurações por dispositivo (localStorage) | `notificationService.js:69-85` | 🟢 |

## Critérios de Aceitação

```gherkin
Dado hoje 05/07/2026 e um aluguel vencendo em 10/07 sem pagamento
Quando verifico pendências
Então é criado "Aluguel a vencer: Kitnet 01 · 07/2026"

Dado esse alerta pendente
Quando o aluguel é recebido pela tela Recebimentos
Então ao abrir a central o alerta está resolvido

Dado um aluguel de R$ 800 com R$ 300 pagos
Quando confirmo pelo alerta
Então é registrado pagamento de R$ 500 e o recebível fica pago

Dado um contrato iniciado em 15/08/2025, ativo até 14/08/2027, janela 30
Quando verifico em 20/07/2026
Então é criado "Reajuste anual" para 15/08/2026 (1 ano)
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| RF-01, RF-02, RF-03 | Must | Rotina de cobrança |
| RF-04, RF-06, RF-07 | Should | Produtividade |
| RF-05 | Could | Não implementado de fato |

## Rastreabilidade de Código

| Arquivo | Função / Classe | Cobertura |
|---------|-----------------|-----------|
| `src/modules/notifications/services/notificationService.js` | serviço | 🟢 |
| `src/modules/notifications/types/notification.types.js` | enums | 🟢 |
| `src/modules/notifications/services/notificationDeliveryService.js` | e-mail simulado | 🟢 |
| `src/modules/notifications/pages/NotificationsPage.jsx`, `components/*` | UI | 🟡 |
| `src/services/whatsappService.js` | WhatsApp | 🟢 |
| triggers `sync/guard_rent_notification_state` | banco | 🟢 |
