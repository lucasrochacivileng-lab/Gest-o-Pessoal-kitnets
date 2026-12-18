import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChartCard } from '../charts/ChartCard.jsx';
import { HighchartBox } from '../charts/HighchartBox.jsx';
import { escapeHtml, formatBRL, formatCompactBRL, formatPercent } from '../charts/highchartsSetup.js';
import { buildBaseChartOptions, useChartTheme } from '../charts/useChartTheme.js';
import { buildProfitSeriesStats } from '../../services/chartDataBuilders.js';

export function ProfitChart({ data }) {
  const navigate = useNavigate();
  const theme = useChartTheme();
  const rows = data || [];
  const stats = useMemo(() => buildProfitSeriesStats(rows, 'lucro'), [rows]);

  const options = useMemo(() => {
    const base = buildBaseChartOptions(theme, {
      height: 310,
      zoomType: 'x',
      exportFilename: 'kitnets-evolucao-lucro',
    });

    const openMonth = (index) => {
      const monthKey = rows[index]?.monthKey;
      if (monthKey) navigate(`/extrato?mes=${monthKey}&filtro=kitnets`);
    };

    const plotLines = [
      {
        value: 0,
        color: theme.zeroLine,
        width: 1.5,
        zIndex: 3,
      },
    ];

    if (rows.length > 1) {
      plotLines.push({
        value: stats.average,
        color: theme.warning,
        width: 1.5,
        dashStyle: 'ShortDash',
        zIndex: 3,
        label: {
          text: `Média: ${formatCompactBRL(stats.average)}`,
          align: 'right',
          x: -4,
          y: -5,
          style: { color: theme.warning, fontSize: '11px', fontWeight: '600' },
        },
      });
    }

    return {
      ...base,
      legend: { enabled: false },
      xAxis: {
        categories: rows.map((row) => row.month),
        crosshair: { color: theme.axisLine, dashStyle: 'Dash', width: 1 },
        lineColor: theme.axisLine,
        tickLength: 0,
        labels: { style: { color: theme.textMuted, fontSize: '12px' } },
      },
      yAxis: {
        title: { text: null },
        gridLineColor: theme.grid,
        plotLines,
        labels: {
          style: { color: theme.textMuted, fontSize: '11px' },
          formatter() {
            return formatCompactBRL(this.value);
          },
        },
      },
      tooltip: {
        ...base.tooltip,
        formatter() {
          const row = rows[this.point.index];
          if (!row) return '';
          const val = Number(row.lucro || 0);
          const diffAvg = val - stats.average;
          return `
            <div style="min-width:165px">
              <div style="font-weight:600;margin-bottom:4px;color:${theme.textMuted}">${escapeHtml(row.month)}</div>
              <div style="font-size:14px;font-weight:700;color:${val < 0 ? theme.expense : theme.income}">${formatBRL(val)}</div>
              <div style="font-size:11px;color:${theme.textMuted};margin-top:4px">
                vs. média: <strong style="color:${diffAvg >= 0 ? theme.income : theme.expense}">${diffAvg >= 0 ? '+' : ''}${formatBRL(diffAvg)}</strong>
              </div>
              <div style="font-size:11px;color:${theme.profit};margin-top:6px">Toque para abrir o extrato do mês</div>
            </div>
          `;
        },
      },
      plotOptions: {
        areaspline: {
          cursor: 'pointer',
          lineWidth: 2.8,
          animation: { duration: 480 },
          marker: {
            enabled: true,
            radius: 4.5,
            lineWidth: 2,
            lineColor: theme.isDark ? '#0f172a' : '#ffffff',
          },
          zones: [
            {
              value: 0,
              color: theme.expense,
              fillColor: {
                linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 },
                stops: [
                  [0, 'rgba(220, 38, 38, 0.24)'],
                  [1, 'rgba(220, 38, 38, 0.02)'],
                ],
              },
            },
            {
              color: theme.profit,
              fillColor: {
                linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 },
                stops: [
                  [0, 'rgba(37, 99, 235, 0.22)'],
                  [1, 'rgba(37, 99, 235, 0.01)'],
                ],
              },
            },
          ],
          point: {
            events: {
              click() {
                openMonth(this.index);
              },
            },
          },
        },
      },
      series: [
        {
          type: 'areaspline',
          name: 'Lucro líquido',
          data: rows.map((row) => Number(row.lucro || 0)),
        },
      ],
    };
  }, [rows, stats, theme, navigate]);

  const latestLabel = stats.latest ? `${stats.latest.month}: ${formatBRL(stats.latest.lucro)}` : null;
  const deltaBadge = stats.deltaPercent != null
    ? `${stats.delta >= 0 ? '+' : ''}${formatPercent(stats.deltaPercent)} vs mês ant.`
    : null;

  return (
    <ChartCard
      title="Evolução do lucro"
      subtitle={latestLabel ? `Últimos 6 meses · ${latestLabel}` : 'Últimos 6 meses'}
      badge={deltaBadge}
      hint="Toque num mês"
      empty={!rows.length}
      footer={stats.best && stats.worst ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>Melhor mês: <strong className="text-emerald-700 dark:text-emerald-400">{stats.best.month} ({formatBRL(stats.best.lucro)})</strong></span>
          <span>Média 6m: <strong className="text-slate-700 dark:text-slate-200">{formatBRL(stats.average)}</strong></span>
        </div>
      ) : null}
    >
      <HighchartBox options={options} minHeight={310} />
    </ChartCard>
  );
}

export default ProfitChart;
