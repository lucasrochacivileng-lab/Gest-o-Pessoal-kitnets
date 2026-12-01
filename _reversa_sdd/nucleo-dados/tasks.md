# Núcleo de Dados, Tarefas de Implementação

## Pré-requisitos
- [ ] Projeto Supabase com migrations aplicadas (`supabase db reset`)
- [ ] Variáveis `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (ou padrões)
- [ ] Bucket `documents` criado com policies (🔴 não versionadas)

## Tarefas

- [ ] T-01, Implementar `repository` com seleção de backend
  - Origem no legado: `src/repository/index.js:1-65`, `src/services/supabaseClient.js:12-18`
  - Critério de pronto: testes rodam em modo local; build usa Supabase
  - Confiança: 🟢
- [ ] T-02, Cliente Supabase com paginação por cursor e merge no update
  - Origem no legado: `src/services/supabaseDataClient.js:64-128`
  - Critério de pronto: `supabaseDataClient.test.js` verde
  - Confiança: 🟢
- [ ] T-03, Cliente local com proteção contra JSON corrompido e cota cheia
  - Origem no legado: `src/services/localClient.js:24-64`
  - Critério de pronto: corrompido gera chave `.corrupted-*` e erro
  - Confiança: 🟢
- [ ] T-04, Sincronização (notify + Realtime + eventos do navegador, debounce 400 ms)
  - Origem no legado: `src/services/realtimeSync.js`, `src/hooks/useEntitySync.js`
  - Critério de pronto: mudança em outra aba recarrega a tela
  - Confiança: 🟢
- [ ] T-05, AuthProvider e AuthGate
  - Origem no legado: `src/app/providers/AuthProvider.jsx`, `src/app/App.jsx`
  - Critério de pronto: sem sessão mostra Login
  - Confiança: 🟢
- [ ] T-06, Backup v2 e restauração com revisão
  - Origem no legado: `src/services/remoteBackupService.js`, RPCs `export/restore_application_backup`
  - Critério de pronto: `remoteBackupService.test.js` + teste pgTAP de restauração
  - Confiança: 🟢
- [ ] T-07, Utilitários de dinheiro e data
  - Origem no legado: `src/services/money.js`, `src/services/dateUtils.js`
  - Critério de pronto: `money.test.js`, `dateUtils.test.js`
  - Confiança: 🟢
- [ ] T-08, EntityPage (formulário declarativo, piso zero, campos condicionais, duplicidade ao criar)
  - Origem no legado: `src/components/ui/EntityPage.jsx:185-230`
  - Critério de pronto: valor "-50" grava 0 em campo sem `allowNegative`
  - Confiança: 🟢

## Tarefas de Teste
- [ ] TT-01, Paginação com 1.001 registros
- [ ] TT-02, Restauração recusada com revisão divergente
- [ ] TT-03, `parseMoneyInput` com separadores de milhar BR/US

## Ordem Sugerida
1. T-07 → T-03 → T-01 (base local testável)
2. T-02 → T-05 → T-04 (nuvem)
3. T-08, T-06

## Lacunas Pendentes (🔴)
- Processo de criação/ativação de perfis de usuário
- Policies do bucket `documents`
