# Feature 001 — Evolução de Gráficos e Dashboards com Highcharts

## Objetivo
Migrar e expandir toda a camada de visualização de dados do **KitManager Pro** para **Highcharts 11.4.8**, seguindo as diretrizes da skill `reversa-highcharts-visualizer` e a spec `SDD-ANALYTICS-001`.

## Requisitos Funcionais
- **RF-01:** Instalar `highcharts@11.4.8` e `highcharts-react-official`, removendo dependência desnecessária de `recharts` somente após validação completa (ou isolando chunk `highcharts` no Vite).
- **RF-02:** Configurar Highcharts globalmente em `pt-BR` com módulos `highcharts-more`, `treemap`, `sankey`, `exporting`, `export-data`, `accessibility` e `no-data-to-display`.
- **RF-03:** Suporte nativo a Light Mode e Dark Mode observando `.dark` no DOM.
- **RF-04:** Todos os gráficos devem ter tooltips ricos em HTML com valores formatados (`R$`), variações/percentuais, e interação funcional (drill-down por clique, zoom quando temporal, alternância de visualização quando aplicável e menu de exportação PNG/SVG/CSV/Tela cheia).
- **RF-05:** Cobrir as 7 telas analíticas: Dashboard (`/operacao`), Meu Mês (`/`), Categorias (`/gastos-categoria`), Patrimônio (`/patrimonio`), Por Kitnet (`/resultado-kitnets`), Consolidado (`/consolidado`) e Previsão (`/previsao`).
- **RF-06:** Criar testes unitários Vitest para todos os builders de séries gráficas (`src/services/chartDataBuilders.test.js`) e manter 100% dos testes existentes passando + `pnpm build` limpo.

## Critérios de Aceite
- `pnpm test` passa 100% sem regressões.
- `pnpm build` conclui sem erros, com Highcharts em chunk separado `charts`.
- Todos os gráficos renderizam corretamente em desktop e mobile, sem overflow horizontal e com dados reais/mock carregados.
