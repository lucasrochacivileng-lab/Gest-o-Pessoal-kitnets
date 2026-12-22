import React, { useMemo } from 'react';
import { ChartCard } from '../charts/ChartCard.jsx';
import { HighchartBox } from '../charts/HighchartBox.jsx';
import { buildBaseChartOptions, useChartTheme } from '../charts/useChartTheme.js';

const kwh = (value) => `${Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kWh`;

// Consumo dia a dia do mês, de todas as kitnets ou de uma só.
export function DailyChart({ dias, unidades, selecionada, onSelect }) {
  const theme = useChartTheme();
  const medidos = dias.filter((d) => d.kwh !== null);
  const inteiros = medidos.filter((d) => !d.parcial);
  const media = inteiros.length ? inteiros.reduce((s, d) => s + d.kwh, 0) / inteiros.length : null;
  const temParcial = medidos.length > inteiros.length;

  const options = useMemo(() => {
    const base = buildBaseChartOptions(theme, { height: 240, exportFilename: 'energia-por-dia' });
    return {
      ...base,
      legend: { enabled: false },
      xAxis: {
        categories: dias.map((d) => String(Number(d.dia.slice(8)))),
        lineColor: theme.axisLine,
        tickLength: 0,
        labels: { step: 5, style: { color: theme.textMuted, fontSize: '11px' } },
      },
      yAxis: {
        min: 0,
        title: { text: null },
        gridLineColor: theme.grid,
        labels: { format: '{value} kWh', style: { color: theme.textMuted, fontSize: '11px' } },
      },
      tooltip: {
        ...base.tooltip,
        formatter() {
          const d = dias[this.point.index];
          const [, m, dd] = d.dia.split('-');
          return `<strong>${dd}/${m}</strong><br/>${kwh(d.kwh)}${d.parcial ? '<br/>Dia medido só em parte' : ''}`;
        },
      },
      plotOptions: { column: { groupPadding: 0.05, pointPadding: 0.06, maxPointWidth: 24, borderWidth: 0, borderRadius: 4, animation: { duration: 300 } } },
      series: [{
        type: 'column',
        name: 'Consumo (kWh)',
        color: theme.profit,
        data: dias.map((d) => ({ y: d.kwh, opacity: d.parcial ? 0.4 : 1 })),
      }],
    };
  }, [dias, theme]);

  return (
    <ChartCard
      title="Consumo por dia"
      subtitle={media === null ? undefined : `Média de ${kwh(media)} por dia${temParcial ? '. Barra clara: dia medido só em parte' : ''}`}
      controls={(
        <select aria-label="Unidade do gráfico" className="ds-input" value={selecionada} onChange={(e) => onSelect(e.target.value)}>
          <option value="">Todas as kitnets</option>
          {unidades.map((u) => <option key={u.device_id} value={u.device_id}>{u.nome}</option>)}
        </select>
      )}
      empty={!medidos.length}
      emptyMessage="Nenhum dia medido neste mês."
    >
      <HighchartBox options={options} minHeight={240} />
    </ChartCard>
  );
}
