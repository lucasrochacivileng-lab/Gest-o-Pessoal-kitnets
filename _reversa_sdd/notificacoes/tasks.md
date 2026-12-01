# Notificações e Pendências, Tarefas de Implementação

## Pré-requisitos
- [ ] Recebíveis, contratos, despesas, perícias/projetos

## Tarefas
- [ ] T-01, Tipos e rótulos
  - Origem no legado: `src/modules/notifications/types/notification.types.js`
  - Critério de pronto: enums completos
  - Confiança: 🟢
- [ ] T-02, Candidatos e geração sem duplicata
  - Origem no legado: `notificationService.js:181-393,460-489`
  - Critério de pronto: `notificationService.test.js`
  - Confiança: 🟢
- [ ] T-03, Reconciliação (resolver/reescrever)
  - Origem no legado: `notificationService.js:491-560`
  - Critério de pronto: alerta de item pago fecha sozinho
  - Confiança: 🟢
- [ ] T-04, Ações (confirmar, adiar, ignorar, abrir)
  - Origem no legado: `notificationService.js:599-655`
  - Critério de pronto: eventos gravados
  - Confiança: 🟢
- [ ] T-05, WhatsApp
  - Origem no legado: `src/services/whatsappService.js`, `notificationService.js:562-612`
  - Critério de pronto: `whatsappService.test.js`
  - Confiança: 🟢
- [ ] T-06, Triggers SQL de aluguel
  - Origem no legado: migration `20260929132748:11-35,452-468`
  - Critério de pronto: pgTAP
  - Confiança: 🟢
- [ ] T-07, Telas (central, configurações, pendências do dia)
  - Origem no legado: `src/modules/notifications/pages`, `components`
  - Critério de pronto: manual
  - Confiança: 🟡

## Tarefas de Teste
- [ ] TT-01, Reajuste no aniversário dentro da vigência
- [ ] TT-02, Confirmar parcial registra só o saldo

## Ordem Sugerida
T-01 → T-02 → T-03 → T-04 → T-05 → T-06 → T-07

## Lacunas Pendentes (🔴)
- Provedor real de e-mail/push (fora do código atual)
