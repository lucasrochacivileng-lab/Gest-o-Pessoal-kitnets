# C4 — Nível 1: Contexto

> Arquiteto · 2026-12-01 · 🟢 salvo indicação

```mermaid
flowchart TB
  owner(["👤 Proprietário (ADMIN)<br/>engenheiro, locador, servidor, perito"])
  manager(["👤 Gestor de locações (KITNET_MANAGER)<br/>🟡 previsto, sem evidência de uso"])
  tenant(["👤 Locatário<br/>recebe cobrança pelo WhatsApp"])

  system["🏠 Residencial Rocha / KitManager Pro<br/>PWA de gestão das kitnets + finanças pessoais"]

  macro["📱 MacroDroid no celular do proprietário"]
  banks["🏦 Apps bancários<br/>Nubank, Inter, Itaú, Caixa, Mercado Pago"]
  whatsapp["💬 WhatsApp"]
  files["📄 Arquivos: extrato CSV Nubank, faturas XLSX/CSV, PDFs"]
  supabase["☁️ Supabase (BaaS)"]
  vercel["▲ Vercel (hospedagem)"]
  github["🐙 GitHub Actions"]

  owner -->|usa no navegador/celular| system
  manager -.->|usaria só locações| system
  system -->|links wa.me com cobrança| whatsapp --> tenant
  banks -->|notificações push| macro -->|HTTPS POST + token| supabase
  owner -->|upload| files --> system
  system <-->|Auth, dados, RPC, Realtime, Storage| supabase
  vercel -->|serve o bundle| system
  github -->|testes, pgTAP, keep-alive| supabase
```
