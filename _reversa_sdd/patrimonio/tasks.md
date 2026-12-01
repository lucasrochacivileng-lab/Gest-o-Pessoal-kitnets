# Patrimônio, Tarefas de Implementação

## Pré-requisitos
- [ ] Policy restritiva e trigger de validação

## Tarefas
- [ ] T-01, Validações e cálculo
  - Origem no legado: `src/services/wealthService.js`
  - Critério de pronto: `wealthService.test.js`
  - Confiança: 🟢
- [ ] T-02, Segurança e imutabilidade no banco
  - Origem no legado: migration `20260929132757`
  - Critério de pronto: `supabase/tests/wealth_positions.sql`
  - Confiança: 🟢
- [ ] T-03, Tela Patrimônio
  - Origem no legado: `src/pages/Wealth.jsx`
  - Critério de pronto: cadastro, posição, histórico
  - Confiança: 🟢

## Tarefas de Teste
- [ ] TT-01, Líquido não apurado com bem sem posição
- [ ] TT-02, Edição de posição recusada

## Ordem Sugerida
T-02 → T-01 → T-03

## Lacunas Pendentes (🔴)
- Nenhuma
