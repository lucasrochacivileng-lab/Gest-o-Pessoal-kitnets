# Fluxo — nucleo-dados

> Arqueólogo · 2026-12-01 · 🟢 salvo indicação

## Seleção de backend e escrita
```mermaid
flowchart TD
  A[Tela chama repository.X] --> B{isSupabaseEnabled?<br/>URL+chave e não DISABLE e não test}
  B -- sim --> C[supabaseDataClient]
  B -- não --> D[localClient / localStorage '@kitmanager/db']
  C --> E{Operação}
  E -- list --> F[SELECT paginado por id, 500/página, active<>false]
  E -- create --> G[INSERT records id/entity/active/data]
  E -- update --> H[SELECT data → merge raso → UPDATE]
  E -- payReceivable --> I[RPC register_receivable_payment]
  E -- correct/reverse --> J[RPC amend_receivable_payment]
  E -- terminateContract --> K[RPC terminate_rental_contract]
  G & H & I & J & K --> L[notifyEntity entidades afetadas]
  L --> M[listeners com debounce 400ms recarregam telas]
  N[Realtime postgres_changes em records] --> L
```

## Restauração de backup (Supabase)
```mermaid
flowchart TD
  A[Usuário escolhe arquivo] --> B[normalizeRemoteBackup v2 ou legado]
  B --> C{expectedRevision informado?}
  C -- não --> X[Erro: exporte cópia atual antes]
  C -- sim --> D[Valida/decodifica todos os PDFs]
  D --> E[Upload PDFs restored/uuid.pdf]
  E --> F[RPC restore_application_backup]
  F --> G{revisão atual == esperada?}
  G -- não --> Y[Erro: base mudou]
  G -- sim --> H[DELETE + INSERT records/notifications/transactions na mesma transação]
```
