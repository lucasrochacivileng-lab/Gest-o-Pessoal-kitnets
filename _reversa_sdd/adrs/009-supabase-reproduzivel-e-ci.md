# ADR-009 — Schema reproduzível, migrations versionadas e pgTAP no CI

- **Status:** Aceito · **Data:** 2026-08-12 → 2026-08-20 · **Confiança:** 🟢
- **Evidência:** `supabase/migrations/README.md`, commits "chore: make Supabase schema reproducible", "ci: run Supabase SQL through pgTAP", "docs(db): recupera as 5 migrations que so existiam no banco"

## Decisão
Toda mudança de banco vira migration via CLI; nunca pelo SQL Editor; PR que toca `supabase/` reconstrói o banco e roda testes; `db push --dry-run` antes de promover.

## Consequências
- ➕ Banco recriável do zero e testado.
- ➖ Duas migrations quase idênticas (`financial_notification_inbox` e `financial_inbox_confirm_fix`) e scripts em `fixes/` fora da sequência. 🟡
