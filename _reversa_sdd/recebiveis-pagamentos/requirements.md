# Recebíveis e Pagamentos

## Visão Geral
Controla cada cobrança mensal de aluguel (e multas), seus status e a baixa dos pagamentos com recibo numerado, permitindo correção e estorno auditados sem perder o histórico.

## Responsabilidades
- Calcular status exibido e saldos 🟢
- Gerar recebíveis de um mês para contratos vigentes 🟢
- Registrar pagamentos parciais/totais com recibo `AAAA-NNNN` 🟢
- Corrigir e estornar pagamentos mantendo o recebível coerente 🟢
- Resumir "a receber hoje", "em atraso", "próximos 7 dias", "recebido no mês" 🟢

## Regras de Negócio
- RN-11 Precedência de status: cancelado > pago > vencido (`due_date < hoje`) > parcial > pendente 🟢
- RN-12 Só status `pendente`, `parcial`, `pago`, `vencido`, `cancelado` podem ser gravados 🟢
- RN-13 Valores ≥ 0; `net = pago − desconto + multa + juros ≥ 0` 🟢
- RN-14 Pagamento não pode exceder o saldo 🟢
- RN-15 Pagamento R$ 0,00 é válido; sem valor ⇒ saldo em aberto 🟢
- RN-16 Recebível cancelado não aceita pagamento 🟢
- RN-17 Mesmo `payment_id` + mesmos dados ⇒ replay; dados diferentes ⇒ conflito 🟢
- RN-18 Recibo = ano da data de pagamento + sequência anual de 4 dígitos, único 🟢
- RN-19 Correção/estorno exigem motivo e falham se o pagamento mudou 🟢
- RN-20 Estornado é imutável; vínculo com recebível é imutável 🟢
- RN-21 Conta de destino resolvida pelo id; rótulo = nome da conta 🟢
- RN-22 Conta textual padrão "Mercado Pago" quando nada informado 🟢 / 🔴 intenção
- 🔴 O status `cancelado` existe para vacância/mês perdoado, mas não há ação na interface para aplicá-lo fora da rescisão (status é somente leitura no formulário) `[Revisor]`
- Multa por atraso é **opcional** (marcável), não somada automaticamente 🟢
- Geração do mês considera contratos `ativo` (ou sem status) com competência dentro da vigência 🟢

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | Listar recebíveis com contrato, kitnet, locatário e histórico | Must | Cada linha mostra pagamentos em ordem decrescente |
| RF-02 | Filtrar por status, kitnet, contrato, locatário, competência e busca | Must | "Este mês" usa o mês selecionado nos chips |
| RF-03 | Gerar recebíveis do mês | Must | Não duplica |
| RF-04 | Registrar pagamento (parcial/total) com desconto, multa, juros, data, forma, conta | Must | Recibo exibido |
| RF-05 | Corrigir pagamento com motivo | Must | Recebível recalculado |
| RF-06 | Estornar pagamento com motivo | Must | Saldo volta ao recebível |
| RF-07 | Editar valor/vencimento/competência do recebível | Should | Status inválido recusado |
| RF-08 | Excluir/restaurar recebível (lógico) | Could | — |
| RF-09 | Cards de resumo | Should | "Em atraso" inclui parciais vencidos |
| RF-10 | Cobrar via WhatsApp a partir do recebível | Should | Link wa.me |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência no código | Confiança |
|------|--------------------|---------------------|-----------|
| Consistência | Baixa atômica com `FOR UPDATE` e advisory locks | RPC `register_receivable_payment` | 🟢 |
| Disponibilidade | Repetir a mesma baixa após falha de rede é seguro (idempotente) | RPC | 🟢 |
| Auditoria | Toda escrita em Payment/Receivable vai ao `audit_log` com origem e justificativa | `write_record_audit` | 🟢 |
| Segurança | RPC exige `auth.uid()` | RPC | 🟢 |

## Critérios de Aceitação

```gherkin
Dado um recebível de R$ 800 sem pagamentos
Quando registro R$ 500 em 05/07/2026
Então ele fica parcial com saldo R$ 300 e o recibo é 2026-NNNN

Dado o mesmo recebível com saldo R$ 300
Quando tento registrar R$ 400
Então recebo "O valor pago nao pode ser maior que o saldo restante." e nada é gravado

Dado uma baixa enviada e a conexão caiu
Quando reenvio a mesma baixa com o mesmo payment_id e os mesmos valores
Então recebo o mesmo recibo, sem pagamento duplicado

Dado um pagamento de R$ 800 que quitou o recebível
Quando estorno informando o motivo "Pix devolvido"
Então o pagamento fica estornado, o recebível volta a pendente e o alerta de aluguel reabre

Dado um recebível cancelado
Quando tento registrar pagamento
Então recebo PAYMENT_RECEIVABLE_NOT_FOUND
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| RF-01, RF-03, RF-04, RF-05, RF-06 | Must | Receita principal |
| RF-02, RF-07, RF-09, RF-10 | Should | Operação diária |
| RF-08 | Could | Raro |

## Rastreabilidade de Código

| Arquivo | Função / Classe | Cobertura |
|---------|-----------------|-----------|
| `src/modules/receivables/services/receivableService.js` | status, geração, baixa, resumo | 🟢 |
| `src/modules/receivables/repository/receivableRepository.js` | guarda de status | 🟢 |
| `src/modules/receivables/hooks/useReceivables.js` | estado da tela | 🟢 |
| `src/modules/receivables/pages/ReceivablesPage.jsx` + componentes | UI | 🟡 |
| `src/pages/Payments.jsx` | correção/estorno | 🟢 |
| `src/services/financialMutations.js` | modo local | 🟢 |
| RPCs `register_receivable_payment`, `amend_receivable_payment`; trigger `maintain_payment_balance` | banco | 🟢 |
