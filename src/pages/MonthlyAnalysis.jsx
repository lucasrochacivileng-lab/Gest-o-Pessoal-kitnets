import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/ui/PageHeader.jsx';
import ReportFilters from '../components/financial/ReportFilters.jsx';
import MovementDetails from '../components/financial/MovementDetails.jsx';
import GroupedMovementDetails from '../components/financial/GroupedMovementDetails.jsx';
import { ChartCard, SegmentedToggle } from '../components/charts/ChartCard.jsx';
import { HighchartBox } from '../components/charts/HighchartBox.jsx';
import { CHART_PALETTE, escapeHtml, formatBRL, formatCompactBRL, formatPercent } from '../components/charts/highchartsSetup.js';
import { buildBaseChartOptions, useChartTheme } from '../components/charts/useChartTheme.js';
import { useReportFilters } from '../hooks/useReportFilters.js';
import { useFinancialData } from '../hooks/useFinancialData.js';
import { buildMonthlyAnalysis, buildSpendingBreakdown, SPENDING_FILTERS } from '../services/monthlyAnalysisService.js';
import { buildMonthlyFlowSankey, buildProfitSeriesStats } from '../services/chartDataBuilders.js';
import { financialService } from '../services/financialService';
import { normalizeCategory } from '../services/categoryReportService.js';
import { SEGMENTS } from '../services/financialClassification.js';
import { formatCompetenceBR } from '../services/dateUtils.js';

const money = financialService.formatCurrency;
const SEGMENT_COLORS = ['#059669', '#2563eb', '#7c3aed', '#d97706', '#64748b'];

export default function MonthlyAnalysis() {
  const filters = useReportFilters();
  const theme = useChartTheme();
  const { data, error, reload, updatedAt } = useFinancialData();
  const [kind, setKind] = useState('');
  const [category, setCategory] = useState('');
  const [spendingFilter, setSpendingFilter] = useState('todos');
  const [detailSource, setDetailSource] = useState('confirmed');
  // Composição em tópicos (forma de pagamento → cartão → lançamentos) ou lista corrida.
  const [detailView, setDetailView] = useState('topics');
  const [incomeStackMode, setIncomeStackMode] = useState('normal');
  const [expenseView, setExpenseView] = useState('treemap');

  const result = useMemo(() => data && buildMonthlyAnalysis(data, filters), [data, filters.month, filters.segment]);
  const spending = useMemo(() => buildSpendingBreakdown(result?.spendingItems || [], spendingFilter), [result, spendingFilter]);
  const details = (detailSource === 'spending' ? spending.items : result?.items || [])
    .filter((r) => (!kind || r.kind === kind) && (!category || normalizeCategory(r) === category));
  const spendingLabel = SPENDING_FILTERS.find((option) => option.key === spendingFilter)?.label || 'Todos';

  const selectSpendingCategory = (catKey) => {
    setCategory(catKey);
    setKind('saida');
    setDetailSource('spending');
    document.getElementById('monthly-details')?.scrollIntoView({ behavior: 'smooth' });
  };

  const trend = result?.trend || [];
  const selectedMonthIdx = trend.findIndex((row) => row.month === filters.month);
  const resultStats = useMemo(() => buildProfitSeriesStats(trend, 'result'), [trend]);
  const sankeyData = useMemo(
    () => (result ? buildMonthlyFlowSankey({ segments: result.segments, categories: result.categories, totals: result.totals }) : { links: [], nodes: [], hasFlow: false }),
    [result],
  );

  // 1. Entradas x Gastos (12 meses) + linha de resultado
  const incomeExpenseOptions = useMemo(() => {
    const base = buildBaseChartOptions(theme, {
      height: 300,
      zoomType: 'x',
      exportFilename: `meu-mes-entradas-gastos-${filters.month}`,
    });

    return {
      ...base,
      xAxis: {
        categories: trend.map((r) => r.label),
        crosshair: { color: theme.hoverFill },
        lineColor: theme.axisLine,
        tickLength: 0,
        plotBands: selectedMonthIdx >= 0 ? [{ from: selectedMonthIdx - 0.45, to: selectedMonthIdx + 0.45, color: theme.bandHighlight }] : [],
        labels: { style: { color: theme.textMuted, fontSize: '11px' } },
      },
      yAxis: {
        title: { text: null },
        gridLineColor: theme.grid,
        plotLines: [{ value: 0, color: theme.zeroLine, width: 1 }],
        labels: {
          style: { color: theme.textMuted, fontSize: '11px' },
          formatter() { return formatCompactBRL(this.value); },
        },
      },
      tooltip: {
        ...base.tooltip,
        shared: true,
        formatter() {
          const idx = this.points?.[0]?.point?.index ?? 0;
          const row = trend[idx];
          if (!row) return '';
          const margin = row.income > 0 ? ((row.result / row.income) * 100) : null;
          return `
            <div style="min-width:175px">
              <div style="font-weight:600;margin-bottom:6px;color:${theme.textMuted}">${escapeHtml(row.label)}</div>
              <div style="display:flex;justify-content:space-between;gap:14px;margin:2px 0">
                <span><span style="color:${theme.income}">●</span> Entradas</span>
                <strong>${formatBRL(row.income)}</strong>
              </div>
              <div style="display:flex;justify-content:space-between;gap:14px;margin:2px 0">
                <span><span style="color:${theme.expense}">●</span> Gastos</span>
                <strong>${formatBRL(row.expense)}</strong>
              </div>
              <div style="border-top:1px solid ${theme.grid};margin:6px 0 4px;padding-top:4px;display:flex;justify-content:space-between;gap:14px">
                <span><span style="color:${theme.profit}">●</span> Resultado</span>
                <strong style="color:${row.result < 0 ? theme.expense : theme.tooltipText}">${formatBRL(row.result)}</strong>
              </div>
              ${margin != null ? `<div style="font-size:11px;color:${theme.textMuted}">Taxa de poupança: <strong>${formatPercent(margin)}</strong></div>` : ''}
              <div style="font-size:11px;color:${theme.profit};margin-top:6px">Toque para focar neste mês</div>
            </div>
          `;
        },
      },
      plotOptions: {
        series: {
          cursor: 'pointer',
          animation: { duration: 400 },
          point: {
            events: {
              click() {
                const target = trend[this.index]?.month;
                if (target) {
                  filters.setMonth(target);
                  setCategory('');
                  setDetailSource('confirmed');
                }
              },
            },
          },
        },
        column: { borderRadius: 4, borderWidth: 0, groupPadding: 0.14, pointPadding: 0.04 },
      },
      series: [
        { type: 'column', name: 'Entradas', color: theme.income, data: trend.map((r) => r.income) },
        { type: 'column', name: 'Gastos', color: theme.expense, data: trend.map((r) => r.expense) },
        {
          type: 'spline',
          name: 'Resultado',
          color: theme.profit,
          lineWidth: 2,
          marker: { radius: 3, lineWidth: 1.5, lineColor: theme.isDark ? '#0f172a' : '#ffffff' },
          data: trend.map((r) => r.result),
        },
      ],
    };
  }, [trend, selectedMonthIdx, theme, filters]);

  // 2. Resultado mensal (12 meses) com zonas positivo/negativo e média
  const resultTrendOptions = useMemo(() => {
    const base = buildBaseChartOptions(theme, {
      height: 300,
      zoomType: 'x',
      exportFilename: `meu-mes-resultado-12m-${filters.month}`,
    });

    return {
      ...base,
      legend: { enabled: false },
      xAxis: {
        categories: trend.map((r) => r.label),
        crosshair: { color: theme.axisLine, dashStyle: 'Dash', width: 1 },
        lineColor: theme.axisLine,
        tickLength: 0,
        plotBands: selectedMonthIdx >= 0 ? [{ from: selectedMonthIdx - 0.45, to: selectedMonthIdx + 0.45, color: theme.bandHighlight }] : [],
        labels: { style: { color: theme.textMuted, fontSize: '11px' } },
      },
      yAxis: {
        title: { text: null },
        gridLineColor: theme.grid,
        plotLines: [
          { value: 0, color: theme.zeroLine, width: 1.5, zIndex: 3 },
          ...(trend.length > 1 ? [{
            value: resultStats.average,
            color: theme.warning,
            width: 1.5,
            dashStyle: 'ShortDash',
            zIndex: 3,
            label: {
              text: `Média 12m: ${formatCompactBRL(resultStats.average)}`,
              align: 'right',
              x: -4,
              y: -5,
              style: { color: theme.warning, fontSize: '11px', fontWeight: '600' },
            },
          }] : []),
        ],
        labels: {
          style: { color: theme.textMuted, fontSize: '11px' },
          formatter() { return formatCompactBRL(this.value); },
        },
      },
      tooltip: {
        ...base.tooltip,
        formatter() {
          const row = trend[this.point.index];
          if (!row) return '';
          const diffAvg = row.result - resultStats.average;
          return `
            <div style="min-width:170px">
              <div style="font-weight:600;color:${theme.textMuted};margin-bottom:4px">${escapeHtml(row.label)}</div>
              <div style="font-size:14px;font-weight:700;color:${row.result < 0 ? theme.expense : theme.income}">${formatBRL(row.result)}</div>
              <div style="font-size:11px;color:${theme.textMuted};margin-top:4px">
                vs. média: <strong style="color:${diffAvg >= 0 ? theme.income : theme.expense}">${diffAvg >= 0 ? '+' : ''}${formatBRL(diffAvg)}</strong>
              </div>
              <div style="font-size:11px;color:${theme.profit};margin-top:6px">Toque para focar neste mês</div>
            </div>
          `;
        },
      },
      plotOptions: {
        areaspline: {
          cursor: 'pointer',
          lineWidth: 2.6,
          animation: { duration: 440 },
          marker: { enabled: true, radius: 4, lineWidth: 2, lineColor: theme.isDark ? '#0f172a' : '#ffffff' },
          zones: [
            {
              value: 0,
              color: theme.expense,
              fillColor: {
                linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 },
                stops: [[0, 'rgba(220,38,38,0.22)'], [1, 'rgba(220,38,38,0.02)']],
              },
            },
            {
              color: theme.profit,
              fillColor: {
                linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 },
                stops: [[0, 'rgba(37,99,235,0.22)'], [1, 'rgba(37,99,235,0.01)']],
              },
            },
          ],
          point: {
            events: {
              click() {
                const target = trend[this.index]?.month;
                if (target) {
                  filters.setMonth(target);
                  setCategory('');
                  setDetailSource('confirmed');
                }
              },
            },
          },
        },
      },
      series: [{ type: 'areaspline', name: 'Resultado', data: trend.map((r) => r.result) }],
    };
  }, [trend, selectedMonthIdx, resultStats, theme, filters]);

  // 3. De onde vieram as entradas (Stacked R$ ou %)
  const incomeSourcesOptions = useMemo(() => {
    const base = buildBaseChartOptions(theme, {
      height: 300,
      zoomType: 'x',
      exportFilename: `meu-mes-origem-entradas-${filters.month}`,
    });

    return {
      ...base,
      xAxis: {
        categories: trend.map((r) => r.label),
        lineColor: theme.axisLine,
        tickLength: 0,
        labels: { style: { color: theme.textMuted, fontSize: '11px' } },
      },
      yAxis: {
        title: { text: null },
        gridLineColor: theme.grid,
        labels: {
          style: { color: theme.textMuted, fontSize: '11px' },
          formatter() {
            return incomeStackMode === 'percent' ? `${this.value}%` : formatCompactBRL(this.value);
          },
        },
      },
      tooltip: {
        ...base.tooltip,
        shared: true,
        formatter() {
          const idx = this.points?.[0]?.point?.index ?? 0;
          const row = trend[idx];
          if (!row) return '';
          const lines = (this.points || [])
            .filter((p) => Number(p.y) > 0)
            .map((p) => `
              <div style="display:flex;justify-content:space-between;gap:14px;margin:2px 0">
                <span><span style="color:${p.color}">●</span> ${escapeHtml(p.series.name)}</span>
                <strong>${formatBRL(p.y)} (${formatPercent(p.percentage, 0)})</strong>
              </div>
            `).join('');
          return `
            <div style="min-width:190px">
              <div style="font-weight:600;color:${theme.textMuted};margin-bottom:5px">${escapeHtml(row.label)}</div>
              ${lines || `<div style="color:${theme.textMuted}">Sem entradas</div>`}
              <div style="border-top:1px solid ${theme.grid};margin-top:5px;padding-top:4px;display:flex;justify-content:space-between">
                <span>Total</span><strong>${formatBRL(row.income)}</strong>
              </div>
            </div>
          `;
        },
      },
      plotOptions: {
        column: {
          stacking: incomeStackMode,
          borderWidth: 0,
          borderRadius: 2,
          cursor: 'pointer',
          animation: { duration: 400 },
          point: {
            events: {
              click() {
                const target = trend[this.index]?.month;
                if (target) {
                  filters.setMonth(target);
                  setCategory('');
                  setDetailSource('confirmed');
                }
              },
            },
          },
        },
      },
      series: SEGMENTS.map((seg, i) => ({
        type: 'column',
        name: seg.label,
        color: SEGMENT_COLORS[i % SEGMENT_COLORS.length],
        data: trend.map((r) => Number(r[seg.key] || 0)),
      })),
    };
  }, [trend, incomeStackMode, theme, filters]);

  // 4. Treemap de "Onde gastei no mês" (respeitando o filtro de forma de pagamento)
  const positiveSpendingCategories = useMemo(
    () => (spending.categories || []).filter((c) => Number(c.value) > 0),
    [spending],
  );

  const expenseTreemapOptions = useMemo(() => {
    const base = buildBaseChartOptions(theme, {
      height: 290,
      exportFilename: `meu-mes-onde-gastei-${filters.month}-${spendingFilter}`,
    });

    return {
      ...base,
      legend: { enabled: false },
      tooltip: {
        ...base.tooltip,
        formatter() {
          const row = this.point.custom;
          if (!row) return '';
          const pct = spending.total > 0 ? (row.value / spending.total) * 100 : 0;
          return `
            <div>
              <div style="font-weight:700;font-size:13px">${formatBRL(row.value)}</div>
              <div style="color:${theme.textMuted};margin-top:2px">${escapeHtml(row.name)} · <strong>${formatPercent(pct)}</strong></div>
              <div style="font-size:11px;color:${theme.profit};margin-top:6px">Toque para filtrar os lançamentos abaixo</div>
            </div>
          `;
        },
      },
      series: [
        {
          type: 'treemap',
          layoutAlgorithm: 'squarified',
          cursor: 'pointer',
          borderWidth: 2,
          borderColor: theme.isDark ? '#0f172a' : '#ffffff',
          dataLabels: {
            enabled: true,
            style: { textOutline: 'none', color: '#ffffff', fontWeight: '600', fontSize: '12px' },
            formatter() {
              const row = this.point.custom;
              if (!row) return this.point.name;
              return `${escapeHtml(row.name)}<br/><span style="font-weight:500;opacity:0.9">${formatBRL(row.value)}</span>`;
            },
          },
          point: {
            events: {
              click() {
                if (this.custom?.key) selectSpendingCategory(this.custom.key);
              },
            },
          },
          data: positiveSpendingCategories.map((row, idx) => ({
            name: row.name,
            value: Number(row.value),
            color: CHART_PALETTE.treemapRamp[idx % CHART_PALETTE.treemapRamp.length],
            custom: row,
          })),
        },
      ],
    };
  }, [positiveSpendingCategories, spending.total, spendingFilter, theme, filters.month]);

  // 5. Sankey do Fluxo do Mês
  const sankeyOptions = useMemo(() => {
    const base = buildBaseChartOptions(theme, {
      height: 310,
      exportFilename: `meu-mes-fluxo-sankey-${filters.month}`,
    });

    return {
      ...base,
      legend: { enabled: false },
      tooltip: {
        ...base.tooltip,
        nodeFormatter() {
          return `<div><strong>${escapeHtml(this.name)}</strong><br/>Total: <strong>${formatBRL(this.sum)}</strong></div>`;
        },
        pointFormatter() {
          return `<div>${escapeHtml(this.fromNode.name)} → ${escapeHtml(this.toNode.name)}<br/><strong>${formatBRL(this.weight)}</strong></div>`;
        },
      },
      series: [
        {
          type: 'sankey',
          name: 'Fluxo do mês',
          keys: ['from', 'to', 'weight'],
          nodes: sankeyData.nodes,
          data: sankeyData.links,
          linkOpacity: theme.isDark ? 0.45 : 0.35,
          curveFactor: 0.45,
          nodeWidth: 18,
          nodePadding: 14,
          dataLabels: {
            style: { color: theme.text, textOutline: theme.isDark ? '2px #0f172a' : '2px #ffffff', fontSize: '11px', fontWeight: '600' },
          },
          point: {
            events: {
              click() {
                const toMeta = sankeyData.nodes.find((n) => n.id === this.to);
                const fromMeta = sankeyData.nodes.find((n) => n.id === this.from);
                if (toMeta?.categoryKey) {
                  setCategory(toMeta.categoryKey);
                  setKind('saida');
                  setDetailSource('confirmed');
                  document.getElementById('monthly-details')?.scrollIntoView({ behavior: 'smooth' });
                } else if (fromMeta?.segmentKey) {
                  filters.setSegment(fromMeta.segmentKey);
                  setCategory('');
                  setDetailSource('confirmed');
                }
              },
            },
          },
        },
      ],
    };
  }, [sankeyData, theme, filters]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Meu mês"
        description="Entradas, gastos confirmados e resultado de cada atividade."
        actions={(
          <>
            <Link className="ds-btn ds-btn-primary" to={`/receitas?month=${filters.month}&novo=1`}>Adicionar entrada</Link>
            <Link className="ds-btn ds-btn-secondary" to={`/despesas?month=${filters.month}&novo=1`}>Adicionar despesa</Link>
          </>
        )}
      />

      <div className="sticky top-[calc(4rem+env(safe-area-inset-top))] z-30 -mx-2 rounded-xl bg-[var(--color-bg)] px-2 py-2 shadow-sm lg:top-0">
        <ReportFilters
          {...filters}
          setMonth={(v) => { filters.setMonth(v); setCategory(''); setDetailSource('confirmed'); }}
          setSegment={(v) => { filters.setSegment(v); setCategory(''); setDetailSource('confirmed'); }}
        />
      </div>

      {error && <div role="alert" className="ds-alert ds-alert-warning">{error} <button className="underline" onClick={reload}>Tentar novamente</button></div>}
      {!result ? (
        <p role="status">{error ? 'Os totais não estão disponíveis.' : 'Carregando análise mensal...'}</p>
      ) : (
        <>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {result.partial ? 'Mês em andamento. Comparação até o mesmo dia do mês anterior.' : `Comparação com ${result.previousMonth}.`}
            {' '}Somente confirmados. Gastos usam a data cadastrada; parcelas de cartão usam o mês da parcela. Transferências e quitação da fatura não são um novo gasto.
          </p>

          <div className="grid gap-4 md:grid-cols-3">
            {[['income', 'Entradas recebidas', 'entrada'], ['expense', 'Gastos confirmados', 'saida'], ['result', 'Resultado do mês', '']].map(([key, label, selection]) => {
              const change = result.comparison[key];
              return (
                <button
                  key={key}
                  className="ds-card text-left hover:border-blue-500"
                  onClick={() => {
                    setKind(selection);
                    setCategory('');
                    setDetailSource('confirmed');
                    document.getElementById('monthly-details')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  <p className="text-sm text-slate-500">{label}</p>
                  <p className={`my-2 text-2xl font-bold ${key === 'expense' ? 'text-red-700' : key === 'income' ? 'text-emerald-700' : 'text-slate-900 dark:text-slate-100'}`}>
                    {money(result.totals[key])}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Variação: {money(change.difference)}{change.percent === null ? ' · sem base percentual' : ` (${change.percent.toFixed(1)}%)`}
                  </p>
                  <p className="mt-2 text-xs text-blue-700 dark:text-blue-400">Ver composição</p>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-4 text-sm">
            <Link className="text-blue-700 underline dark:text-blue-400" to="/caixa">Consultar disponível nas contas</Link>
            <Link className="text-blue-700 underline dark:text-blue-400" to={`/previsao?month=${filters.month}`}>Consultar a pagar e a receber</Link>
            <Link className="text-blue-700 underline dark:text-blue-400" to="/operacao">Operação das locações</Link>
            <Link className="text-blue-700 underline dark:text-blue-400" to={`/patrimonio?month=${filters.month}`}>Evolução do patrimônio</Link>
          </div>

          <section className="ds-card overflow-x-auto">
            <h2 className="font-semibold">Resultado por segmento</h2>
            <table className="mt-4 w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="p-2">Atividade</th>
                  <th className="p-2 text-right">Entradas</th>
                  <th className="p-2 text-right">Gastos</th>
                  <th className="p-2 text-right">Resultado</th>
                </tr>
              </thead>
              <tbody>
                {result.segments.filter((r) => !filters.segment || r.key === filters.segment).map((row) => (
                  <tr key={row.key} className="border-t">
                    <td className="p-2">
                      <button className="text-blue-700 underline dark:text-blue-400" onClick={() => { filters.setSegment(row.key); setCategory(''); setDetailSource('confirmed'); }}>
                        {row.label}
                      </button>
                    </td>
                    <td className="p-2 text-right">{money(row.income)}</td>
                    <td className="p-2 text-right">{money(row.expense)}</td>
                    <td className={`p-2 text-right font-semibold ${row.result < 0 ? 'text-red-700' : ''}`}>{money(row.result)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {sankeyData.hasFlow && !filters.segment ? (
            <ChartCard
              title="Fluxo do dinheiro no mês"
              subtitle={`De onde vieram as entradas e para onde foi cada real em ${formatCompetenceBR(filters.month)}`}
              hint="Toque num fluxo"
            >
              <HighchartBox options={sankeyOptions} minHeight={310} />
            </ChartCard>
          ) : null}

          <div className="grid gap-6 xl:grid-cols-2">
            <ChartCard
              title="Entradas e gastos · últimos 12 meses"
              subtitle="Colunas comparativas com linha de resultado líquido"
              hint="Toque num mês"
            >
              <HighchartBox options={incomeExpenseOptions} minHeight={300} />
            </ChartCard>

            <ChartCard
              title="Resultado mensal"
              subtitle={`Média 12 meses: ${formatBRL(resultStats.average)} · ${resultStats.positiveMonths} meses positivos`}
              hint="Toque num mês"
            >
              <HighchartBox options={resultTrendOptions} minHeight={300} />
            </ChartCard>

            <ChartCard
              title="De onde vieram as entradas"
              subtitle="Composição das entradas por segmento nos últimos 12 meses"
              controls={(
                <SegmentedToggle
                  ariaLabel="Unidade das entradas empilhadas"
                  value={incomeStackMode}
                  onChange={setIncomeStackMode}
                  options={[
                    { value: 'normal', label: 'R$' },
                    { value: 'percent', label: '%' },
                  ]}
                />
              )}
            >
              <HighchartBox options={incomeSourcesOptions} minHeight={300} />
            </ChartCard>

            <ChartCard
              title="Onde gastei no mês"
              subtitle={`Total exibido (${spendingLabel}): ${money(spending.total)}`}
              controls={(
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Forma de pagamento"
                    className="ds-input !py-1 text-xs"
                    value={spendingFilter}
                    onChange={(event) => {
                      setSpendingFilter(event.target.value);
                      setCategory('');
                      setDetailSource('confirmed');
                    }}
                  >
                    {SPENDING_FILTERS.map((option) => <option key={option.key} value={option.key}>{option.label}</option>)}
                  </select>
                  {positiveSpendingCategories.length > 0 ? (
                    <SegmentedToggle
                      ariaLabel="Modo de exibição dos gastos"
                      value={expenseView}
                      onChange={setExpenseView}
                      options={[
                        { value: 'treemap', label: 'Treemap' },
                        { value: 'list', label: 'Lista' },
                      ]}
                    />
                  ) : null}
                </div>
              )}
              empty={!spending.categories.length}
              emptyMessage="Nenhum gasto neste recorte."
              footer={spending.items.length ? (
                <button
                  type="button"
                  className="text-xs font-medium text-blue-700 underline dark:text-blue-400"
                  onClick={() => {
                    setCategory('');
                    setKind('saida');
                    setDetailSource('spending');
                    document.getElementById('monthly-details')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  Ver todos os lançamentos de {spendingLabel.toLowerCase()} ({spending.items.length})
                </button>
              ) : null}
            >
              {expenseView === 'treemap' && positiveSpendingCategories.length > 0 ? (
                <HighchartBox options={expenseTreemapOptions} minHeight={290} />
              ) : (
                <div className="max-h-[290px] space-y-2.5 overflow-y-auto pr-1">
                  {spending.categories.map((row) => (
                    <button
                      className={`block w-full rounded-lg border p-2.5 text-left transition ${
                        category === row.key
                          ? 'border-blue-400 bg-blue-50 dark:border-blue-700 dark:bg-blue-950/40'
                          : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                      key={row.key}
                      onClick={() => selectSpendingCategory(row.key)}
                    >
                      <span className="flex justify-between gap-3 text-sm">
                        <span>{row.name}</span>
                        <strong>{money(row.value)}</strong>
                      </span>
                      <span className="mt-1.5 block h-2 rounded bg-blue-100 dark:bg-slate-800">
                        <span
                          className="block h-2 rounded bg-blue-600"
                          style={{ width: `${spending.total ? Math.min(100, (row.value / spending.total) * 100) : 0}%` }}
                        />
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </ChartCard>
          </div>

          <details className="ds-card">
            <summary className="cursor-pointer font-semibold">Ver números dos gráficos</summary>
            <div className="overflow-x-auto">
              <table className="mt-3 w-full text-left text-sm">
                <thead>
                  <tr><th>Mês</th><th>Entradas</th><th>Gastos</th><th>Resultado</th></tr>
                </thead>
                <tbody>
                  {result.trend.map((r) => (
                    <tr key={r.month}>
                      <td className="py-2"><button className="text-blue-700 underline dark:text-blue-400" onClick={() => filters.setMonth(r.month)}>{r.label}</button></td>
                      <td>{money(r.income)}</td>
                      <td>{money(r.expense)}</td>
                      <td>{money(r.result)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>

          <section id="monthly-details" className="ds-card scroll-mt-[calc(22rem+env(safe-area-inset-top))] lg:scroll-mt-52">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold">
                Composição do mês{detailSource === 'spending' ? ` · ${spendingLabel}` : ''}{category ? ` · ${spending.categories.find((r) => r.key === category)?.name || category}` : ''}
              </h2>
              <div className="flex flex-wrap gap-2">
                <div className="inline-flex rounded-lg border border-slate-200 p-0.5 dark:border-slate-700" role="group" aria-label="Formato da composição">
                  {[['topics', 'Tópicos'], ['list', 'Lista']].map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={detailView === value}
                      onClick={() => setDetailView(value)}
                      className={`rounded-md px-3 py-1.5 text-sm font-medium ${detailView === value ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <select aria-label="Tipo de movimento" className="ds-input" value={kind} onChange={(e) => setKind(e.target.value)}>
                  <option value="">Entradas e saídas</option>
                  <option value="entrada">Entradas</option>
                  <option value="saida">Saídas</option>
                </select>
                {category && <button className="text-blue-700 underline dark:text-blue-400" onClick={() => setCategory('')}>Todas as categorias</button>}
              </div>
            </div>
            {detailView === 'topics'
              ? <GroupedMovementDetails items={details} month={filters.month} segment={filters.segment} />
              : <MovementDetails items={details} month={filters.month} segment={filters.segment} />}
          </section>

          <p className="text-xs text-slate-500">
            Atualizado às {updatedAt?.toLocaleTimeString('pt-BR')}. Resultado do mês não é saldo bancário nem valorização patrimonial.
          </p>
        </>
      )}
    </div>
  );
}
