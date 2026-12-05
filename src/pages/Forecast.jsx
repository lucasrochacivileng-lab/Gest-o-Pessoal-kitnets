import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useReportFilters } from '../hooks/useReportFilters.js';
import { repository } from '../repository/index.js';
import { buildForecast } from '../services/forecastService.js';
import { buildForecastSourceBreakdown, buildForecastTimeline } from '../services/chartDataBuilders.js';
import { MonthChips } from '../components/ui/MonthChips.jsx';
import { ChartCard } from '../components/charts/ChartCard.jsx';
import { HighchartBox } from '../components/charts/HighchartBox.jsx';
import { escapeHtml, formatBRL, formatCompactBRL } from '../components/charts/highchartsSetup.js';
import { buildBaseChartOptions, useChartTheme } from '../components/charts/useChartTheme.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import { currentMonthLocal } from '../services/dateUtils.js';

const money = (value = 0) => Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const currentMonthKey = () => currentMonthLocal();

const dayOf = (date) => {
  const day = String(date || '').slice(8, 10);
  return day ? `dia ${Number(day)}` : '—';
};

function ForecastTable({ title, rows, total, tone }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
        <p className={`text-lg font-semibold ${tone}`}>{money(total)}</p>
      </div>
      {rows.length ? (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                <th className="py-2 pr-3">Quando</th>
                <th className="py-2 pr-3">Item</th>
                <th className="hidden py-2 pr-3 sm:table-cell">Origem</th>
                <th className="py-2 text-right">Valor</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={`${row.label}-${index}`} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                  <td className="whitespace-nowrap py-2.5 pr-3 font-medium text-slate-500">{dayOf(row.date)}</td>
                  <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">
                    {row.label}
                    <span className="flex items-center gap-1 text-xs font-normal text-slate-400 sm:hidden">
                      {row.source}
                      {row.received ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : null}
                    </span>
                  </td>
                  <td className="hidden py-2.5 pr-3 text-xs text-slate-500 sm:table-cell">
                    <span className="flex items-center gap-1">
                      {row.source}
                      {row.received ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : null}
                    </span>
                  </td>
                  <td className="whitespace-nowrap py-2.5 text-right font-semibold text-slate-900 dark:text-slate-100">{money(row.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-4 text-sm text-slate-500">Nada previsto para este mês.</p>
      )}
    </div>
  );
}

export default function Forecast() {
  const { month, setMonth } = useReportFilters();
  const theme = useChartTheme();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const [contracts, receivables, kitnets, expenses, personal, projects, expertReports] = await Promise.all([
        repository.list('Contract'),
        repository.list('Receivable'),
        repository.list('Kitnet'),
        repository.list('Expense'),
        repository.list('PersonalIncome'),
        repository.list('ComplementaryProject'),
        repository.list('ExpertReport'),
      ]);
      setData({ contracts, receivables, kitnets, expenses, personal, projects, expertReports });
      setLoading(false);
    };

    load();
  }, []);

  const forecast = useMemo(() => {
    if (!data) return null;
    return buildForecast({ ...data, month, currentMonth: currentMonthKey() });
  }, [data, month]);

  const timeline = useMemo(
    () => (forecast ? buildForecastTimeline(forecast, month) : { days: [], lowestDay: null, peakDay: null, negativeDaysCount: 0 }),
    [forecast, month],
  );

  const breakdown = useMemo(
    () => (forecast ? buildForecastSourceBreakdown(forecast) : { incomes: [], outgoings: [] }),
    [forecast],
  );

  const timelineOptions = useMemo(() => {
    const base = buildBaseChartOptions(theme, {
      height: 320,
      zoomType: 'x',
      exportFilename: `previsao-fluxo-diario-${month}`,
    });

    return {
      ...base,
      xAxis: {
        categories: timeline.days.map((d) => d.label),
        crosshair: { color: theme.hoverFill },
        lineColor: theme.axisLine,
        tickLength: 0,
        labels: { style: { color: theme.textMuted, fontSize: '11px' } },
      },
      yAxis: {
        title: { text: null },
        gridLineColor: theme.grid,
        plotLines: [{ value: 0, color: theme.zeroLine, width: 1.5, zIndex: 3 }],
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
          const d = timeline.days[idx];
          if (!d) return '';
          const previewItems = [
            ...d.inItems.slice(0, 2).map((label) => `<div style="font-size:11px;color:${theme.income}">+ ${escapeHtml(label)}</div>`),
            ...d.outItems.slice(0, 2).map((label) => `<div style="font-size:11px;color:${theme.expense}">− ${escapeHtml(label)}</div>`),
          ];
          const extraCount = Math.max(0, d.inItems.length - 2) + Math.max(0, d.outItems.length - 2);
          return `
            <div style="min-width:205px">
              <div style="font-weight:600;color:${theme.textMuted};margin-bottom:5px">${escapeHtml(d.label)}</div>
              <div style="display:flex;justify-content:space-between;gap:14px"><span><span style="color:${theme.income}">●</span> Entradas</span><strong>${formatBRL(d.inflow)}</strong></div>
              <div style="display:flex;justify-content:space-between;gap:14px"><span><span style="color:${theme.expense}">●</span> Saídas</span><strong>${formatBRL(d.outflow)}</strong></div>
              <div style="border-top:1px solid ${theme.grid};margin:5px 0;padding-top:4px;display:flex;justify-content:space-between;gap:14px">
                <span>Saldo acumulado</span><strong style="color:${d.runningBalance < 0 ? theme.expense : theme.profit}">${formatBRL(d.runningBalance)}</strong>
              </div>
              ${previewItems.join('')}
              ${extraCount > 0 ? `<div style="font-size:11px;color:${theme.textMuted};margin-top:2px">+ ${extraCount} outro(s) item(ns)</div>` : ''}
            </div>
          `;
        },
      },
      plotOptions: {
        column: { borderRadius: 4, borderWidth: 0, maxPointWidth: 26 },
        areaspline: {
          lineWidth: 2.6,
          marker: { radius: 3.5, lineWidth: 1.5, lineColor: theme.isDark ? '#0f172a' : '#ffffff' },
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
                stops: [[0, 'rgba(37,99,235,0.18)'], [1, 'rgba(37,99,235,0.01)']],
              },
            },
          ],
        },
      },
      series: [
        { type: 'column', name: 'Entradas do dia', color: theme.income, data: timeline.days.map((d) => d.inflow) },
        { type: 'column', name: 'Saídas do dia', color: theme.expense, data: timeline.days.map((d) => -d.outflow) },
        { type: 'areaspline', name: 'Saldo acumulado', color: theme.profit, data: timeline.days.map((d) => d.runningBalance), zIndex: 4 },
      ],
    };
  }, [timeline, theme, month]);

  const sourcesOptions = useMemo(() => {
    const combined = [
      ...breakdown.incomes.map((r) => ({ ...r, signed: r.value })),
      ...breakdown.outgoings.map((r) => ({ ...r, signed: -r.value })),
    ];
    const height = Math.max(240, combined.length * 36 + 50);
    const base = buildBaseChartOptions(theme, {
      height,
      exportFilename: `previsao-origens-${month}`,
    });

    return {
      ...base,
      legend: { enabled: false },
      xAxis: {
        categories: combined.map((r) => r.name),
        lineWidth: 0,
        tickLength: 0,
        labels: { style: { color: theme.text, fontSize: '11px', fontWeight: '500' } },
      },
      yAxis: {
        title: { text: null },
        gridLineColor: theme.grid,
        plotLines: [{ value: 0, color: theme.zeroLine, width: 1.5, zIndex: 3 }],
        labels: {
          style: { color: theme.textMuted, fontSize: '11px' },
          formatter() { return formatCompactBRL(this.value); },
        },
      },
      tooltip: {
        ...base.tooltip,
        formatter() {
          const item = this.point.custom;
          if (!item) return '';
          return `
            <div>
              <div style="font-weight:700;color:${item.kind === 'income' ? theme.income : theme.expense}">${item.kind === 'income' ? '+' : '−'} ${formatBRL(item.value)}</div>
              <div style="color:${theme.textMuted};margin-top:2px">${escapeHtml(item.name)} · ${item.count} lançamento(s)</div>
            </div>
          `;
        },
      },
      plotOptions: {
        bar: {
          borderRadius: 4,
          borderWidth: 0,
          pointWidth: 18,
          dataLabels: {
            enabled: true,
            style: { color: theme.textMuted, fontSize: '11px', fontWeight: '600', textOutline: 'none' },
            formatter() {
              const item = this.point.custom;
              return `${item?.kind === 'income' ? '+' : '−'}${formatCompactBRL(item?.value || 0)}`;
            },
          },
        },
      },
      series: [
        {
          type: 'bar',
          name: 'Previsto por origem',
          data: combined.map((item) => ({
            y: item.signed,
            color: item.kind === 'income' ? theme.income : theme.expense,
            custom: item,
          })),
        },
      ],
    };
  }, [breakdown, theme, month]);

  const lowestBadge = timeline.lowestDay
    ? (timeline.lowestDay.runningBalance < 0
      ? `Atenção no ${timeline.lowestDay.label}: ${formatBRL(timeline.lowestDay.runningBalance)}`
      : `Folga mínima no ${timeline.lowestDay.label}: ${formatBRL(timeline.lowestDay.runningBalance)}`)
    : null;

  return (
    <div className="space-y-6">
      <PageHeader title="Previsão" description="Entradas e saídas previstas: aluguéis, projetos, parcelas e orçamento." />

      <MonthChips value={month} onChange={setMonth} />

      {loading || !forecast ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-slate-500">Calculando previsão...</div>
      ) : (
        <>
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs uppercase tracking-normal text-slate-500">Saldo previsto do mês</p>
            <p className={`mt-2 text-3xl font-bold ${forecast.balance >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{money(forecast.balance)}</p>
            <p className="mt-1 text-sm text-slate-500">{money(forecast.totalIn)} previstos para entrar − {money(forecast.totalOut)} previstos para sair</p>
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <ChartCard
              title="Curva de caixa prevista (dia a dia)"
              subtitle="Entradas (+), saídas (−) e saldo acumulado para antecipar dias de aperto no mês"
              badge={lowestBadge}
              className="xl:col-span-2"
              empty={!timeline.days.length}
              emptyMessage="Nenhuma entrada ou saída prevista para este mês."
            >
              <HighchartBox options={timelineOptions} minHeight={320} />
            </ChartCard>

            <ChartCard
              title="Peso por origem"
              subtitle="Entradas à direita e saídas à esquerda"
              empty={!breakdown.incomes.length && !breakdown.outgoings.length}
              emptyMessage="Sem origens previstas."
            >
              <HighchartBox options={sourcesOptions} minHeight={260} />
            </ChartCard>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <ForecastTable title="Receitas previstas" rows={forecast.incomes} total={forecast.totalIn} tone="text-emerald-600" />
            <ForecastTable title="Despesas previstas" rows={forecast.outgoings} total={forecast.totalOut} tone="text-red-600" />
          </div>

          <p className="text-xs text-slate-500">
            Dica: cadastre em Finanças Pessoais os itens recorrentes (salário, parcelas, orçamento médio de alimentação/combustível)
            marcando &ldquo;Recorrente&rdquo; — eles passam a aparecer aqui em todos os meses futuros.
          </p>
        </>
      )}
    </div>
  );
}
