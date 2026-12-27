import React, { useMemo } from 'react';
import { ArrowDownLeft, ArrowUpRight, Sun } from 'lucide-react';
import { ChartCard } from '../charts/ChartCard.jsx';
import { HighchartBox } from '../charts/HighchartBox.jsx';
import { buildBaseChartOptions, useChartTheme } from '../charts/useChartTheme.js';

const watts = (v) => (v === null || v === undefined ? '—' : `${Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} W`);
const kwh = (v) => `${Number(v || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kWh`;
const hora = (iso) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
const dataCurta = (dia) => String(dia).split('-').slice(1).reverse().join('/');

// Quadro "Solar e rede": dados que o Home Assistant manda a cada 5 minutos.
export function SolarRede({ agora, curva, mes, mesLabel }) {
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

  if (!agora) {
    return (
      <section className="ds-card space-y-2" aria-labelledby="energia-solar">
        <h2 id="energia-solar" className="flex items-center gap-2 text-base font-semibold"><Sun className="h-4 w-4" aria-hidden="true" /> Solar e rede</h2>
        <p className="text-sm text-slate-500">Ainda não chegou nenhum dado do Home Assistant.</p>
      </section>
    );
  }

  const RedeIcon = agora.rede === 'mandando' ? ArrowUpRight : ArrowDownLeft;
  const redeTexto = {
    mandando: 'Mandando para a rede',
    puxando: 'Puxando da rede',
    equilibrio: 'Rede',
  }[agora.rede];

  return (
    <section className="space-y-3" aria-labelledby="energia-solar">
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
              <p className="mt-1 text-xl font-semibold tabular-nums">{kwh(mes.rede_exportada_kwh)}</p>
            </div>
            <div>
              <p className="text-xs uppercase text-slate-500">Puxado da rede</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{kwh(mes.rede_importada_kwh)}</p>
            </div>
          </div>
          <p className="text-xs text-slate-500">
            {mes.autoconsumo_pct !== null ? `${mes.autoconsumo_pct}% do que o solar gerou foi usado nas próprias kitnets. ` : ''}
            Medido pelo Home Assistant desde {dataCurta(mes.primeiro)}, em {mes.dias} {mes.dias === 1 ? 'dia' : 'dias'}.
          </p>
        </div>
      ) : null}
    </section>
  );
}
