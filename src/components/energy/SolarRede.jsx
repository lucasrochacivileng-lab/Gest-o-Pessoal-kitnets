import React, { useMemo } from 'react';
import { ArrowDownLeft, ArrowUpRight, Sun } from 'lucide-react';
import { ChartCard } from '../charts/ChartCard.jsx';
import { HighchartBox } from '../charts/HighchartBox.jsx';
import { buildBaseChartOptions, useChartTheme } from '../charts/useChartTheme.js';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const watts = (v) => (v === null || v === undefined ? '—' : `${Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} W`);
const kwh = (v) => `${Number(v || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kWh`;
const kwhOpcional = (v) => (v === null || v === undefined ? '—' : kwh(v));
const hora = (iso) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
const dataCurta = (dia) => String(dia).split('-').slice(1).reverse().join('/');
const rotuloMes = (mes) => `${MESES[Number(mes.slice(5)) - 1]}/${mes.slice(2, 4)}`;

// Quadro "Solar e rede": dados ao vivo do Home Assistant + histórico diário/mensal do SAJ Elekeeper.
export function SolarRede({ agora, curva, mes, mesLabel, monthKey, solarDiario = [], solarMensal = null, onMes }) {
  const theme = useChartTheme();

  const options = useMemo(() => {
    const base = buildBaseChartOptions(theme, { height: 220, exportFilename: 'solar-e-consumo-hoje' });
    return {
      ...base,
      legend: { ...base.legend, enabled: true, align: 'left', verticalAlign: 'top' },
      xAxis: {
        categories: curva.map((p) => hora(p.t)),
        lineColor: theme.axisLine,
        tickLength: 0,
        labels: { step: 24, style: { color: theme.textMuted, fontSize: '11px' } },
      },
      yAxis: {
        min: 0,
        title: { text: null },
        gridLineColor: theme.grid,
        labels: { format: '{value} W', style: { color: theme.textMuted, fontSize: '11px' } },
      },
      tooltip: { ...base.tooltip, shared: true, valueSuffix: ' W', valueDecimals: 0 },
      plotOptions: { series: { marker: { enabled: false }, animation: { duration: 300 } } },
      series: [
        { type: 'areaspline', name: 'Solar', color: theme.warning, fillOpacity: 0.25, data: curva.map((p) => p.solar) },
        { type: 'spline', name: 'Consumo dos disjuntores', color: theme.profit, data: curva.map((p) => p.consumo) },
      ],
    };
  }, [curva, theme]);

  const optionsMensal = useMemo(() => {
    if (!solarMensal?.meses?.length) return null;
    const base = buildBaseChartOptions(theme, { height: 240, exportFilename: `solar-por-mes-${solarMensal.ano}` });
    return {
      ...base,
      legend: { enabled: false },
      xAxis: {
        categories: solarMensal.meses.map((m) => rotuloMes(m.mes)),
        lineColor: theme.axisLine,
        tickLength: 0,
        labels: { style: { color: theme.textMuted, fontSize: '11px' } },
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
          const p = this.point;
          const nota = p.estimado ? '<br/>Inclui dias estimados' : '';
          return `<strong>${rotuloMes(p.mes)}</strong><br/>${kwh(p.y)} (${p.dias} ${p.dias === 1 ? 'dia' : 'dias'})${nota}`;
        },
      },
      plotOptions: {
        column: {
          maxPointWidth: 48,
          borderWidth: 0,
          animation: { duration: 300 },
          cursor: onMes ? 'pointer' : 'default',
          point: { events: { click() { onMes?.(this.mes); } } },
          dataLabels: {
            enabled: true,
            style: { color: theme.textMuted, fontSize: '10px', fontWeight: '500', textOutline: 'none' },
            formatter() { return Math.round(this.y).toLocaleString('pt-BR'); },
          },
        },
      },
      series: [{
        type: 'column',
        name: 'Geração solar',
        data: solarMensal.meses.map((m) => ({
          y: Math.round(m.solar_kwh * 100) / 100,
          mes: m.mes,
          dias: m.dias,
          estimado: m.estimado,
          color: m.mes === monthKey ? theme.warning : '#f59e0b99',
        })),
      }],
    };
  }, [solarMensal, monthKey, theme, onMes]);

  const optionsDiario = useMemo(() => {
    if (solarDiario.length <= 1) return null;
    const base = buildBaseChartOptions(theme, { height: 220, exportFilename: `solar-diario-${monthKey || 'mes'}` });
    return {
      ...base,
      legend: { enabled: false },
      xAxis: {
        categories: solarDiario.map((d) => dataCurta(d.dia)),
        lineColor: theme.axisLine,
        tickLength: 0,
        labels: { style: { color: theme.textMuted, fontSize: '11px' } },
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
          const p = this.point;
          const nota = p.estimado ? '<br/>Valor estimado (média do período)' : '';
          return `<strong>${dataCurta(p.dia)}</strong><br/>${kwh(p.y)}${nota}`;
        },
      },
      plotOptions: {
        column: {
          maxPointWidth: 28,
          borderWidth: 0,
          animation: { duration: 300 },
        },
      },
      series: [{
        type: 'column',
        name: 'Geração solar',
        color: theme.warning,
        data: solarDiario.map((d) => ({
          y: Math.round(d.solar_kwh * 100) / 100,
          dia: d.dia,
          estimado: d.estimado,
          opacity: d.estimado ? 0.45 : 1,
        })),
      }],
    };
  }, [solarDiario, monthKey, theme]);

  if (!agora && !mes && !solarMensal?.meses?.length) {
    return (
      <section className="ds-card space-y-2" aria-labelledby="energia-solar">
        <h2 id="energia-solar" className="flex items-center gap-2 text-base font-semibold"><Sun className="h-4 w-4" aria-hidden="true" /> Solar e rede</h2>
        <p className="text-sm text-slate-500">Ainda não chegou nenhum dado do Home Assistant.</p>
      </section>
    );
  }

  const RedeIcon = agora?.rede === 'mandando' ? ArrowUpRight : ArrowDownLeft;
  const redeTexto = agora ? {
    mandando: 'Mandando para a rede',
    puxando: 'Puxando da rede',
    equilibrio: 'Rede',
  }[agora.rede] : '';

  const notaMes = () => {
    if (!mes) return '';
    if (!mes.tem_historico) {
      return `${mes.autoconsumo_pct !== null ? `${mes.autoconsumo_pct}% do que o solar gerou foi usado nas próprias kitnets. ` : ''}Medido pelo Home Assistant desde ${dataCurta(mes.primeiro)}, em ${mes.dias} ${mes.dias === 1 ? 'dia' : 'dias'}.`;
    }
    if (mes.dias_rede === 0) {
      return `Histórico importado do inversor SAJ Elekeeper (${mes.dias} ${mes.dias === 1 ? 'dia' : 'dias'}). A medição da rede começou em 27/12/2026.${mes.tem_estimado ? ' Dias com barra clara são estimados.' : ''}`;
    }
    return `Geração solar de ${mes.dias} ${mes.dias === 1 ? 'dia' : 'dias'} (SAJ Elekeeper + Home Assistant); rede medida pelo Home Assistant desde ${dataCurta(mes.primeiro_rede)} (${mes.dias_rede} ${mes.dias_rede === 1 ? 'dia' : 'dias'}).`;
  };

  return (
    <section className="space-y-3" aria-labelledby="energia-solar">
      {agora ? (
        <div className="ds-card space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 id="energia-solar" className="flex items-center gap-2 text-base font-semibold"><Sun className="h-4 w-4" aria-hidden="true" /> Solar e rede</h2>
            <p className="text-xs text-slate-500">Home Assistant, a cada 5 minutos. Última leitura às {hora(agora.lido_em)}.</p>
          </div>
          {agora.atrasado ? (
            <p role="alert" className="ds-alert ds-alert-warning">
              O Home Assistant não manda dados desde as {hora(agora.lido_em)}. Pode ser a internet das kitnets ou o servidor desligado.
            </p>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <p className="text-xs uppercase text-slate-500">Solar agora</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{watts(agora.solar_w)}</p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <p className="text-xs uppercase text-slate-500">Consumo dos disjuntores</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{watts(agora.consumo_w)}</p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <p className="flex items-center gap-1 text-xs uppercase text-slate-500"><RedeIcon className="h-3 w-3" aria-hidden="true" /> {redeTexto}</p>
              <p className={`mt-1 text-2xl font-semibold tabular-nums ${agora.rede === 'mandando' ? 'text-emerald-700 dark:text-emerald-400' : ''}`}>{watts(agora.rede_w)}</p>
            </div>
          </div>
          <p className="text-xs text-slate-500">
            A rede é calculada: consumo dos 11 disjuntores menos a geração do inversor. O que não passa pelos disjuntores, como as arandelas, fica de fora.
          </p>
        </div>
      ) : null}

      {curva.length > 1 ? (
        <ChartCard title="Hoje" subtitle="Geração solar e consumo dos disjuntores, a cada 5 minutos">
          <HighchartBox options={options} minHeight={220} />
        </ChartCard>
      ) : null}

      {mes ? (
        <div className="ds-card space-y-2">
          <h3 className="text-sm font-semibold">Solar em {mesLabel}</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <p className="text-xs uppercase text-slate-500">Gerado</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{kwh(mes.solar_kwh)}</p>
            </div>
            <div>
              <p className="text-xs uppercase text-slate-500">Mandado para a rede</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{kwhOpcional(mes.rede_exportada_kwh)}</p>
            </div>
            <div>
              <p className="text-xs uppercase text-slate-500">Puxado da rede</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{kwhOpcional(mes.rede_importada_kwh)}</p>
            </div>
          </div>
          <p className="text-xs text-slate-500">{notaMes()}</p>
        </div>
      ) : null}

      {optionsDiario ? (
        <ChartCard
          title={`Geração solar por dia em ${mesLabel}`}
          subtitle={mes?.tem_estimado ? 'Em kWh por dia (SAJ Elekeeper / Home Assistant). Barra clara: média estimada.' : 'Em kWh por dia (SAJ Elekeeper / Home Assistant).'}
        >
          <HighchartBox options={optionsDiario} minHeight={220} />
        </ChartCard>
      ) : null}

      {optionsMensal ? (
        <ChartCard
          title={`Geração solar por mês em ${solarMensal.ano}`}
          subtitle={`Total no ano: ${kwh(solarMensal.total_kwh)} (SAJ Elekeeper + Home Assistant). Toque num mês para selecionar.`}
        >
          <HighchartBox options={optionsMensal} minHeight={240} />
        </ChartCard>
      ) : null}
    </section>
  );
}
