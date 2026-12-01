# Relatórios e Indicadores

## Visão Geral
Transforma os lançamentos em respostas: quanto entrou e saiu no mês e por quê ("Meu mês"), resultado por segmento e por kitnet, gastos por categoria, previsão do mês, extrato, conciliação de saldo bancário, dashboard operacional das locações e exportação.

## Responsabilidades
- Manter um **ledger único** em regime de caixa usado por todas as telas de resultado 🟢
- Comparar meses de forma justa (mês corrente até o mesmo dia) 🟢
- Prever entradas e saídas do mês 🟢
- Montar extrato realizado × pendente 🟢
- Conciliar saldo calculado × real por conta 🟢
- Indicadores operacionais (atraso, ocupação, contratos a vencer, status por unidade) 🟢
- Filtros de mês/segmento persistidos na URL e na sessão 🟢

## Regras de Negócio
- RN-41 Só confirmado entra: Payment de aluguel não estornado; Expense `pago`; PersonalIncome `pago`/`recebido` dos tipos income/expense/card_transaction; projetos/perícias `recebido` 🟢
- RN-42 Aluguel pelo valor líquido (`net_value ?? paid_value`), na `payment_date`, segmento kitnets 🟢
- RN-43 `transfer`, `investment_transfer`, `card_payment` nunca entram no resultado 🟢
- Pagamento "de aluguel" = tem `receivable_id`, `contract_id`, `kitnet_id`, `tenant_id` ou `competence` 🟢
- Data de movimento = `paid_date || date` (PersonalIncome/Expense) 🟢
- Segmento: `segment` válido > `context=obra` ⇒ kitnets > `context` válido > padrão (Expense ⇒ kitnets, demais ⇒ pessoal) 🟢
- Forma de gasto: cartão / pix / boleto / outros (por tipo, `payment_method` ou início da descrição) 🟢
- RN-44 Mês corrente comparado com o anterior só até o dia de hoje 🟢
- Compras de cartão `revisar`/`sugerido` aparecem como prévia "em revisão" nos gastos, fora dos totais 🟢
- Categorias normalizadas por slug com aliases legados (luz ⇒ energia, outros ⇒ outro, material de construção ⇒ material, investimento kitnets ⇒ obra...) 🟢
- Por kitnet: pagamentos resolvem a kitnet pelo recebível/contrato; lançamentos sem kitnet conhecida vão para "Geral" 🟢
- Previsão: aluguel por contrato vigente (recebível pago ⇒ "já recebido"; aberto ⇒ saldo; inexistente ⇒ valor do contrato; cancelado ⇒ nada) 🟢
- RN-45 Previsão: projeto/perícia atrasado rola para o mês atual 🟢
- Previsão: recorrentes repetem o valor mais recente a partir do mês do modelo 🟢
- Extrato: realizados (confirmados) e pendentes separados; data exibida de despesa usa `paid_at` se no mesmo mês 🟢
- Conciliação: janela (`opening_date`, `balance_date`]; compra no cartão não sai do banco; `card_payment` e `expense` pessoal saem; BankMovement `entrada`/`ajuste_entrada` somam, demais subtraem, `transferencia` move entre contas 🟢
- RN-48 Lista o que conta para o saldo mas está sem conta vinculada 🟢
- Dashboard: em atraso usa a mesma regra de status de Recebimentos (parcial vencido conta) 🟢
- Dashboard: "precisa de você" = recebíveis não pagos com vencimento até hoje+3 dias, ordenados por atraso 🟢 (inclui eventuais `cancelado` ativos — hoje só existentes por ajuste de dados 🟡)

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | Meu mês: entradas, saídas, resultado, comparação, tendência 12 meses, gastos por categoria e forma de pagamento | Must | Totais = soma do ledger |
| RF-02 | Consolidado por segmento com detalhe clicável | Must | Soma dos segmentos = global |
| RF-03 | Resultado por kitnet + Geral | Should | — |
| RF-04 | Gastos por categoria com excluídos e motivo | Should | — |
| RF-05 | Previsão do mês em ordem cronológica | Should | — |
| RF-06 | Extrato do mês + varredura de duplicidades | Should | — |
| RF-07 | Caixa: contas, saldos, movimentações avulsas, diferença | Should | — |
| RF-08 | Dashboard "Operação das locações" com navegação por toque | Should | — |
| RF-09 | Exportar relatórios | Could | 🟡 formato não detalhado |
| RF-10 | Filtros de mês/segmento persistentes (URL `month`/`mes`, `segment`) | Should | — |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência no código | Confiança |
|------|--------------------|---------------------|-----------|
| Consistência | Um único ledger para resultado | `financialLedger.js:20-21` | 🟢 |
| Precisão | Ledger e Meu mês em centavos | `financialLedger.js`, `monthlyAnalysisService.js` | 🟢 |
| Precisão | Previsão/caixa/dashboard em ponto flutuante | serviços citados | 🟢 (risco 🟡) |
| Desempenho | Calculado no cliente sobre listas completas | hooks | 🟢 |

## Critérios de Aceitação

```gherkin
Dado em julho um aluguel recebido de R$ 800 com R$ 50 de desconto
E uma despesa paga de R$ 120 da Kitnet 01
E um pagamento de fatura de R$ 1.000
Quando abro Meu mês de julho
Então entradas = R$ 750, saídas = R$ 120 e o pagamento de fatura não aparece

Dado hoje 15/07
Quando comparo julho com junho
Então junho considera só lançamentos até 15/06

Dado um projeto de R$ 4.500 previsto para 20/05 e não recebido, mês atual julho
Quando abro a Previsão de julho
Então ele aparece como "atrasado — rolado para este mês"

Dado uma conta com saldo de partida R$ 1.000 em 01/07 e saldo real R$ 1.500 em 31/07
E um aluguel de R$ 800 recebido nela em 10/07 e uma compra no cartão de R$ 200 em 12/07
Quando abro o Caixa
Então o saldo calculado é R$ 1.800 e a diferença é −R$ 300
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| RF-01, RF-02 | Must | Tela inicial e visão consolidada |
| RF-03..RF-08, RF-10 | Should | Análise |
| RF-09 | Could | Pontual |

## Rastreabilidade de Código

| Arquivo | Função / Classe | Cobertura |
|---------|-----------------|-----------|
| `src/services/financialLedger.js`, `financialClassification.js`, `paymentClassifier.js`, `personalMovementClassifier.js` | ledger | 🟢 |
| `src/services/monthlyAnalysisService.js`, `src/pages/MonthlyAnalysis.jsx` | Meu mês | 🟢 |
| `src/services/segmentConsolidationService.js`, `src/pages/Consolidated.jsx` | consolidado | 🟢 |
| `src/services/kitnetResultService.js`, `src/pages/KitnetResult.jsx` | por kitnet | 🟢 |
| `src/services/categoryReportService.js`, `src/pages/CategoryReport.jsx` | categorias | 🟢 |
| `src/services/forecastService.js`, `src/pages/Forecast.jsx` | previsão | 🟢 |
| `src/services/statementService.js`, `src/pages/Statement.jsx` | extrato | 🟢 |
| `src/services/cashReconciliationService.js`, `src/pages/CashReconciliation.jsx` | caixa | 🟢 |
| `src/services/dashboardService.ts`, `src/modules/dashboard/pages/index.jsx`, `src/components/dashboard/*` | dashboard | 🟢 |
| `src/pages/Reports.jsx` | exportar | 🟡 |
| `src/hooks/useReportFilters.js`, `useFinancialData.js` | filtros/dados | 🟢 |
