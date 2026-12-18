import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChartCard, SegmentedToggle } from '../charts/ChartCard.jsx';
import { HighchartBox } from '../charts/HighchartBox.jsx';
import { CHART_PALETTE, escapeHtml, formatBRL, formatPercent } from '../charts/highchartsSetup.js';
import { buildBaseChartOptions, useChartTheme } from '../charts/useChartTheme.js';
import { buildCategoryChartRows } from '../../services/chartDataBuilders.js';

export const buildChartRows = (data = []) => buildCategoryChartRows(data, 6);

export function ExpenseChart({ data, month }) {
  const navigate = useNavigate();
  const theme = useChartTheme();
  const [viewMode, setViewMode] = useState('bar');

  const rows = useMemo(() => buildChartRows(data), [data]);
  const totalMonth = useMemo(() => rows.reduce((sum, r) => sum + Number(r.value || 0), 0), [rows]);

  const openCategory = (row) => {
    const params = new URLSearchParams();
    if (row?.category) params.set('tag', row.category);
    if (month) params.set('mes', month);
    params.set('segmento', 'kitnets');
    navigate(`/despesas${params.toString() ? `?${params}` : ''}`);
  };

  const options = useMemo(() => {
    const height = viewMode === 'treemap' ? 290 : Math.max(220, rows.length * 44 + 44);
    const base = buildBaseChartOptions(theme, {
      height,
      exportFilename: `kitnets-despesas-categorias-${month || 'mes'}`,
    });

    if (viewMode === 'treemap') {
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
                <div style="color:${theme.textMuted};margin-top:2px">${escapeHtml(row.name)} · <strong>${formatPercent(row.share)}</strong></div>
                <div style="font-size:11px;color:${theme.profit};margin-top:6px">Toque para ver os lançamentos</div>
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
                  openCategory(this.custom);
                },
              },
            },
            data: rows.map((row, idx) => ({
              name: row.name,
              value: row.value,
              color: CHART_PALETTE.treemapRamp[idx % CHART_PALETTE.treemapRamp.length],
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
        categories: rows.map((row) => row.name),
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
              <div style="color:${theme.textMuted};margin-top:2px">${escapeHtml(row.name)} · <strong>${formatPercent(row.share)}</strong> do total</div>
              <div style="font-size:11px;color:${theme.profit};margin-top:6px">Toque para ver os lançamentos</div>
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
          animation: { duration: 400 },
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
                openCategory(this.custom);
              },
            },
          },
        },
      },
      series: [
        {
          type: 'bar',
          name: 'Despesas',
          data: rows.map((row, idx) => ({
            y: row.value,
            color: idx === 0 ? '#1d4ed8' : (row.isOther ? '#64748b' : '#3b82f6'),
            custom: row,
          })),
        },
      ],
    };
  }, [rows, viewMode, theme, month]);

  return (
    <ChartCard
      title="Despesas por categoria"
      subtitle={`Mês atual · Total ${formatBRL(totalMonth)}`}
      hint="Toque para abrir"
      controls={rows.length > 0 ? (
        <SegmentedToggle
          ariaLabel="Modo de visualização de despesas"
          value={viewMode}
          onChange={setViewMode}
          options={[
            { value: 'bar', label: 'Barras' },
            { value: 'treemap', label: 'Treemap' },
          ]}
        />
      ) : null}
      empty={!rows.length}
      emptyMessage="Nenhuma despesa registrada neste mês."
      className="lg:col-span-2"
    >
      <HighchartBox options={options} minHeight={220} />
    </ChartCard>
  );
}

export default ExpenseChart;
