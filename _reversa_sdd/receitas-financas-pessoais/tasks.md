# Receitas e Finanças Pessoais, Tarefas de Implementação

## Pré-requisitos
- [ ] Recebíveis e baixa disponíveis

## Tarefas
- [ ] T-01, CRUD PersonalIncome com tipos/status/segmentos
  - Origem no legado: `src/pages/PersonalFinances.jsx:20-127`
  - Critério de pronto: lançamento aparece nos relatórios quando confirmado
  - Confiança: 🟢
- [ ] T-02, Perícias e projetos
  - Origem no legado: `src/pages/ExpertReports.jsx`, `src/pages/ComplementaryProjects.jsx`
  - Critério de pronto: previsão gera alerta no dia
  - Confiança: 🟢
- [ ] T-03, Renda recorrente
  - Origem no legado: `src/services/recurringIncomeService.js`
  - Critério de pronto: `recurringIncomeService.test.js`
  - Confiança: 🟢
- [ ] T-04, Caixa de receitas do mês
  - Origem no legado: `src/services/incomeInboxService.js`, `src/pages/Income.jsx`
  - Critério de pronto: `incomeInboxService.test.js`
  - Confiança: 🟢
- [ ] T-05, Entrada guiada
  - Origem no legado: `src/pages/income/AddIncomeModal.jsx`
  - Critério de pronto: três tipos funcionando
  - Confiança: 🟢

## Tarefas de Teste
- [ ] TT-01, Último dia útil com fim de semana
- [ ] TT-02, Parcial de aluguel aparece como recebido + previsto

## Ordem Sugerida
T-01 → T-02 → T-03 → T-04 → T-05

## Lacunas Pendentes (🔴)
- Nenhuma bloqueante
