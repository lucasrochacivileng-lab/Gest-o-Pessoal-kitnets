# Receitas e Finanças Pessoais

## Visão Geral
Registro de tudo o que entra (aluguel, salário, perícias, projetos, outras receitas) e dos movimentos pessoais (despesas, transferências, cartão), com uma "caixa de entrada de receitas" mensal que mostra recebido × previsto.

## Responsabilidades
- Lançamentos pessoais (`PersonalIncome`) com tipo, status, segmento e categoria 🟢
- Cadastro de perícias (`ExpertReport`) e projetos (`ComplementaryProject`) com previsão de recebimento 🟢
- Rendas recorrentes (salário) 🟢
- Visão mensal de receitas recebidas e previstas 🟢
- Entrada guiada "Adicionar receita" 🟢

## Regras de Negócio
- Tipos: `income`, `expense`, `transfer`, `investment_transfer`, `card_transaction`, `card_payment` 🟢
- Só `pago`/`recebido` entra no resultado; `previsto`/`pendente` são projeção; `revisar`/`ignorar` ficam fora 🟢
- Renda recorrente: modelo mais recente por (contexto, descrição); data = último dia útil (seg–sex) do mês; nasce `previsto` 🟢
- Salário = contexto/segmento `trabalho` (categoria `salario`) 🟢
- Perícia/projeto só vira receita ao ficar `recebido`; a data é `received_date → received_at → expected_payment_date → due_date` 🟢
- Receber perícia/projeto pela entrada guiada grava `status recebido` + data de hoje 🟢
- Receber aluguel pela entrada guiada garante o recebível do mês e usa a mesma baixa de Recebimentos 🟢
- Caixa de receitas do mês: aluguel recebido (Payment), aluguel previsto (saldo de recebíveis não pagos/cancelados), perícias/projetos, renda pessoal `income` exceto revisar/ignorar 🟢
- Transferências entre contas não são receita nem despesa 🟢

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | CRUD de lançamentos pessoais | Must | — |
| RF-02 | Gerar rendas recorrentes do mês | Should | Último dia útil, previsto |
| RF-03 | CRUD de perícias e projetos com conta de recebimento | Must | — |
| RF-04 | Tela Receitas: recebido × previsto do mês com ação "marcar recebido" | Must | Totais batem com o Extrato |
| RF-05 | Entrada guiada de receita (salário, perícia/projeto, aluguel) | Must | — |
| RF-06 | Deep links `/pericias/:id`, `/projetos/:id` | Could | — |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência no código | Confiança |
|------|--------------------|---------------------|-----------|
| Segurança | PersonalIncome, ExpertReport, ComplementaryProject só ADMIN | RLS | 🟢 |

## Critérios de Aceitação

```gherkin
Dado um salário recorrente "Salário servidor" de R$ 9.000 no contexto trabalho
Quando gero as rendas de 2026-08
Então é criado "Salário servidor" previsto em 31/08/2026 (segunda-feira)

Dado 2026-05 cujo último dia (31) é domingo
Quando gero as rendas de 2026-05
Então a data é 29/05/2026

Dado uma perícia de R$ 3.500 prevista para 10/07 e não recebida
Quando abro Receitas de julho
Então ela aparece como prevista e não soma em "recebido"

Dado o aluguel de julho da Kitnet 01 sem recebível gerado
Quando lanço "Adicionar receita → Aluguel" para julho
Então o recebível é gerado e o diálogo de baixa é aberto
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| RF-01, RF-03, RF-04, RF-05 | Must | Receita pessoal/profissional |
| RF-02 | Should | Conveniência |
| RF-06 | Could | Navegação |

## Rastreabilidade de Código

| Arquivo | Função / Classe | Cobertura |
|---------|-----------------|-----------|
| `src/pages/PersonalFinances.jsx` | CRUD pessoal | 🟢 |
| `src/pages/ExpertReports.jsx`, `src/pages/ComplementaryProjects.jsx` | CRUD | 🟢 |
| `src/pages/Income.jsx`, `src/pages/income/AddIncomeModal.jsx` | receitas | 🟢 |
| `src/services/recurringIncomeService.js` | recorrência | 🟢 |
| `src/services/incomeInboxService.js` | visão mensal | 🟢 |
| `src/modules/receivables/services/extraIncomeService.js` | perícias/projetos | 🟢 |
