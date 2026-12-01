# ADR-008 — PWA mobile-first com hubs de abas e code-splitting

- **Status:** Aceito · **Data:** 2026-07-14 → 2026-08-02 · **Confiança:** 🟢
- **Evidência:** `vite.config.js` (PWA autoUpdate), commits "feat: hubs com abas em Financeiro e Relatorios", "perf: divide o bundle por pagina (React.lazy)"

## Decisão
App instalável, navegação inferior no celular, menu "Lançar" com entradas guiadas, telas agrupadas em hubs sem mudar URLs, cada tela em chunk próprio.

## Consequências
- ➕ Uso diário pelo celular.
- ➖ Preferências (janelas de alerta, filtros) ficam por dispositivo em `localStorage`.
