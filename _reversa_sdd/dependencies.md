# Dependências — KitManager Pro

> Gerado pelo **Scout** em 2026-12-01. Fonte: `package.json`, `vite.config.js`, Edge Function. 🟢 salvo indicação.

## Gerenciador de pacotes

- `packageManager: pnpm@11.7.0` e `pnpm-lock.yaml` presentes 🟢
- `package-lock.json` também presente e o CI usa `npm ci` / `npm test` 🟢 → **dois lockfiles convivendo** (risco de divergência de versões entre dev e CI) 🟡

## Produção (`dependencies`)

| Pacote | Versão | Uso no app |
|--------|--------|------------|
| `react` / `react-dom` | ^18.3.1 | UI |
| `react-router-dom` | ^6.28.1 | Rotas, `useSearchParams` para filtros |
| `@supabase/supabase-js` | ^2.110.0 | Auth, PostgREST, RPC, Realtime, Storage |
| `recharts` | ^3.3.0 | Gráficos (dashboard, relatórios) — chunk próprio > 2 MB |
| `xlsx` | ^0.18.5 | Leitura de faturas de cartão (XLSX/CSV) |
| `date-fns` | ^4.1.0 | Datas (uso pontual) 🟡 |
| `lucide-react` | ^0.468.0 | Ícones |
| `clsx` | ^2.1.1 | Classes CSS |
| `vite` / `@vitejs/plugin-react` | ^5.4.11 / ^4.3.4 | Build (listados como dependência de produção) 🟡 |

## Desenvolvimento (`devDependencies`)

| Pacote | Versão |
|--------|--------|
| `vitest` | ^2.1.8 |
| `tailwindcss` | ^3.4.17 |
| `postcss` / `autoprefixer` | ^8.4.49 / ^10.4.20 |
| `vite-plugin-pwa` | ^1.3.0 |

## Backend (Deno / Supabase)

| Dependência | Origem |
|-------------|--------|
| `jsr:@supabase/supabase-js@2` | Edge Function `receive-notification` |
| `jsr:@supabase/functions-js/edge-runtime.d.ts` | tipos do runtime |
| Extensões/recursos Postgres | `gen_random_uuid()`, `pg_advisory_xact_lock`, publicação `supabase_realtime` |

## Dependências críticas e riscos

| Dependência | Risco | Confiança |
|-------------|-------|-----------|
| `xlsx@0.18.5` (npm) | Versão do registro npm está congelada; o projeto SheetJS publica correções fora do npm. Lê arquivos fornecidos pelo próprio usuário, o que reduz a exposição | 🟡 |
| Supabase (plano gratuito) | Projeto pausa por inatividade — mitigado pelo workflow de keep-alive | 🟢 |
| `vite` em `dependencies` | Sem impacto funcional; apenas organização | 🟢 |

## Scripts (`package.json`)

| Script | Comando |
|--------|---------|
| `dev` | `vite` |
| `build` | `vite build` |
| `preview` | `vite preview` |
| `test` | `vitest run` |
| `check` | `pnpm run test && pnpm run build` |
