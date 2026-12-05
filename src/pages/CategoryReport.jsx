import React, { useMemo, useState } from 'react';
import ReportFilters from '../components/financial/ReportFilters.jsx';
import MovementDetails from '../components/financial/MovementDetails.jsx';
import { ChartCard, SegmentedToggle } from '../components/charts/ChartCard.jsx';
import { HighchartBox } from '../components/charts/HighchartBox.jsx';
import { CHART_PALETTE, escapeHtml, formatBRL, formatCompactBRL, formatPercent } from '../components/charts/highchartsSetup.js';
import { buildBaseChartOptions, useChartTheme } from '../components/charts/useChartTheme.js';
import { useReportFilters } from '../hooks/useReportFilters.js';
import { useFinancialData } from '../hooks/useFinancialData.js';
import { buildCategoryReport, buildCategoryTrend, categoryLabel } from '../services/categoryReportService.js';
import { buildCategoryChartRows } from '../services/chartDataBuilders.js';
import PageHeader from '../components/ui/PageHeader.jsx';

const money = (value = 0) => Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const shortMonth = (key) => {
  const [year, month] = key.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleString('pt-BR', { month: 'short', year: '2-digit' });
};

const lastMonths = (count, endKey) => {
  const [year, month] = endKey.split('-').map(Number);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(year, month - 1 - (count - 1 - index), 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  });
};

export default function CategoryReport() {
  const filters = useReportFilters();
  const { month, setMonth, segment } = filters;
  const theme = useChartTheme();
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [overviewMode, setOverviewMode] = useState('treemap');
  const { data, error, reload } = useFinancialData();

  const report = useMemo(() => {
    if (!data) return null;
    return buildCategoryReport({ ...data, month, segment });
  }, [data, month, segment]);

  const trend = useMemo(() => {
    if (!data) return [];
    return buildCategoryTrend({ ...data, months: lastMonths(6, month), category: selectedCategory, segment })
      .map((row) => ({ ...row, label: shortMonth(row.month) }));
  }, [data, month, selectedCategory, segment]);

  const chartRows = useMemo(
    () => buildCategoryChartRows(report?.rows || [], 8),
    [report],
  );

  const toggleCategory = (catKey) => {
    if (!catKey) return;
    setSelectedCategory((current) => (current === catKey ? null : catKey));
  };

  const overviewOptions = useMemo(() => {
    const height = overviewMode === 'treemap' ? 300 : Math.max(240, chartRows.length * 42 + 44);
    const base = buildBaseChartOptions(theme, {
      height,
      exportFilename: `gastos-categorias-${month}`,
    });

    if (overviewMode === 'treemap') {
      return {
        ...base,
        legend: { enabled: false },
        tooltip: {
          ...base.tooltip,
          formatter() {
            const row = this.point.custom;
            if (!row) return '';
            return `
              <div>
                <div style="font-weight:700;font-size:13px">${formatBRL(row.value)}</div>
                <div style="color:${theme.textMuted};margin-top:2px">${escapeHtml(row.name)} · <strong>${formatPercent(row.share)}</strong> (${row.count} lanç.)</div>
                ${row.category ? `<div style="font-size:11px;color:${theme.profit};margin-top:6px">Toque para ver evolução e lançamentos</div>` : ''}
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
                return `${escapeHtml(row.name)}<br/><span style="font-weight:500;opacity:0.9">${formatBRL(row.value)} (${formatPercent(row.share, 0)})</span>`;
              },
            },
            point: {
              events: {
                click() {
                  if (this.custom?.category) toggleCategory(this.custom.category);
                },
              },
            },
            data: chartRows.map((row, idx) => ({
              name: row.name,
              value: row.value,
              color: selectedCategory && row.category === selectedCategory
                ? '#0f172a'
                : CHART_PALETTE.treemapRamp[idx % CHART_PALETTE.treemapRamp.length],
              custom: row,
            })),
          },
        ],
      };
    }

    return {
      ...base,
      legend: { enabled: false },
      xAxis: {
        categories: chartRows.map((r) => r.name),
        lineWidth: 0,
        tickLength: 0,
        labels: { style: { color: theme.text, fontSize: '12px', fontWeight: '500' } },
      },
      yAxis: {
        title: { text: null },
        gridLineColor: theme.grid,
        labels: { enabled: false },
        maxPadding: 0.28,
      },
      tooltip: {
        ...base.tooltip,
        formatter() {
          const row = this.point.custom;
          if (!row) return '';
          return `
            <div>
              <div style="font-weight:700;font-size:13px">${formatBRL(row.value)}</div>
              <div style="color:${theme.textMuted};margin-top:2px">${escapeHtml(row.name)} · <strong>${formatPercent(row.share)}</strong></div>
              ${row.category ? `<div style="font-size:11px;color:${theme.profit};margin-top:6px">Toque para abrir a evolução de 6 meses</div>` : ''}
            </div>
          `;
        },
      },
      plotOptions: {
        bar: {
          borderRadius: 5,
          borderWidth: 0,
          pointWidth: 20,
          cursor: 'pointer',
          dataLabels: {
            enabled: true,
            style: { color: theme.textMuted, fontSize: '11px', fontWeight: '600', textOutline: 'none' },
            formatter() {
              const row = this.point.custom;
              return `${formatBRL(this.y)} (${formatPercent(row?.share, 0)})`;
            },
          },
          point: {
            events: {
              click() {
                if (this.custom?.category) toggleCategory(this.custom.category);
              },
            },
          },
        },
      },
      series: [
        {
          type: 'bar',
          name: 'Gasto',
          data: chartRows.map((row, idx) => ({
            y: row.value,
            color: selectedCategory && row.category === selectedCategory
              ? '#059669'
              : (idx === 0 ? '#1d4ed8' : (row.isOther ? '#64748b' : '#3b82f6')),
            custom: row,
          })),
        },
      ],
    };
  }, [chartRows, overviewMode, selectedCategory, theme, month]);

  const trendAvg = useMemo(() => {
    if (!trend.length) return 0;
    return trend.reduce((s, r) => s + Number(r.total || 0), 0) / trend.length;
  }, [trend]);

  const trendOptions = useMemo(() => {
    const base = buildBaseChartOptions(theme, {
      height: 280,
      exportFilename: `evolucao-${selectedCategory || 'total'}-${month}`,
    });

    return {
      ...base,
      legend: { enabled: false },
      xAxis: {
        categories: trend.map((r) => r.label),
        lineColor: theme.axisLine,
        tickLength: 0,
        labels: { style: { color: theme.textMuted, fontSize: '12px' } },
      },
      yAxis: {
        title: { text: null },
        gridLineColor: theme.grid,
        plotLines: trend.length > 1 ? [{
          value: trendAvg,
          color: theme.warning,
          width: 1.5,
          dashStyle: 'ShortDash',
          zIndex: 3,
          label: {
            text: `Média: ${formatCompactBRL(trendAvg)}`,
            align: 'right',
            x: -4,
            y: -5,
            style: { color: theme.warning, fontSize: '11px', fontWeight: '600' },
          },
        }] : [],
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
          const diff = row.total - trendAvg;
          return `
            <div style="min-width:165px">
              <div style="font-weight:600;color:${theme.textMuted};margin-bottom:4px">${escapeHtml(row.label)}</div>
              <div style="font-size:14px;font-weight:700">${formatBRL(row.total)}</div>
              <div style="font-size:11px;color:${theme.textMuted};margin-top:4px">
                vs. média 6m: <strong style="color:${diff <= 0 ? theme.income : theme.expense}">${diff >= 0 ? '+' : ''}${formatBRL(diff)}</strong>
              </div>
              <div style="font-size:11px;color:${theme.profit};margin-top:6px">Toque para navegar para este mês</div>
            </div>
          `;
        },
      },
      plotOptions: {
        column: {
          borderRadius: 6,
          borderWidth: 0,
          maxPointWidth: 48,
          cursor: 'pointer',
          dataLabels: {
            enabled: true,
            style: { color: theme.textMuted, fontSize: '11px', fontWeight: '600', textOutline: 'none' },
            formatter() {
              return this.y > 0 ? formatCompactBRL(this.y) : '';
            },
          },
          point: {
            events: {
              click() {
                const target = trend[this.index]?.month;
                if (target) setMonth(target);
              },
            },
          },
        },
      },
      series: [
        {
          type: 'column',
          name: selectedCategory ? categoryLabel(selectedCategory) : 'Total',
          data: trend.map((row) => ({
            y: Number(row.total || 0),
            color: row.month === month ? '#1d4ed8' : '#60a5fa',
          })),
        },
      ],
    };
  }, [trend, trendAvg, selectedCategory, month, theme, setMonth]);

  if (!report) {
    return <div role="status" className="ds-card">{error || 'Carregando gastos...'}{error && <button onClick={reload}>Tentar novamente</button>}</div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Gastos por categoria" description="Gastos confirmados por segmento e categoria. Compras de cartão importadas entram direto; quitação de faturas fica fora." />

      <ReportFilters {...filters} setMonth={(value) => { setMonth(value); setSelectedCategory(null); }} />
      {error && <p role="alert">{error} <button onClick={reload}>Tentar novamente</button></p>}

      <div className="grid gap-6 xl:grid-cols-2">
        <ChartCard
          title="Mapa de gastos do mês"
          subtitle={`Total: ${money(report.grandTotal)}${report.cardCount ? ` · Inclui ${money(report.cardTotal)} em cartão` : ''}`}
          hint="Toque numa categoria"
          controls={chartRows.length > 0 ? (
            <SegmentedToggle
              ariaLabel="Visualização de categorias"
              value={overviewMode}
              onChange={setOverviewMode}
              options={[
                { value: 'treemap', label: 'Treemap' },
                { value: 'bar', label: 'Barras' },
              ]}
            />
          ) : null}
          empty={!chartRows.length}
          emptyMessage="Nenhum gasto lançado neste mês."
        >
          <HighchartBox options={overviewOptions} minHeight={260} />
        </ChartCard>

        <ChartCard
          title={`Evolução — ${selectedCategory ? categoryLabel(selectedCategory) : 'Total de gastos'} (6 meses)`}
          subtitle={`Média no período: ${formatBRL(trendAvg)} · ${selectedCategory ? 'toque na categoria de novo para voltar ao total' : 'toque numa categoria para isolar'}`}
          hint="Toque num mês"
          controls={selectedCategory ? (
            <button
              type="button"
              onClick={() => setSelectedCategory(null)}
              className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Ver total
            </button>
          ) : null}
          empty={!trend.length}
        >
          <HighchartBox options={trendOptions} minHeight={260} />
        </ChartCard>
      </div>

      {selectedCategory && (
        <section className="ds-card">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="font-semibold">Composição — {categoryLabel(selectedCategory)}</h2>
            <button type="button" onClick={() => setSelectedCategory(null)} className="text-xs text-blue-700 underline dark:text-blue-400">
              fechar
            </button>
          </div>
          <MovementDetails items={report.rows.find((r) => r.category === selectedCategory)?.items || []} month={month} segment={segment} />
        </section>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Detalhamento por categoria</h2>
          <p className="text-xl font-bold text-slate-900 dark:text-slate-100">{money(report.grandTotal)}</p>
        </div>

        {report.cardCount ? (
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Inclui {money(report.cardTotal)} de cartão em {report.cardCount} lançamento(s).
          </p>
        ) : null}

        {report.rows.length ? (
          <div className="mt-4 space-y-3">
            {report.rows.map((row) => {
              const active = selectedCategory === row.category;
              return (
                <button
                  key={row.category}
                  type="button"
                  onClick={() => setSelectedCategory(active ? null : row.category)}
                  className={`w-full rounded-[var(--radius-lg)] border p-3 text-left transition ${
                    active
                      ? 'border-blue-400 bg-blue-50 dark:border-blue-700 dark:bg-blue-950/40'
                      : 'border-slate-100 bg-slate-50 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{row.label}</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{money(row.total)}</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div className="h-full rounded-full bg-blue-500" style={{ width: `${Math.round(row.share * 100)}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {Math.round(row.share * 100)}% · {row.count} lançamento(s) · {row.origins.join(' + ')}
                  </p>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">Nenhum gasto lançado neste mês.</p>
        )}
      </div>

      {report.excluded.length ? (
        <details className="rounded-[var(--radius-lg)] border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/30">
          <summary className="cursor-pointer text-sm font-semibold text-amber-900 dark:text-amber-200">
            Não contabilizados neste mês ({report.excluded.length})
          </summary>
          <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">Pendências, itens ignorados, transferências e lançamentos sem valor ficam fora do total.</p>
          <div className="mt-3 divide-y divide-amber-200 dark:divide-amber-900/50">
            {report.excluded.map((row) => (
              <div key={row.id} className="flex items-start justify-between gap-4 py-2 text-sm">
                <div>
                  <p className="font-medium text-slate-800 dark:text-slate-200">{row.description}</p>
                  <p className="text-xs text-amber-700 dark:text-amber-300">{row.reason}</p>
                </div>
                <span className="flex-shrink-0 font-semibold text-slate-700 dark:text-slate-200">{money(row.value)}</span>
              </div>
            ))}
          </div>
        </details>
      ) : null}
    </div>
  );
}
