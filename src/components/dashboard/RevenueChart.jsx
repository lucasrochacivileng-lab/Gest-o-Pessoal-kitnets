import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChartCard, SegmentedToggle } from '../charts/ChartCard.jsx';
import { HighchartBox } from '../charts/HighchartBox.jsx';
import { escapeHtml, formatBRL, formatCompactBRL, formatPercent } from '../charts/highchartsSetup.js';
import { buildBaseChartOptions, useChartTheme } from '../charts/useChartTheme.js';

export function RevenueChart({ data }) {
  const navigate = useNavigate();
  const theme = useChartTheme();
  const [showProfitLine, setShowProfitLine] = useState(true);
  const rows = data || [];

  const totals = useMemo(() => {
    const income = rows.reduce((s, r) => s + Number(r.receitas || 0), 0);
    const expense = rows.reduce((s, r) => s + Number(r.despesas || 0), 0);
    const margin = income > 0 ? ((income - expense) / income) * 100 : null;
    return { income, expense, margin };
  }, [rows]);

  const options = useMemo(() => {
    const base = buildBaseChartOptions(theme, {
      height: 310,
      zoomType: 'x',
      exportFilename: 'kitnets-receitas-x-despesas',
    });

    const openMonthByIndex = (index) => {
      const monthKey = rows[index]?.monthKey;
      if (monthKey) navigate(`/extrato?mes=${monthKey}&filtro=kitnets`);
    };

    const series = [
      {
        type: 'column',
        name: 'Receitas',
        color: theme.income,
        borderRadius: 5,
        borderWidth: 0,
        maxPointWidth: 34,
        data: rows.map((row, idx) => ({ y: Number(row.receitas || 0), custom: { idx, row } })),
      },
      {
        type: 'column',
        name: 'Despesas',
        color: theme.expense,
        borderRadius: 5,
        borderWidth: 0,
        maxPointWidth: 34,
        data: rows.map((row, idx) => ({ y: Number(row.despesas || 0), custom: { idx, row } })),
      },
    ];

    if (showProfitLine) {
      series.push({
        type: 'spline',
        name: 'Resultado líquido',
        color: theme.profit,
        lineWidth: 2.5,
        marker: {
          radius: 4,
          lineWidth: 2,
          lineColor: theme.isDark ? '#0f172a' : '#ffffff',
          fillColor: theme.profit,
        },
        data: rows.map((row, idx) => ({ y: Number(row.lucro || 0), custom: { idx, row } })),
      });
    }

    return {
      ...base,
      xAxis: {
        categories: rows.map((row) => row.month),
        crosshair: { color: theme.hoverFill },
        lineColor: theme.axisLine,
        tickLength: 0,
        labels: { style: { color: theme.textMuted, fontSize: '12px' } },
      },
      yAxis: {
        title: { text: null },
        gridLineColor: theme.grid,
        plotLines: [{ value: 0, color: theme.zeroLine, width: 1, zIndex: 2 }],
        labels: {
          style: { color: theme.textMuted, fontSize: '11px' },
          formatter() {
            return formatCompactBRL(this.value);
          },
        },
      },
      tooltip: {
        ...base.tooltip,
        shared: true,
        formatter() {
          const idx = this.points?.[0]?.point?.index ?? 0;
          const row = rows[idx];
          if (!row) return '';
          const rec = Number(row.receitas || 0);
          const desp = Number(row.despesas || 0);
          const luc = Number(row.lucro ?? rec - desp);
          const margin = rec > 0 ? ((luc / rec) * 100) : null;
          return `
            <div style="min-width:170px">
              <div style="font-weight:600;margin-bottom:6px;color:${theme.textMuted}">${escapeHtml(row.month)}</div>
              <div style="display:flex;justify-content:space-between;gap:14px;margin:2px 0">
                <span><span style="color:${theme.income}">●</span> Receitas</span>
                <strong>${formatBRL(rec)}</strong>
              </div>
              <div style="display:flex;justify-content:space-between;gap:14px;margin:2px 0">
                <span><span style="color:${theme.expense}">●</span> Despesas</span>
                <strong>${formatBRL(desp)}</strong>
              </div>
              <div style="border-top:1px solid ${theme.grid};margin:6px 0 4px;padding-top:4px;display:flex;justify-content:space-between;gap:14px">
                <span style="color:${theme.profit}">● Resultado</span>
                <strong style="color:${luc < 0 ? theme.expense : theme.tooltipText}">${formatBRL(luc)}</strong>
              </div>
              ${margin != null ? `<div style="font-size:11px;color:${theme.textMuted}">Margem líquida: <strong>${formatPercent(margin)}</strong></div>` : ''}
              <div style="font-size:11px;color:${theme.profit};margin-top:6px">Toque para abrir o extrato do mês</div>
            </div>
          `;
        },
      },
      plotOptions: {
        series: {
          cursor: 'pointer',
          animation: { duration: 420 },
          point: {
            events: {
              click() {
                openMonthByIndex(this.index);
              },
            },
          },
        },
        column: {
          groupPadding: 0.16,
          pointPadding: 0.06,
        },
      },
      series,
    };
  }, [rows, theme, showProfitLine, navigate]);

  return (
    <ChartCard
      title="Receitas × Despesas"
      subtitle={`Últimos 6 meses realizados${totals.margin != null ? ` · Margem média: ${formatPercent(totals.margin)}` : ''}`}
      hint="Toque num mês"
      controls={(
        <SegmentedToggle
          ariaLabel="Exibir linha de resultado"
          value={showProfitLine ? 'combo' : 'bars'}
          onChange={(v) => setShowProfitLine(v === 'combo')}
          options={[
            { value: 'combo', label: '+ Lucro' },
            { value: 'bars', label: 'Só barras' },
          ]}
        />
      )}
      empty={!rows.length}
      emptyMessage="Sem movimentações realizadas nos últimos 6 meses."
    >
      <HighchartBox options={options} minHeight={310} />
    </ChartCard>
  );
}

export default RevenueChart;
