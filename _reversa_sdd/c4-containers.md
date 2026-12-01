# C4 — Nível 2: Containers

> Arquiteto · 2026-12-01 · 🟢 salvo indicação

```mermaid
flowchart TB
  user(["👤 Proprietário"])
  macro["📱 MacroDroid"]

  subgraph browser["Navegador / PWA instalada"]
    spa["SPA React 18 + Vite<br/>rotas lazy, Tailwind, Recharts<br/>regras de domínio em services/"]
    sw["Service Worker (vite-plugin-pwa)<br/>cache do bundle, autoUpdate"]
    ls[("localStorage<br/>@kitmanager/db (modo local)<br/>preferências por dispositivo")]
  end

  subgraph supa["Supabase — projeto ngtazecajkiescyxlqou"]
    auth["Auth (GoTrue)<br/>e-mail + senha"]
    rest["PostgREST / Data API<br/>RLS por papel"]
    pg[("PostgreSQL<br/>records (JSONB), profiles,<br/>notifications, transactions, audit_log<br/>RPCs + triggers plpgsql")]
    rt["Realtime<br/>publicação supabase_realtime(records)"]
    storage[("Storage<br/>bucket documents (PDF)")]
    edge["Edge Function receive-notification<br/>Deno + service_role"]
  end

  vercel["Vercel CDN"]

  user --> spa
  vercel --> spa
  spa <--> sw
  spa <--> ls
  spa -->|signInWithPassword| auth
  spa -->|select/insert/update + rpc| rest --> pg
  pg --> rt -->|postgres_changes| spa
  spa -->|upload/download/signed URL| storage
  macro -->|POST JSON + Bearer| edge -->|service_role| pg
```

| Container | Tecnologia | Responsabilidade | Conf. |
|-----------|-----------|------------------|-------|
| SPA | React/Vite | UI + regras + relatórios | 🟢 |
| Service Worker | Workbox | Offline do bundle (dados exigem rede no modo Supabase) | 🟢 / 🟡 |
| PostgreSQL | Supabase | Dados, RLS, RPCs financeiras, auditoria | 🟢 |
| Realtime | Supabase | Sincronização entre dispositivos | 🟢 |
| Storage | Supabase | PDFs de locação | 🟢 |
| Edge Function | Deno | Ingestão de notificações bancárias | 🟢 |
