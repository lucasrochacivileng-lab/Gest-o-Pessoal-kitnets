# SDD Spec — Domínio de Gráficos e Dashboards Interativos

- **ID:** `SDD-ANALYTICS-001`
- **Status:** Aprovado para ciclo Forward (`_reversa_forward/001-highcharts-dashboards`)
- **Motor Alvo:** Highcharts 11.4.8 (`highcharts` + `highcharts-react-official`)
- **Escopo:** Todas as 7 telas analíticas do KitManager Pro

---

## 1. Dashboard Operacional das Kitnets (`/operacao`)
- **Fonte:** `dashboardService.getDashboardData()` (`src/services/dashboardService.ts:72-183`) 🟢 CONFIRMADO
- **Regra de negócio:** Exibe somente o segmento `kitnets` (realizado nos últimos 6 meses e despesas do mês atual). 🟢 CONFIRMADO
- **Gráficos & Interatividade:**
  1. **Receitas × Despesas + Linha de Margem/Lucro (`RevenueChart.jsx`):**
     - Gráfico combinado `column` (Receitas `#059669`, Despesas `#dc2626`) + linha opcional de **Resultado líquido** (`spline`, `#2563eb`), tooltip compartilhado com variação e margem %, zoom horizontal (`zoomType: 'x'`), toggle de série na legenda e **clique no mês** abrindo `/extrato?mes=YYYY-MM`.
  2. **Evolução do Lucro (`ProfitChart.jsx`):**
     - `areaspline` com **zonas de cor** (verde/azul acima de zero, vermelho abaixo de zero), `plotLines` na linha zero e na **média dos 6 meses**, valor do mês atual e variação vs mês anterior destacados no cabeçalho, **clique no mês** abrindo `/extrato?mes=YYYY-MM`.
  3. **Despesas por Categoria (`ExpenseChart.jsx`):**
     - Alternador **Barras horizontais / Treemap** (Highcharts `bar` e `treemap`): barras ordenadas do maior para o menor com valor + % do total na ponta; modo Treemap mostra proporção visual instantânea. **Clique na categoria** abre `/despesas?tag=<cat>&mes=<month>` (e "Outros" abre `/despesas?mes=<month>`).
  4. **Aluguéis do Mês (`OccupancyChart.jsx`):**
     - Preserva o grid clicável de status por unidade (com barra de progresso de adimplência/recebimento no topo para leitura instantânea).

## 2. Meu Mês / Visão Geral (`/` e `/visao-geral`)
- **Fonte:** `buildMonthlyAnalysis(data, filters)` (`src/services/monthlyAnalysisService.js:7-44`) 🟢 CONFIRMADO
- **Gráficos & Interatividade:**
  1. **Entradas × Gastos (12 meses):** Colunas agrupadas + linha de resultado líquido opcional, crosshair compartilhado, formatação `R$` nos eixos, zoom horizontal e **clique no mês** atualiza `filters.setMonth(month)` diretamente!
  2. **Resultado Mensal (12 meses):** `areaspline` com zonas positivo/negativo, linha de média 12m, destaque do mês selecionado (`plotBands`/marker) e **clique no mês** muda o mês selecionado.
  3. **Composição das Entradas por Segmento (12 meses):** Colunas empilhadas (`stacking: 'normal'`) com alternador `R$ / %` (`stacking: 'percent'`), legendas clicáveis e **clique** filtra o mês/segmento.
  4. **Fluxo Financeiro do Mês (Sankey — novo!) + Onde Gastei (Treemap / Barras):**
     - **Sankey** mostrando como o dinheiro flui das **origens de entrada por segmento** → **Caixa do Mês** → **Top categorias de gasto + Saldo retido** (quando positivo).
     - **Onde gastei no mês** com alternador **Lista clicável / Treemap interativo**; clicar numa categoria filtra a seção `Composição do mês` e rola suavemente até ela.

## 3. Gastos por Categoria (`/gastos-categoria`)
- **Fonte:** `buildCategoryReport` + `buildCategoryTrend` (`src/services/categoryReportService.js:43-71`) 🟢 CONFIRMADO
- **Gráficos & Interatividade:**
  1. **Visão Geral de Categorias (novo!):** Gráfico Highcharts interativo com alternador **Treemap / Barras horizontais** exibindo todas as categorias do mês; clicar numa categoria seleciona-a e abre tanto a composição quanto a evolução de 6 meses.
  2. **Evolução da Categoria (6 meses):** Highcharts `column` + linha tracejada de média 6m, rótulos de dados em `R$`, variação % em relação à média no tooltip, e **clique numa barra** troca para aquele mês!

## 4. Patrimônio (`/patrimonio`)
- **Fonte:** `buildWealthHistory(assets, valuations, month)` (`src/services/wealthService.js:36-44`) 🟢 CONFIRMADO
- **Regra crítica preservada:** Sem avaliação, o ponto fica `null` (`connectNulls: false`), nunca interpolando valores fictícios. 🟢 CONFIRMADO
- **Gráficos & Interatividade:**
  1. **Evolução Patrimonial (12 meses):** Gráfico combinado Highcharts mostrando **Patrimônio Líquido** (`areaspline`, linha principal) + séries opcionais **Ativos** (verde) e **Dívidas** (vermelho) na legenda, tooltip mostrando se contém valores transportados (`carried`), clique no mês seleciona o mês.
  2. **Alocação por Tipo de Ativo (novo!):** Gráfico `pie` (donut) interativo da composição dos ativos na data selecionada (Imóvel, Investimento, Saldo em conta, Outro bem), com total no centro e destaque da participação %.

## 5. Resultado por Kitnet (`/resultado-kitnets`) — Novos Gráficos
- **Fonte:** `buildKitnetResults` (`src/services/kitnetResultService.js:3-15`) 🟢 CONFIRMADO
- **Gráficos & Interatividade:**
  1. **Rentabilidade por Unidade:** Barras agrupadas horizontais/verticais (Aluguel × Despesas × Resultado líquido por kitnet) com linha zero, ordenável por **Nome** ou **Maior Resultado**, e tooltip exibindo **Margem operacional (%)**.

## 6. Consolidado por Segmento (`/consolidado`) — Novos Gráficos
- **Fonte:** `buildSegmentConsolidation` (`src/services/segmentConsolidationService.js`) 🟢 CONFIRMADO
- **Gráficos & Interatividade:**
  1. **Ponte de Resultado Global (Waterfall):** Mostra como cada segmento (Kitnets, Projetos, Perícias, Trabalho, Pessoal) soma ou subtrai até o **Resultado Global do Mês**; **clicar em uma coluna** seleciona o segmento e abre o `MovementDetails`.
  2. **Comparativo Entradas × Saídas por Segmento:** Barras comparativas por frente com margem no tooltip e clique selecionando o segmento.

## 7. Previsão Financeira (`/previsao`) — Novos Gráficos
- **Fonte:** `buildForecast` (`src/services/forecastService.js:52-215`) 🟢 CONFIRMADO
- **Gráficos & Interatividade:**
  1. **Fluxo de Caixa Previsto Dia a Dia:** Gráfico combinado Highcharts: colunas de **Entradas do dia** (verde), colunas de **Saídas do dia** (vermelho) e linha **Saldo acumulado no mês** (`areaspline` com zona vermelha abaixo de zero), permitindo identificar imediatamente em qual dia do mês o caixa aperta ou folga!
  2. **Origem das Receitas × Destino das Despesas Previstas:** Barras horizontais comparando peso por origem (`aluguéis`, `cartão`, `pessoal`, `kitnets`, `projetos/perícias`).
