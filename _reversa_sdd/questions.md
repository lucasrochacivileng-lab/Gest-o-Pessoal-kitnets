# Perguntas para Validação — KitManager Pro (Residencial Rocha)

> Gerado pelo **Revisor** em 2026-12-01 (modo autônomo, `answer_mode = file`).
> Lucas, preencha o campo **Resposta** de cada pergunta e depois rode `/reversa` (ou diga "respondi as perguntas") para o Revisor atualizar as specs e o relatório de confiança.

---

## Pergunta 1

**Contexto:** RPC `confirm_financial_inbox_transaction` (`supabase/migrations/20260717010849_confirm_uses_card_display_name.sql:46-50`) grava compras de cartão confirmadas com `status: 'revisado'`. O ledger só conta `pago`/`recebido` (`src/services/financialClassification.js:12`) e a prévia "em revisão" só mostra `revisar`/`sugerido` (`src/services/monthlyAnalysisService.js:58`).
**Spec afetada:** `_reversa_sdd/caixa-entrada-financeira/requirements.md`, `_reversa_sdd/cartoes/design.md`, `_reversa_sdd/relatorios-indicadores/requirements.md`
**Pergunta:** Uma compra no cartão confirmada na Caixa de Entrada deveria contar como gasto no "Meu mês" imediatamente (status `pago`), aparecer como prévia "em revisão" até a fatura ser importada, ou ficar fora mesmo (a fatura é a fonte oficial)?
**Impacto:** Define se `revisado` vira `pago`, entra na prévia, ou se a regra atual é documentada como intencional. Hoje o gasto fica invisível no resultado, mas aparece na fatura e no saldo do cartão.

**Resposta:** <!-- preencha aqui -->

---

## Pergunta 2

**Contexto:** O status `cancelado` do recebível foi criado para "unidade vaga, mês perdoado ou contrato encerrado" (`src/modules/receivables/types/receivable.types.js:6-10`), mas o formulário de recebível mostra o status como somente leitura (`ReceivableForm.jsx:209`) e só a rescisão grava `cancelado`.
**Spec afetada:** `_reversa_sdd/recebiveis-pagamentos/requirements.md`, `_reversa_sdd/state-machines.md`
**Pergunta:** Como você marca hoje um mês vago ou perdoado? Deve existir uma ação "marcar mês como vago/perdoado" na tela de Recebimentos?
**Impacto:** Se sim, vira requisito novo (Must) com regras: só sem pagamento, reversível?, aparece na previsão como zero.

**Resposta:** <!-- preencha aqui -->

---

## Pergunta 3

**Contexto:** `register_receivable_payment` usa `'Mercado Pago'` como `destination_account` quando nem o pagamento nem o recebível informam conta (`supabase/migrations/20260929132748_financial_operations_and_recovery.sql:546-550`).
**Spec afetada:** `_reversa_sdd/recebiveis-pagamentos/requirements.md` (RN-22)
**Pergunta:** "Mercado Pago" é de fato a conta padrão onde os aluguéis caem, ou é um resquício que deveria ficar vazio?
**Impacto:** Mantém como regra 🟢 ou vira dívida técnica a remover.

**Resposta:** <!-- preencha aqui -->

---

## Pergunta 4

**Contexto:** `profiles` nasce com `role = KITNET_MANAGER` e `active = false`; não há trigger versionado que crie o perfil ao cadastrar usuário no Auth.
**Spec afetada:** `_reversa_sdd/nucleo-dados/design.md`, `_reversa_sdd/permissions.md`
**Pergunta:** Existe (ou existirá) outro usuário além de você? Como os perfis são criados/ativados hoje (manual no painel do Supabase)?
**Impacto:** Documentar o processo ou declarar o sistema como monousuário (simplificaria RLS e telas).

**Resposta:** <!-- preencha aqui -->

---

## Pergunta 5

**Contexto:** O bucket `documents` do Storage é usado para PDFs (`src/services/rentalDocumentService.js:4`), mas suas policies não estão em `supabase/migrations`.
**Spec afetada:** `_reversa_sdd/permissions.md`, `_reversa_sdd/nucleo-dados/tasks.md`
**Pergunta:** As policies do bucket foram configuradas pelo painel? Quem pode ler/gravar (só ADMIN, ou também KITNET_MANAGER)?
**Impacto:** Permite versionar as policies e fechar a reprodutibilidade do banco.

**Resposta:** <!-- preencha aqui -->

---

## Pergunta 6

**Contexto:** O app só alerta o reajuste anual sugerindo "IGP-M ou IPCA" (`notificationService.js:299-300`); não há aplicação de reajuste.
**Spec afetada:** `_reversa_sdd/imoveis-locacoes/design.md`
**Pergunta:** Qual índice seus contratos usam e você quer que o app calcule e aplique o novo valor (atualizando contrato e recebíveis futuros)?
**Impacto:** Novo requisito ou confirmação de que o reajuste continua manual.

**Resposta:** <!-- preencha aqui -->

---

## Pergunta 7

**Contexto:** `notificationDeliveryService.sendEmail` é simulado e mesmo assim a notificação fica `enviada` (`src/modules/notifications/services/notificationDeliveryService.js`).
**Spec afetada:** `_reversa_sdd/notificacoes/requirements.md` (RF-05)
**Pergunta:** O envio por e-mail ainda é desejado? Se não, o botão deveria sumir para não marcar como enviado algo que não foi?
**Impacto:** Remover funcionalidade ou especificar integração real (Resend/Edge Function).

**Resposta:** <!-- preencha aqui -->

---

## Pergunta 8

**Contexto:** A RLS dá ao `KITNET_MANAGER` acesso a todas as `Expense` e `BankAccount` (`supabase/migrations/20260708102302_records.sql:24-40`), e `Expense` também guarda custos de perícias/projetos/pessoal.
**Spec afetada:** `_reversa_sdd/permissions.md` (P-02)
**Pergunta:** Um gestor das locações poderia ver despesas de perícias/pessoais e os saldos bancários?
**Impacto:** Se não, a policy precisa filtrar por `segment` e esconder `BankAccount`.

**Resposta:** <!-- preencha aqui -->

---

## Pergunta 9

**Contexto:** A janela de "contrato a vencer" é lida de `@kitmanager/settings` (Configurações → Dashboard/Recebimentos, padrão 30) e de `@kitmanager/notification-settings` (Central de notificações, padrão "30,60").
**Spec afetada:** `_reversa_sdd/notificacoes/design.md`, `_reversa_sdd/relatorios-indicadores/design.md`
**Pergunta:** Deve existir uma única configuração? E ela deveria ficar salva na nuvem (valendo para celular e computador)?
**Impacto:** Unificação da preferência e, opcionalmente, nova entidade de configuração no banco.

**Resposta:** <!-- preencha aqui -->

---

## Pergunta 10

**Contexto:** A policy de `records` cita as entidades `Loan` e `Import`, que não têm tela nem uso no código (vieram da migração do banco relacional antigo).
**Spec afetada:** `_reversa_sdd/data-dictionary.md`
**Pergunta:** Ainda existem registros `Loan`/`Import` com dados úteis (ex.: empréstimos), ou podem ser ignorados/arquivados?
**Impacto:** Documentar como legado morto ou especificar um módulo de empréstimos.

**Resposta:** <!-- preencha aqui -->
