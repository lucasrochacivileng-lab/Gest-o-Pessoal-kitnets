# ADR-001 — Persistência em tabela única `records` (documento JSONB)

- **Status:** Aceito (retroativo) · **Data:** 2026-07-08 · **Confiança:** 🟢
- **Evidência:** `supabase/migrations/20260708102302_records.sql` ("junto com a cópia dos dados das tabelas relacionais legadas"), `src/services/supabaseDataClient.js:5-8`

## Contexto
O app nasceu como reconstrução do "KitManager" fora da plataforma Base44 (README). O banco remoto tinha tabelas relacionais (properties, tenants, contracts, receivables...). O front-end era livre em campos (formulários criam campos dinâmicos) e já funcionava sobre `localStorage`.

## Decisão
Migrar tudo para `public.records (id, entity, active, data jsonb)`, preservando qualquer campo criado pelos formulários, com a mesma interface do cliente local.

## Alternativas consideradas
- Manter tabelas relacionais por entidade (exigiria migração a cada campo novo). 🟡
- Backend próprio. 🟡

## Consequências
- ➕ Paridade total entre modo local e nuvem; evolução de campos sem migration.
- ➖ Integridade só por código/trigger/índice parcial; sem FKs; consultas e somas em JSON; vocabulários de status divergiram (ex.: 27% de recebíveis com status inválido — comentário em `receivableRepository.js:13-20`).
- ➖ Lógica crítica teve de voltar ao banco via triggers/RPC (ADR-003).
