import React, { useMemo } from 'react';
import { ChartCard } from '../charts/ChartCard.jsx';
import { HighchartBox } from '../charts/HighchartBox.jsx';
import { buildBaseChartOptions, useChartTheme } from '../charts/useChartTheme.js';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const CORES = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#0891b2', '#db2777', '#65a30d', '#ea580c', '#4f46e5', '#0d9488', '#94a3b8'];
const kwh = (value) => `${Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kWh`;
const rotulo = (mes) => `${MESES[Number(mes.slice(5)) - 1]}/${mes.slice(2, 4)}`;

// Consumo de cada mês do ano: kitnets empilhadas, ou uma unidade só.
// historico: saída de buildYearHistory. Barra clara: valor estimado ou mês com dias sem leitura.
export function MonthlyChart({ historico, selecionada, onSelect, onMes }) {
  const theme = useChartTheme();
  const kitnets = historico.linhas.filter((l) => l.tipo === 'kitnet');
  const unidade = historico.linhas.find((l) => l.device_id === selecionada) || null;

  // Com todas juntas, só os meses em que pelo menos metade das kitnets tem dado;
  // senão um mês com uma kitnet só pareceria um mês de consumo baixo.
  const indices = historico.meses.map((_, i) => i).filter((i) => (unidade
    ? Boolean(unidade.valores[i])
    : kitnets.filter((l) => l.valores[i]).length >= Math.ceil(kitnets.length / 2)));
  const meses = indices.map((i) => historico.meses[i]);
  const escondidos = unidade ? [] : historico.meses.filter((_, i) => !indices.includes(i));

  const options = useMemo(() => {
    const base = buildBaseChartOptions(theme, { height: 280, exportFilename: 'energia-por-mes' });
    const ponto = (v, mes) => (v
      ? { y: v.kwh, opacity: v.estimado || v.parcial ? 0.45 : 1, estimado: v.estimado, parcial: v.parcial, mes }
      : { y: null, mes });
    const series = unidade
      ? [{ name: unidade.nome, color: theme.profit, data: indices.map((i) => ponto(unidade.valores[i], historico.meses[i])) }]
      : kitnets.map((l, k) => ({ name: l.nome, color: CORES[k % CORES.length], data: indices.map((i) => ponto(l.valores[i], historico.meses[i])) }));
    return {
      ...base,
      legend: { enabled: !unidade, itemStyle: { color: theme.textMuted, fontWeight: '400', fontSize: '11px' } },
      xAxis: {
        categories: meses.map(rotulo),
        lineColor: theme.axisLine,
        tickLength: 0,
        labels: { style: { color: theme.textMuted, fontSize: '11px' } },
      },
      yAxis: {
        min: 0,
        title: { text: null },
        gridLineColor: theme.grid,
        labels: { format: '{value} kWh', style: { color: theme.textMuted, fontSize: '11px' } },
        stackLabels: { enabled: !unidade, style: { color: theme.textMuted, fontSize: '10px', fontWeight: '500', textOutline: 'none' }, formatter() { return Math.round(this.total).toLocaleString('pt-BR'); } },
      },
      tooltip: {
        ...base.tooltip,
        formatter() {
          const p = this.point;
          const nota = p.estimado ? '<br/>Valor estimado' : p.parcial ? '<br/>Mês com dias sem leitura' : '';
          const total = !unidade && p.total ? `<br/>Todas as kitnets: ${kwh(p.total)}` : '';
          return `<strong>${this.series.name}</strong>, ${rotulo(p.mes)}<br/>${kwh(p.y)}${nota}${total}`;
        },
      },
      plotOptions: {
        column: {
          stacking: unidade ? undefined : 'normal',
          groupPadding: 0.08,
          pointPadding: 0.04,
          maxPointWidth: 48,
          borderWidth: 0,
          animation: { duration: 300 },
          cursor: 'pointer',
          point: { events: { click() { onMes?.(this.mes); } } },
        },
      },
      series: series.map((s) => ({ ...s, type: 'column' })),
    };
  }, [historico, unidade, theme, onMes]);

  const nomesEscondidos = escondidos.map(rotulo).join(', ');
  const subtitulo = [
    'Barra clara: valor estimado ou mês com dias sem leitura. Toque numa barra para ver o rateio do mês.',
    nomesEscondidos ? `${nomesEscondidos} só aparecem escolhendo uma kitnet.` : '',
  ].filter(Boolean).join(' ');

  return (
    <ChartCard
      title="Consumo por mês"
      subtitle={subtitulo}
      controls={(
        <select aria-label="Unidade do gráfico por mês" className="ds-input" value={selecionada} onChange={(e) => onSelect(e.target.value)}>
          <option value="">Todas as kitnets</option>
          {historico.linhas.map((l) => <option key={l.device_id} value={l.device_id}>{l.nome}</option>)}
        </select>
      )}
      empty={!meses.length}
      emptyMessage="Nenhum mês com consumo neste ano."
    >
      <HighchartBox options={options} minHeight={280} />
    </ChartCard>
  );
}
