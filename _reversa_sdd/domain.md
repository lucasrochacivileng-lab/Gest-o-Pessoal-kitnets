# Domínio — KitManager Pro (Residencial Rocha)

> Gerado pelo **Detetive** em 2026-12-01. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA

## 1. Quem usa e para quê

O app é a ferramenta de **uma pessoa** (o proprietário, engenheiro civil e servidor público) para:

1. Administrar um pequeno conjunto residencial de **kitnets** ("Residencial Rocha"): unidades, locatários, contratos, aluguéis, despesas da obra e operação 🟢
2. Controlar as **finanças pessoais e profissionais**: salário de servidor ("trabalho"), honorários de **perícias** judiciais, **projetos** complementares de engenharia, cartões de crédito, contas bancárias e **patrimônio** 🟢
3. Ver tudo num **resultado único por segmento** (kitnets, projetos, perícias, trabalho, pessoal) em regime de caixa 🟢

Existe um segundo papel previsto, `KITNET_MANAGER` (gestor só das locações), sem acesso às finanças pessoais 🟢 — mas não há evidência de que esteja em uso 🟡.

## 2. Glossário

| Termo | Significado no sistema | Conf. |
|-------|------------------------|-------|
| **Kitnet / unidade** | Imóvel alugável; status `vaga`, `ocupada`, `manutencao` | 🟢 |
| **Locação / Novo aluguel** | Fluxo que cria locatário + contrato + carnê de recebíveis e ocupa a kitnet | 🟢 |
| **Carnê** | Conjunto de recebíveis mensais gerados para toda a vigência do contrato | 🟢 |
| **Competência** | Mês de referência `YYYY-MM` de uma cobrança | 🟢 |
| **Recebível (cobrança)** | Valor esperado de uma competência (aluguel) ou multa | 🟢 |
| **Baixa / recebimento** | Registro de um `Payment` que abate o saldo do recebível | 🟢 |
| **Recibo** | Número `AAAA-NNNN` sequencial por ano, único | 🟢 |
| **Estorno** | Inativação auditada de um pagamento (com motivo) que devolve o saldo ao recebível | 🟢 |
| **Mês cancelado / vacância** | Recebível `cancelado`: mês que não será cobrado (unidade vaga, mês perdoado, contrato encerrado). Hoje só a rescisão grava esse status — não há ação de "mês perdoado/vago" na interface | 🟢 / 🔴 |
| **Multa de quebra** | Recebível `type: multa_quebra` lançado na rescisão antecipada | 🟢 |
| **Reajuste anual** | Alerta no aniversário do contrato sugerindo IGP-M/IPCA | 🟢 |
| **Segmento (centro de resultado)** | `kitnets`, `projetos`, `pericias`, `trabalho`, `pessoal` | 🟢 |
| **Contexto** | Campo legado anterior ao segmento (`obra` = investimento nas kitnets) | 🟢 |
| **Custeio × Investimento × Financiamento** | Tipo de custo derivado da categoria/contexto (material, solar, obra ⇒ investimento; empréstimo ⇒ financiamento) | 🟢 |
| **Fatura** | Compras de um cartão agrupadas pelo mês de **vencimento** | 🟢 |
| **Ciclo do cartão** | Dia de fechamento + dia de vencimento que decidem em que fatura a compra cai | 🟢 |
| **Pagamento de fatura** (`card_payment`) | Saída do banco que quita o cartão — **não é gasto** | 🟢 |
| **Caixa de Entrada Financeira** | Fila de movimentos capturados (notificações do celular / CSV) aguardando confirmação | 🟢 |
| **Transferência interna** | Pix entre contas próprias — não afeta o resultado | 🟢 |
| **Caixinha / RDB** | Aplicação/resgate no Nubank tratado como transferência interna | 🟢 |
| **Ledger** | Lista única de entradas/saídas confirmadas que alimenta todos os relatórios | 🟢 |
| **Previsão** | Tudo o que se espera entrar/sair no mês, lançado ou não | 🟢 |
| **Conciliação de caixa** | Saldo calculado × saldo real informado por conta bancária | 🟢 |
| **Posição patrimonial** | Avaliação datada (valor × % de participação) de um bem ou dívida | 🟢 |
| **Pendência / notificação** | Alerta derivado do cadastro (aluguel, conta, contrato, reajuste, recebimento de projeto) | 🟢 |
| **"Geral"** | Sentinela de vínculo: custo que cobre todas as unidades (sem rateio) | 🟢 |

## 3. Regras de negócio

### 3.1 Locações e cobrança

| # | Regra | Evidência | Conf. |
|---|-------|-----------|-------|
| RN-01 | Uma kitnet não pode ter dois contratos `ativo` ao mesmo tempo | `contractService.js:109-116` | 🟢 (só no front; não há constraint no banco) |
| RN-02 | Término do contrato não pode ser anterior ao início | `contractService.js:100-104` | 🟢 |
| RN-03 | Ao criar contrato, o carnê inteiro é lançado (1 recebível por competência), idempotente por contrato+competência | `contractService.js:69-83`, índice `records_receivable_contract_competence_uidx` | 🟢 |
| RN-04 | Vencimento = `due_day` (padrão 10) limitado ao último dia do mês | `receivableService.js:70-72` | 🟢 |
| RN-05 | Valor do aluguel nunca negativo; `due_day` ∈ 1..31; `fine_months` ≥ 0 | `contractService.js:129-131` | 🟢 |
| RN-06 | Multa de quebra = `fine_months × aluguel × dias_restantes / dias_totais` (padrão 3 aluguéis, Lei do Inquilinato art. 4º) | `contractService.js:47-63`, RPC | 🟢 |
| RN-07 | Lançar a multa é **opcional** (marcação do usuário) | commit `18ae97a`, RPC `p_launch_fine` | 🟢 |
| RN-08 | Rescisão cancela apenas recebíveis de competência **posterior** ao mês da saída e **sem nenhum pagamento** | RPC `terminate_rental_contract` | 🟢 |
| RN-09 | Rescisão libera a kitnet (`vaga`) e inativa o locatário apenas se não houver outro contrato ativo deles | RPC | 🟢 |
| RN-10 | Rescindir duas vezes devolve o resultado anterior (idempotente) | RPC, `localClient.js:105` | 🟢 |
| RN-11 | Status do recebível: `cancelado` e `pago` vencem `vencido`; `vencido` é calculado (`due_date < hoje` local) | `receivableService.js:13-22` | 🟢 |
| RN-12 | Gravar recebível com status fora de {pendente, parcial, pago, vencido, cancelado} é proibido | `receivableRepository.js:21-29` | 🟢 |

### 3.2 Pagamentos

| # | Regra | Evidência | Conf. |
|---|-------|-----------|-------|
| RN-13 | Valor pago, desconto, multa e juros ≥ 0; líquido = pago − desconto + multa + juros ≥ 0 | RPC, trigger, `validatePayment` | 🟢 |
| RN-14 | Total pago nunca excede o esperado | RPC + trigger | 🟢 |
| RN-15 | Pagamento de R$ 0,00 é um valor válido (mês perdoado); ausência de valor ⇒ saldo em aberto | `receivableService.js:240-247` | 🟢 |
| RN-16 | Recebível `cancelado` não aceita pagamento | RPC, trigger, `mutateLocalPayment` | 🟢 |
| RN-17 | O mesmo `payment_id` repetido com os mesmos dados é replay; com dados diferentes é conflito | RPC | 🟢 |
| RN-18 | Recibo = ano da **data do pagamento** + sequência de 4 dígitos | RPC | 🟢 |
| RN-19 | Correção e estorno exigem justificativa e falham se o pagamento mudou desde a leitura | RPC `amend_receivable_payment` | 🟢 |
| RN-20 | Pagamento estornado não pode ser reativado nem corrigido; vínculo com recebível é imutável | trigger `maintain_payment_balance` | 🟢 |
| RN-21 | Conta de destino do pagamento: payload → recebível → conta padrão do contrato; nome sempre derivado do id | `receivableService.js:261-280` | 🟢 |
| RN-22 | Conta de destino textual padrão no banco é "Mercado Pago" | RPC | 🟢 (fato) / 🔴 (regra de negócio ou resquício?) |

### 3.3 Despesas, cartões e classificação

| # | Regra | Evidência | Conf. |
|---|-------|-----------|-------|
| RN-23 | Despesa sem segmento é custo das kitnets | `resolveExpenseSegment(row,'kitnets')` | 🟢 |
| RN-24 | Vínculo (kitnet/perícia/projeto) depende do segmento; campo escondido é limpo ao salvar | `EntityPage.jsx:191-197` | 🟢 |
| RN-25 | Campos numéricos de formulário não aceitam negativo, salvo `allowNegative` (saldos, ajustes de pagamento) | `EntityPage.jsx:199-206` | 🟢 |
| RN-26 | Duplicidade: mesmo mês e (mesmo valor + mesma kitnet/categoria) ou (mesma descrição + valor ±2%) | `duplicateCheckService.js` | 🟢 |
| RN-27 | Compra no cartão é gasto na **data de vencimento da fatura**; pagamento de fatura não é gasto | `personalMovementClassifier.js`, RPC | 🟢 |
| RN-28 | Fatura identificada pelo mês de vencimento; compra cai na 1ª fatura que fecha após ela | `cardCycleService.js` | 🟢 |
| RN-29 | Importar fatura projeta todas as parcelas restantes; parcela reimportada não duplica (chave estável + tolerância) | `cardStatementImportService.js` | 🟢 |
| RN-30 | Estorno na fatura anula 1-a-1 a compra correspondente (ela entra `ignorar`, não some) | idem | 🟢 |
| RN-31 | Compra já capturada por notificação é "aposentada" (`ignorar`) quando a fatura com o parcelamento é importada | `CreditCards.jsx:348-356` | 🟢 |
| RN-32 | Regra do usuário vence o classificador embutido; 1ª regra por prioridade | `classificationRuleService.js` | 🟢 |
| RN-33 | Reclassificar uma parcela propaga para as parcelas irmãs | `cardInvoiceService.js:54-61`, `CreditCards.jsx:202-204` | 🟢 |
| RN-34 | Cartão adicional Santander 7535 e titular 7909 são a mesma fatura | `cardStatementImportService.js:51-58` | 🟢 |

### 3.4 Caixa de entrada

| # | Regra | Evidência | Conf. |
|---|-------|-----------|-------|
| RN-35 | Só notificações de pacotes bancários conhecidos e com conteúdo financeiro entram | `nubank-parser.ts` | 🟢 |
| RN-36 | Notificação idêntica (pacote+título+texto+horário) é ignorada como duplicata | Edge Function | 🟢 |
| RN-37 | Pix de saída e de entrada de bancos diferentes, mesmo valor, em até 15 min ⇒ transferência interna | Edge Function | 🟢 |
| RN-38 | Extrato CSV: Pix original + estorno com mesmo identificador se anulam; pagamento de fatura e Pix para emissor de cartão são pulados; RDB vira transferência | `bankStatementImportService.js` | 🟢 |
| RN-39 | Só ADMIN confirma/ignora itens da caixa de entrada | RPCs, policy `transactions_admin_access` | 🟢 |
| RN-40 | Confirmação de compra grava status `revisado` | RPC | 🟢 (fato) / 🔴 (efeito: fica fora dos totais do ledger) |

### 3.5 Resultado, previsão e caixa

| # | Regra | Evidência | Conf. |
|---|-------|-----------|-------|
| RN-41 | Resultado é regime de **caixa**: só `pago`/`recebido` entra | `financialLedger.js` | 🟢 |
| RN-42 | Aluguel entra pelo valor **líquido** do pagamento, na data do pagamento | idem | 🟢 |
| RN-43 | Transferências e pagamentos de fatura nunca entram no resultado | idem | 🟢 |
| RN-44 | No mês corrente, a comparação com o mês anterior considera só até o mesmo dia | `monthlyAnalysisService.js:43-47` | 🟢 |
| RN-45 | Previsão: recebimentos de projeto/perícia atrasados "rolam" para o mês atual | `forecastService.js:80-82` | 🟢 |
| RN-46 | Previsão: mês cancelado não gera receita | `forecastService.js:57` | 🟢 |
| RN-47 | Conciliação: compra no cartão não reduz o saldo bancário; pagamento de fatura reduz | `cashReconciliationService.js` | 🟢 |
| RN-48 | Lançamentos sem conta bancária são listados como "falta vincular" | `findUnlinkedTransactions` | 🟢 |

### 3.6 Notificações

| # | Regra | Evidência | Conf. |
|---|-------|-----------|-------|
| RN-49 | Janelas padrão: conta 3 dias, aluguel 5 dias, contrato 30/60 dias (configuráveis por dispositivo) | `notificationService.js:16-23` | 🟢 |
| RN-50 | Não cria alerta duplicado enquanto houver um aberto para o mesmo alvo+tipo | `findExistingNotification` | 🟢 |
| RN-51 | Alerta cujo motivo deixou de existir fecha sozinho como `resolvida` | `syncWithRegisteredData` | 🟢 |
| RN-52 | Confirmar alerta de aluguel registra o pagamento do **saldo em aberto** (não do valor cheio) | `notificationService.js:395-421` | 🟢 |
| RN-53 | Adiar = volta a pendente com `scheduled_for` = amanhã | `snoozeTarget` | 🟢 |
| RN-54 | Envio por e-mail é **simulado** | `notificationDeliveryService.js` | 🟢 |

### 3.7 Patrimônio

| # | Regra | Evidência | Conf. |
|---|-------|-----------|-------|
| RN-55 | Posições são imutáveis; corrigir = registrar nova posição | trigger `validate_wealth_record` | 🟢 |
| RN-56 | Patrimônio líquido só é apurado se todos os bens têm posição válida na data | `wealthService.js:21-35` | 🟢 |
| RN-57 | Somente ADMIN acessa patrimônio (policy restritiva) | migration `20260929132757` | 🟢 |

## 4. Intenções não implementadas / TODOs

| Item | Evidência | Conf. |
|------|-----------|-------|
| Envio real de lembretes por e-mail (Resend via Edge Function) e push PWA | `notificationDeliveryService.js` (`futureProviders`) | 🟢 |
| Importação de extrato de outros bancos além do Nubank | `bankStatementImportService.js` (`provider` parametrizado, só Nubank implementado) | 🟡 |
| Papel `KITNET_MANAGER` com UI própria | Sidebar exibe sempre "Administrador" | 🟡 |
| Entidades `Loan` e `Import` | citadas na RLS, sem tela | 🔴 |

## 5. Dados pessoais/fixos embutidos no código 🟢

- E-mail do proprietário para exibir "Lucas" na Sidebar (`Sidebar.jsx:102`)
- Nomes de contas "Banco Inter - Lucas", "Banco Itaú - Lucas", "Nubank - Conta Lucas" em migration (`20260716022644`)
- Alias de cartão Santander 7535/7909; "Mercado Pago do pai" citado em comentário de migration
- Padrão de conta de destino "Mercado Pago" na RPC de pagamento

São premissas de **instalação única** — o sistema não foi desenhado para múltiplos proprietários 🟡.
