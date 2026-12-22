import React, { useMemo } from 'react';
import { ChartCard } from '../charts/ChartCard.jsx';
import { HighchartBox } from '../charts/HighchartBox.jsx';
import { buildBaseChartOptions, useChartTheme } from '../charts/useChartTheme.js';

const dataCurta = (dia) => dia.split('-').slice(1).reverse().join('/');
export const duracao = (min) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}`);
const vezes = (n) => `${n} ${n === 1 ? 'vez' : 'vezes'}`;

// Bomba do poço: quanto tempo ligou em cada um dos últimos dias.
export function PumpCard({ bomba }) {
  const theme = useChartTheme();
  const { dias, ultimo, normal, alerta } = bomba;

  const options = useMemo(() => {
    const base = buildBaseChartOptions(theme, { height: 200, exportFilename: 'bomba-do-poco' });
    return {
      ...base,
      legend: { enabled: false },
      xAxis: {
        categories: dias.map((d) => dataCurta(d.dia)),
        lineColor: theme.axisLine,
        tickLength: 0,
        labels: { style: { color: theme.textMuted, fontSize: '11px' } },
      },
      yAxis: {
        min: 0,
        title: { text: null },
        allowDecimals: false,
        gridLineColor: theme.grid,
        labels: { format: '{value} min', style: { color: theme.textMuted, fontSize: '11px' } },
      },
      tooltip: {
        ...base.tooltip,
        formatter() {
          const d = dias[this.point.index];
          if (!d.vezes) return `<strong>${dataCurta(d.dia)}</strong><br/>Não ligou`;
          return `<strong>${dataCurta(d.dia)}</strong><br/>${vezes(d.vezes)}, cerca de ${duracao(d.minutos)}<br/>Perto das ${d.horarios.join(', ')}`;
        },
      },
      plotOptions: { column: { groupPadding: 0.05, pointPadding: 0.1, maxPointWidth: 24, borderWidth: 0, borderRadius: 4, animation: { duration: 300 } } },
      series: [{ type: 'column', name: 'Tempo ligada (min)', color: theme.profit, data: dias.map((d) => d.minutos) }],
    };
  }, [dias, theme]);

  const resumo = ultimo
    ? `Em ${dataCurta(ultimo.dia)}: ${ultimo.vezes ? `ligou ${vezes(ultimo.vezes)}, cerca de ${duracao(ultimo.minutos)}` : 'não ligou'}.${normal ? ` Normal: ${duracao(normal)} nos dias em que liga.` : ''}`
    : undefined;

  return (
    <ChartCard
      title="Bomba do poço"
      subtitle={resumo}
      empty={!dias.length}
      emptyMessage="Nenhum dia medido por inteiro ainda."
      footer="Tempo estimado pelo consumo da área comum, com a bomba em cerca de 600 W. O dia de hoje entra depois da gravação das 23:50."
    >
      {alerta ? (
        <p role="alert" className="ds-alert ds-alert-warning mb-3">
          A bomba ligou bem mais que o normal em {dataCurta(ultimo.dia)}: cerca de {duracao(ultimo.minutos)}, contra {duracao(normal)}. Confira se há vazamento ou boia travada.
        </p>
      ) : null}
      <HighchartBox options={options} minHeight={200} />
    </ChartCard>
  );
}
