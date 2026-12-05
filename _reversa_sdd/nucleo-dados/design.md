# Núcleo de Dados, Design Técnico

## Interface

| Símbolo | Assinatura | Retorno | Observação |
|---------|-----------|---------|------------|
| `repository.list` | `(entity: string)` | `Promise<Row[]>` | só ativos |
| `repository.create` | `(entity, payload)` | `Promise<Row>` | notifica `entity` |
| `repository.update` | `(entity, id, payload)` | `Promise<Row>` | merge raso |
| `repository.removeSoft` | `(entity, id)` | `Promise<Row>` | `active=false` |
| `repository.payReceivable` | `(receivable, payload)` | `{payment, receivable, receiptNumber, outstandingValue, idempotentReplay}` | notifica Payment, Receivable, Notification |
| `repository.correctPayment` / `reversePayment` | `(payment, values|justification)` | `{payment, receivable}` | idem |
| `repository.terminateContract` | `(contractId, {exitDate, launchFine, fine})` | `{canceledReceivables, fine, fineReceivable}` | notifica Contract, Kitnet, Tenant, Receivable, Notification |
| `repository.exportBackup` / `importBackup` | `()` / `(backup, {expectedRevision})` | backup / `{restored}` | — |
| `repository.resetData` | `()` | db vazio | só local |
| `subscribeToEntityChanges` | `(entities[], cb)` | `unsubscribe()` | debounce 400 ms |
| `parseMoneyInput`, `toCents`, `fromCents`, `addMoney`, `sumMoney`, `subtractMoney` | — | number | centavos inteiros |
| `todayLocalISO`, `currentMonthLocal`, `formatDateBR`, `formatCompetenceBR` | — | string | — |

Formato de linha: `{ ...data, id, active }` (o `id`/`active` da coluna prevalecem) 🟢.

## Fluxo Principal (escrita em nuvem)
1. Tela chama `repository.create/update` (`src/repository/index.js:12-24`).
2. `supabaseDataClient` monta `{id, entity, active, data}` e chama PostgREST (`supabaseDataClient.js:84-123`).
3. Triggers no banco carimbam autor e auditam (ver `database/business-rules.md`).
4. `notifyEntity(entity)` agenda recarga das telas inscritas; Realtime faz o mesmo nos outros dispositivos.

## Fluxos Alternativos
- **Sem Supabase (ou `VITE_SUPABASE_DISABLE=true`, ou testes):** `localClient` lê/escreve o JSON inteiro; seed vem de `mockData.js` na primeira carga.
- **Paginação não avança:** erro "A paginação não avançou" (`supabaseDataClient.js:77`).
- **Erro do PostgREST:** `Error("<contexto>: <mensagem>")`.
- **Pagamento:** códigos `PAYMENT_*` traduzidos; erro de rede avisa que o pagamento "pode ter sido salvo".

## Dependências
- `@supabase/supabase-js` (Auth, PostgREST, RPC, Realtime, Storage)
- `src/data/mockData.js` (seed local)
- `financialMutations.js` (operações financeiras no modo local)

## Decisões de Design Identificadas

| Decisão | Evidência no código | Confiança |
|---------|---------------------|-----------|
| Tabela única JSONB | `supabaseDataClient.js:5-8`, migration `records` | 🟢 |
| Cliente escolhido no carregamento do módulo (não muda em runtime) | `repository/index.js:5` | 🟢 |
| URL e chave anon padrão embutidas | `supabaseClient.js:6-10` | 🟢 |
| Recarga por eventos do navegador além do Realtime | `realtimeSync.js:57-64` | 🟢 |
| Restauração reenvia PDFs com novos caminhos antes da transação | `remoteBackupService.js:57-66` | 🟢 |

## Estado Interno
- `memoryDb` (fallback sem `window`) e `localStorage['@kitmanager/db']` no modo local.
- Conjunto `listeners` e canal único `records-sync` em `realtimeSync.js`; canal removido quando não há ouvintes.
- Contexto React `AuthContext` com `user`, `isAuthenticated`, `isLoading`, `requiresLogin`.

## Observabilidade
Nenhuma telemetria. Erros são lançados para a tela; auditoria de negócio fica no `audit_log` do banco 🟢.

## Riscos e Lacunas
- 🟡 Updates concorrentes em registros genéricos se sobrescrevem (sem versão).
- 🟡 Cada tela carrega listas completas; crescimento do histórico afeta desempenho.
- 🔴 Não há criação automática de `profiles` para novos usuários do Auth — processo de habilitar usuário não está no repositório.
