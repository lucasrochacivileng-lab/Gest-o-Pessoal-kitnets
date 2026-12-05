# Inventário — KitManager Pro (Residencial Rocha)

> Gerado pelo **Scout** (Reversa) em 2026-12-01. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA

## 1. Visão geral

| Item | Valor |
|------|-------|
| Nome técnico | `kitmanager-pro` v0.1.0 (`package.json`) 🟢 |
| Nome de produto | **Residencial Rocha — Gestão patrimonial** (`index.html`, `vite.config.js` manifest PWA) 🟢 |
| Propósito | ERP web/PWA de um único proprietário para gerir kitnets (locações, aluguéis, despesas) **e** as finanças pessoais/profissionais dele (salário, perícias, projetos, cartões, patrimônio) 🟢 |
| Tipo | SPA React + PWA instalável, backend 100% Supabase (Postgres + RLS + RPC + Edge Function) 🟢 |
| Idade do histórico Git | 91 commits, de 2026-07-11 a 2026-11-23 🟢 |
| Tamanho | ~25,9 mil linhas (src + supabase), 212 arquivos rastreados (sem lockfiles/imagens) 🟢 |

## 2. Linguagens

| Linguagem | Arquivos | Observação |
|-----------|---------:|------------|
| JavaScript JSX | 68 | Telas e componentes React 🟢 |
| JavaScript | 97 | Serviços de domínio, hooks, testes 🟢 |
| TypeScript | 7 | `dashboardService.ts`, `financialService.ts`, `dashboardRepository.ts`, `useDashboard.ts`, Edge Function 🟢 |
| SQL (plpgsql) | 27 | 19 migrations, 6 testes pgTAP, seed, 1 fix manual 🟢 |
| CSS | 5 | Tokens (`variables.css`, `theme.css`), Tailwind 🟢 |

Mistura JS/TS sem `tsconfig.json`: os `.ts` são compilados pelo Vite sem checagem de tipos 🟡.

## 3. Estrutura de pastas (resumo)

```
.
├── index.html                 # shell HTML (pt-BR, "Residencial Rocha")
├── src/
│   ├── main.jsx               # bootstrap React + registro do service worker
│   ├── app/                   # App (AuthGate), providers (Auth, Router, Toaster), rotas
│   ├── layouts/               # AppLayout + Sidebar (menu, bottom-nav mobile, "Lançar")
│   ├── components/
│   │   ├── ui/                # EntityPage (CRUD genérico, 665 l.), HubLayout (abas), ModalShell...
│   │   ├── dashboard/         # cards e gráficos (Recharts)
│   │   └── financial/         # filtros e detalhes de relatório
│   ├── modules/               # domínios "modularizados"
│   │   ├── receivables/       # recebíveis: types, repository, services, hooks, components, page
│   │   ├── contracts/         # contratos/locações: service + página
│   │   ├── kitnets/           # unidades
│   │   ├── notifications/     # central de pendências/lembretes
│   │   ├── dashboard/         # "Operação das locações"
│   │   └── tenants/           # (página não roteada — código morto)
│   ├── pages/                 # demais telas (Despesas, Cartões, Caixa de Entrada, Relatórios...)
│   ├── services/              # 45 serviços de domínio puros + clientes de dados
│   ├── repository/            # fachada de persistência (Supabase x localStorage)
│   ├── hooks/                 # useEntitySync, useFinancialData, useReportFilters, useDashboard
│   ├── data/mockData.js       # seed do modo local
│   ├── pwa/                   # registro do service worker
│   └── styles/                # tokens/tema
├── supabase/
│   ├── migrations/            # 19 migrations (fonte versionada do schema)
│   ├── functions/receive-notification/  # Edge Function (webhook MacroDroid) + parser
│   ├── tests/                 # pgTAP (RLS, núcleo financeiro, patrimônio)
│   ├── fixes/                 # SQL pontual (forma de pagamento)
│   └── seed.sql, config.toml
├── docs/                      # 8 análises/auditorias anteriores (set/2026)
├── .github/workflows/         # PR checks, testes do banco, keep-alive do Supabase
└── public/                    # ícones PWA e marca
```

## 4. Pontos de entrada

| Caminho | Tipo | Observação |
|---------|------|------------|
| `src/main.jsx` | App | Monta `<App/>` e importa `pwa/registerServiceWorker.js` 🟢 |
| `src/app/App.jsx` | Auth gate | Com Supabase ativo exige login; modo local abre direto 🟢 |
| `src/app/routes/AppRoutes.jsx` | Roteador | 34 rotas, telas carregadas via `React.lazy`; hubs com abas "Financeiro" e "Relatórios" 🟢 |
| `supabase/functions/receive-notification/index.ts` | HTTP (Deno) | Webhook `POST` autenticado por token (hash SHA-256 embutido) 🟢 |

### Mapa de rotas (telas)

| Rota | Tela | Hub |
|------|------|-----|
| `/` e `/visao-geral` | Meu mês (`MonthlyAnalysis`) | Relatórios |
| `/operacao` | Dashboard de locações | — |
| `/receitas` `/caixa-entrada` `/recebimentos[/:id]` `/despesas[/:id]` `/pagamentos` `/extrato` `/caixa` `/financas-pessoais` | Hub Financeiro | Financeiro |
| `/consolidado` `/resultado-kitnets` `/gastos-categoria` `/previsao` `/relatorios` `/patrimonio` | Hub Relatórios | Relatórios |
| `/kitnets` `/locacoes` `/contratos/:id` (`/locatarios`, `/contratos` → redirect) | Imóveis | — |
| `/obra` `/pericias[/:id]` `/projetos[/:id]` | Obra e trabalho | — |
| `/cartoes` `/regras-classificacao` `/documentos` `/notificacoes` `/configuracoes` | Ajustes | — |
| `*` | redirect para `/` | — |

## 5. Configuração e ambientes

| Arquivo | Conteúdo |
|---------|----------|
| `.env.example` | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` 🟢 |
| `src/services/supabaseClient.js` | URL e chave **anon** padrão embutidas; `VITE_SUPABASE_DISABLE=true` força modo local; testes sempre em modo local 🟢 |
| `vercel.json` | rewrite SPA `/(.*) → /index.html` 🟢 |
| `vite.config.js` | PWA `autoUpdate`, manifest pt-BR, `manualChunks` (react, charts, icons) 🟢 |
| `.mcp.json` | MCP do Supabase apontando para o projeto `ngtazecajkiescyxlqou` 🟢 |
| `.claude/launch.json` | perfis `dev` (5199) e `preview` (5200) 🟢 |

Preferências do usuário ficam no `localStorage` do navegador (não sincronizam entre dispositivos) 🟢:
`@kitmanager/db` (modo local), `@kitmanager/settings`, `@kitmanager/notification-settings`, chave de "pendências exibidas hoje"; filtros de relatório no `sessionStorage`.

## 6. CI/CD

| Workflow | Gatilho | O que faz |
|----------|---------|-----------|
| `pull-request.yml` | PR → `main` | `npm ci`, `npm test`, `npm run build` (Node 22) 🟢 |
| `supabase-database.yml` | PR/push tocando `supabase/**` | Reconstrói o banco e roda pgTAP 🟢 |
| `manter-supabase-ativo.yml` | cron a cada 3 dias | `GET /rest/v1/records` com a chave publishable para o plano gratuito não pausar 🟢 |

Deploy: push em `main` → Vercel (descrito no README) 🟡 (não há workflow de deploy no repositório).

## 7. Banco de dados (superficial — detalhes no Data Master)

- Modelo **documento-em-tabela**: quase todas as entidades vivem em `public.records (id, entity, active, data jsonb)` 🟢
- Tabelas relacionais próprias: `profiles`, `notifications`, `transactions`, `audit_log` 🟢
- 27 arquivos SQL; lógica financeira crítica em RPCs/triggers plpgsql 🟢

## 8. Testes

| Tipo | Quantidade | Local |
|------|-----------:|-------|
| Vitest (unidade de serviços/telas) | 39 arquivos | `src/**/*.test.js` 🟢 |
| Deno test (parser) | 1 | `supabase/functions/receive-notification/nubank-parser.test.ts` 🟢 |
| pgTAP | 6 | `supabase/tests/*.sql` 🟢 |

Cobertura estimada: praticamente todos os serviços puros de `src/services` têm teste; telas grandes (`Expenses.jsx`, `CreditCards.jsx`, `EntityPage.jsx`, `contracts/pages`) têm pouca ou nenhuma cobertura 🟡.

## 9. Candidatos a código morto 🟡

| Arquivo | Motivo |
|---------|--------|
| `src/pages/Tenants.jsx` | Não é importado; `/locatarios` redireciona para `/locacoes` |
| `src/modules/tenants/pages/index.jsx` | Não é importado por nenhuma rota |
| `src/pages/GenericModule.jsx` | Não é importado |
| `src/components/dashboard/OverdueAlert.jsx` | Não é importado |
| `src/services/cashflowService.js` | Só usado pelo próprio teste |
| `receivableRepository.listOverdue/listPending/listPaid/getNextReceiptNumber` | Nenhum chamador |

## 10. Documentação pré-existente

`README.md`, `FINAL_REPORT.md`, `PROMPT_PARA_IA.md`, `supabase/migrations/README.md` e 8 documentos em `docs/` (análise funcional, usabilidade financeira, auditoria técnica, inventário de fontes de dados, segurança do núcleo financeiro, MacroDroid, "Meu mês e Patrimônio"). Foram usados como **evidência secundária** — vários achados de `docs/ANALISE_FUNCIONAL_2026-09-25.md` já aparecem corrigidos no código atual 🟢.
