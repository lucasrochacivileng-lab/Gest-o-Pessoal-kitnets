import React, { useEffect, useMemo, useState } from 'react';
import { useReportFilters } from '../hooks/useReportFilters.js';
import { repository } from '../repository/index.js';
import { useEntitySync } from '../hooks/useEntitySync.js';
import { MonthChips } from '../components/ui/MonthChips.jsx';
import { ChartCard, SegmentedToggle } from '../components/charts/ChartCard.jsx';
import { HighchartBox } from '../components/charts/HighchartBox.jsx';
import { escapeHtml, formatBRL, formatCompactBRL, formatPercent } from '../components/charts/highchartsSetup.js';
import { buildBaseChartOptions, useChartTheme } from '../components/charts/useChartTheme.js';
import { financialService } from '../services/financialService';
import { buildKitnetResults } from '../services/kitnetResultService.js';
import { buildKitnetComparison } from '../services/chartDataBuilders.js';
import PageHeader from '../components/ui/PageHeader.jsx';

const money = (value) => financialService.formatCurrency(value);
const resultTone = (value) => (value < 0 ? 'text-red-600' : 'text-slate-900 dark:text-slate-100');

export default function KitnetResult() {
  const { month: competence, setMonth: setCompetence } = useReportFilters();
  const theme = useChartTheme();
  const [data, setData] = useState(null);
  const [sortBy, setSortBy] = useState('result');
  const [chartMode, setChartMode] = useState('comparison');

  const load = async () => {
    const [kitnets, payments, expenses, personal, receivables, contracts] = await Promise.all([
      repository.list('Kitnet'),
      repository.list('Payment'),
      repository.list('Expense'),
      repository.list('PersonalIncome'),
      repository.list('Receivable'),
      repository.list('Contract'),
    ]);
    setData({ kitnets, payments, expenses, personal, receivables, contracts });
  };

  useEffect(() => {
    load();
  }, []);

  useEntitySync(['Kitnet', 'Payment', 'Expense', 'PersonalIncome', 'Receivable', 'Contract'], load);

  const result = useMemo(
    () => (data ? buildKitnetResults({ ...data, monthKey: competence }) : null),
    [data, competence],
  );

  const comparisonRows = useMemo(
    () => (result ? buildKitnetComparison(result, sortBy) : []),
    [result, sortBy],
  );

  const chartOptions = useMemo(() => {
    const height = Math.max(280, comparisonRows.length * 42 + 64);
    const base = buildBaseChartOptions(theme, {
      height,
      exportFilename: `resultado-por-kitnet-${competence}`,
    });

    if (chartMode === 'net') {
      return {
        ...base,
        legend: { enabled: false },
        xAxis: {
          categories: comparisonRows.map((r) => r.name),
          lineColor: theme.axisLine,
          tickLength: 0,
          labels: { style: { color: theme.text, fontSize: '12px', fontWeight: '500' } },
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
            const row = this.point.custom;
            if (!row) return '';
            return `
              <div style="min-width:185px">
                <div style="font-weight:600;color:${theme.textMuted};margin-bottom:5px">${escapeHtml(row.name)}</div>
                <div style="display:flex;justify-content:space-between;gap:14px"><span>Aluguel</span><strong style="color:${theme.income}">${formatBRL(row.income)}</strong></div>
                <div style="display:flex;justify-content:space-between;gap:14px"><span>Despesas</span><strong style="color:${theme.expense}">${formatBRL(row.expense)}</strong></div>
                <div style="border-top:1px solid ${theme.grid};margin-top:5px;padding-top:4px;display:flex;justify-content:space-between;gap:14px">
                  <span>Resultado</span><strong style="color:${row.result < 0 ? theme.expense : theme.profit}">${formatBRL(row.result)}</strong>
                </div>
                ${row.marginPct != null ? `<div style="font-size:11px;color:${theme.textMuted};margin-top:4px">Margem operacional: <strong>${formatPercent(row.marginPct)}</strong></div>` : ''}
              </div>
            `;
          },
        },
        plotOptions: {
          bar: {
            borderRadius: 5,
            borderWidth: 0,
            pointWidth: 22,
            dataLabels: {
              enabled: true,
              style: { color: theme.textMuted, fontSize: '11px', fontWeight: '600', textOutline: 'none' },
              formatter() { return formatBRL(this.y); },
            },
          },
        },
        series: [
          {
            type: 'bar',
            name: 'Resultado líquido',
            data: comparisonRows.map((row) => ({
              y: row.result,
              color: row.result < 0 ? theme.expense : (row.isGeneral ? theme.textMuted : theme.profit),
              custom: row,
            })),
          },
        ],
      };
    }

    return {
      ...base,
      xAxis: {
        categories: comparisonRows.map((r) => r.name),
        lineColor: theme.axisLine,
        tickLength: 0,
        labels: { style: { color: theme.text, fontSize: '12px', fontWeight: '500' } },
      },
      yAxis: {
        title: { text: null },
        gridLineColor: theme.grid,
        plotLines: [{ value: 0, color: theme.zeroLine, width: 1 }],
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
          const row = comparisonRows[idx];
          if (!row) return '';
          return `
            <div style="min-width:185px">
              <div style="font-weight:600;color:${theme.textMuted};margin-bottom:5px">${escapeHtml(row.name)}</div>
              <div style="display:flex;justify-content:space-between;gap:14px"><span><span style="color:${theme.income}">●</span> Aluguel</span><strong>${formatBRL(row.income)}</strong></div>
              <div style="display:flex;justify-content:space-between;gap:14px"><span><span style="color:${theme.expense}">●</span> Despesas</span><strong>${formatBRL(row.expense)}</strong></div>
              <div style="border-top:1px solid ${theme.grid};margin-top:5px;padding-top:4px;display:flex;justify-content:space-between;gap:14px">
                <span>Resultado</span><strong style="color:${row.result < 0 ? theme.expense : theme.profit}">${formatBRL(row.result)}</strong>
              </div>
              ${row.marginPct != null ? `<div style="font-size:11px;color:${theme.textMuted};margin-top:4px">Margem operacional: <strong>${formatPercent(row.marginPct)}</strong></div>` : ''}
            </div>
          `;
        },
      },
      plotOptions: {
        bar: {
          borderRadius: 4,
          borderWidth: 0,
          groupPadding: 0.14,
          pointPadding: 0.05,
        },
      },
      series: [
        { type: 'bar', name: 'Aluguel recebido', color: theme.income, data: comparisonRows.map((r) => r.income) },
        { type: 'bar', name: 'Despesas', color: theme.expense, data: comparisonRows.map((r) => r.expense) },
      ],
    };
  }, [comparisonRows, chartMode, theme, competence]);

  const marginGlobal = result && result.totals.income > 0
    ? ((result.totals.result / result.totals.income) * 100)
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Resultado por kitnet"
        description={(
          <>
            Aluguel recebido de cada unidade menos as despesas vinculadas a ela. Custos &ldquo;Geral&rdquo; (que cobrem todas as
            unidades) aparecem à parte e ainda não são rateados. Somente lançamentos confirmados. Valores sem unidade identificada ficam em Geral.
          </>
        )}
      />

      <MonthChips value={competence} onChange={setCompetence} />

      {!result ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-slate-500">Carregando resultado...</div>
      ) : (
        <>
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs uppercase tracking-normal text-slate-500">Resultado das kitnets no mês</p>
              {marginGlobal != null ? (
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  Margem líquida: {formatPercent(marginGlobal)}
                </span>
              ) : null}
            </div>
            <p className={`mt-2 text-2xl font-semibold tabular-nums ${resultTone(result.totals.result)}`}>
              {money(result.totals.result)}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {money(result.totals.income)} de aluguéis − {money(result.totals.expense)} de despesas
              {result.geral.expense > 0 ? ` (inclui ${money(result.geral.expense)} em custos Gerais)` : ''}
            </p>
          </div>

          <ChartCard
            title="Rentabilidade por unidade"
            subtitle="Compare aluguel recebido, despesas diretas e resultado líquido de cada kitnet."
            controls={comparisonRows.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <SegmentedToggle
                  ariaLabel="Modo do gráfico por kitnet"
                  value={chartMode}
                  onChange={setChartMode}
                  options={[
                    { value: 'comparison', label: 'Aluguel × Desp.' },
                    { value: 'net', label: 'Resultado' },
                  ]}
                />
                <SegmentedToggle
                  ariaLabel="Ordenação das unidades"
                  value={sortBy}
                  onChange={setSortBy}
                  options={[
                    { value: 'result', label: 'Maior lucro' },
                    { value: 'name', label: 'Nome' },
                  ]}
                />
              </div>
            ) : null}
            empty={!comparisonRows.length}
            emptyMessage="Nenhuma kitnet com movimentação neste mês."
          >
            <HighchartBox options={chartOptions} minHeight={280} />
          </ChartCard>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/70">
                <tr>
                  <th className="px-4 py-3">Kitnet</th>
                  <th className="px-4 py-3 text-right">Aluguel</th>
                  <th className="px-4 py-3 text-right">Despesas</th>
                  <th className="px-4 py-3 text-right">Resultado</th>
                </tr>
              </thead>
              <tbody>
                {result.kitnets.map((kitnet) => (
                  <tr key={kitnet.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="px-4 py-3 text-slate-900 dark:text-slate-100">{kitnet.name}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-emerald-700 dark:text-emerald-400">{money(kitnet.income)}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-red-600 dark:text-red-400">{money(kitnet.expense)}</td>
                    <td className={`px-4 py-3 text-right font-semibold tabular-nums ${resultTone(kitnet.result)}`}>
                      {money(kitnet.result)}
                    </td>
                  </tr>
                ))}
                {result.geral.expense > 0 || result.geral.income > 0 ? (
                  <tr className="border-t border-slate-100 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/40">
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">Geral / sem unidade (não rateado)</td>
                    <td className="px-4 py-3 text-right tabular-nums">{money(result.geral.income)}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-red-600 dark:text-red-400">{money(result.geral.expense)}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-red-600 dark:text-red-400">
                      {money(result.geral.result)}
                    </td>
                  </tr>
                ) : null}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 font-semibold dark:border-slate-700">
                  <td className="px-4 py-3 text-slate-900 dark:text-slate-100">Total</td>
                  <td className="px-4 py-3 text-right tabular-nums text-emerald-700 dark:text-emerald-400">{money(result.totals.income)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-red-600 dark:text-red-400">{money(result.totals.expense)}</td>
                  <td className={`px-4 py-3 text-right tabular-nums ${resultTone(result.totals.result)}`}>
                    {money(result.totals.result)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {result.kitnets.length === 0 ? (
            <p className="rounded-[var(--radius-lg)] border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
              Nenhuma kitnet cadastrada ainda.
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
