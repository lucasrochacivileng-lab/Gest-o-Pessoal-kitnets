# Despesas

## Visão Geral
Registro das despesas diretas (contas das kitnets, obra, custos de perícias/projetos/trabalho/pessoal pagos por boleto ou Pix), com geração mensal de recorrentes, alerta de duplicidade e visão por forma de pagamento, categoria e segmento. A tela também exibe as faturas de cartão do mês (módulo Cartões).

## Responsabilidades
- Lançar despesas por segmento com vínculo opcional (kitnet, perícia, projeto) 🟢
- Gerar recorrentes do mês 🟢
- Avisar duplicidade ao criar e listar duplicidades do histórico 🟢
- Resumir por forma de pagamento (boleto/Pix/outros), categoria e segmento 🟢
- Entrada guiada pelo botão "Lançar" (despesa direta, pessoal, pagamento de fatura) 🟢

## Regras de Negócio
- RN-23 Sem segmento ⇒ kitnets 🟢
- RN-24 Vínculo condicional ao segmento; vínculo escondido é limpo ao salvar 🟢
- RN-25 Valor nunca negativo 🟢
- RN-26 Duplicidade: mesmo mês e (mesmo valor + mesma kitnet) ou (mesma descrição + mesma kitnet + valor ±2%) 🟢
- Recorrente: modelo = lançamento mais recente com `recurring=true` por (kitnet, descrição); replicado no mesmo dia (limitado ao mês), status `pendente`, mantendo segmento/vínculos/forma de pagamento 🟢
- Só `pago` entra no resultado; `pendente` gera alerta de conta (módulo Notificações) 🟢
- Forma de pagamento é **seletor** (boleto/pix/…) para não cair em "Outros" por texto livre 🟢
- Pagamento de fatura de cartão é gravado como `PersonalIncome type card_payment` (não é despesa) 🟢
- Despesa pessoal pela entrada guiada é `PersonalIncome type expense` 🟢
- `kitnet_id = 'geral'` significa custo comum a todas as unidades 🟢

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | CRUD de despesas com data, segmento, categoria, descrição, valor, conta, forma de pagamento, status, recorrência | Must | — |
| RF-02 | Gerar recorrentes de um mês | Must | Não duplica a mesma (kitnet, descrição) no mês |
| RF-03 | Aviso de duplicidade ao criar | Should | Mostra o lançamento conflitante |
| RF-04 | Cards Boleto/Pix/Outros clicáveis filtrando a lista | Should | — |
| RF-05 | Chips por categoria e segmento com total do mês | Should | — |
| RF-06 | Entrada guiada (Lançar → Adicionar despesa) | Must | Grava na entidade certa conforme o tipo |
| RF-07 | Pagamento de fatura sugere o saldo devedor do cartão | Should | Valor pré-preenchido |
| RF-08 | Correção pontual de forma de pagamento (Configurações) | Could | Idempotente |
| RF-09 | Deep link `/despesas/:id` | Could | Abre o item |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência no código | Confiança |
|------|--------------------|---------------------|-----------|
| Auditoria | Expense entra no `audit_log` | `write_record_audit` | 🟢 |
| Segurança | KITNET_MANAGER enxerga todas as Expense, inclusive de outros segmentos | RLS | 🟢 |

## Critérios de Aceitação

```gherkin
Dado uma despesa recorrente "Água" da Kitnet 01 em 05/06/2026 por R$ 90
Quando gero as recorrentes de 2026-07
Então é criada "Água" da Kitnet 01 em 05/07/2026, R$ 90, pendente, recorrente

Dado "Internet SPNET" R$ 129,90 da Kitnet 02 em julho
Quando lanço "Internet SPNET" R$ 130,00 da Kitnet 02 em julho
Então vejo aviso de possível duplicidade

Dado duas contas "Equatorial" em maio de R$ 896,76 e R$ 672,14
Quando abro a varredura de duplicidades
Então elas NÃO aparecem como duplicadas

Dado o segmento "Perícias" com perícia vinculada
Quando troco o segmento para "Kitnets" e salvo
Então o vínculo de perícia é gravado vazio
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| RF-01, RF-02, RF-06 | Must | Custo do negócio |
| RF-03, RF-04, RF-05, RF-07 | Should | Qualidade do dado |
| RF-08, RF-09 | Could | Pontual |

## Rastreabilidade de Código

| Arquivo | Função / Classe | Cobertura |
|---------|-----------------|-----------|
| `src/pages/Expenses.jsx` | tela | 🟡 |
| `src/pages/expenses/AddExpenseModal.jsx` | entrada guiada | 🟢 |
| `src/services/recurringExpenseService.js` | recorrência | 🟢 |
| `src/services/duplicateCheckService.js` | duplicidade | 🟢 |
| `src/services/paymentMethodFixService.js` | correção | 🟢 |
| `src/services/categoryCatalog.js` | categorias | 🟢 |
