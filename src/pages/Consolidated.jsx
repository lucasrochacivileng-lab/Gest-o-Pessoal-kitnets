import React, { useMemo } from 'react';
import { useReportFilters } from '../hooks/useReportFilters.js';
import { useFinancialData } from '../hooks/useFinancialData.js';
import MovementDetails from '../components/financial/MovementDetails.jsx';
import { MonthChips } from '../components/ui/MonthChips.jsx';
import { ChartCard } from '../components/charts/ChartCard.jsx';
import { HighchartBox } from '../components/charts/HighchartBox.jsx';
import { escapeHtml, formatBRL, formatCompactBRL } from '../components/charts/highchartsSetup.js';
import { buildBaseChartOptions, useChartTheme } from '../components/charts/useChartTheme.js';
import { financialService } from '../services/financialService';
import { buildSegmentConsolidation } from '../services/segmentConsolidationService.js';
import { buildConsolidatedWaterfall } from '../services/chartDataBuilders.js';
import PageHeader from '../components/ui/PageHeader.jsx';

const money = (value) => financialService.formatCurrency(value);

const SEGMENT_TONES = {
  kitnets: 'bg-emerald-50 text-emerald-700',
  projetos: 'bg-blue-50 text-blue-700',
  pericias: 'bg-violet-50 text-violet-700',
  trabalho: 'bg-amber-50 text-amber-700',
  pessoal: 'bg-slate-100 text-slate-700',
};

function ResultValue({ value }) {
  const tone = value < 0 ? 'text-red-600' : 'text-slate-900 dark:text-slate-100';
  return <p className={`mt-2 text-2xl font-semibold tabular-nums ${tone}`}>{money(value)}</p>;
}

export default function Consolidated() {
  const { month: competence, setMonth: setCompetence, segment: selectedSegment, setSegment: setSelectedSegment } = useReportFilters();
  const theme = useChartTheme();
  const { data, error, reload } = useFinancialData();

  const consolidation = useMemo(
    () => (data ? buildSegmentConsolidation({ ...data, monthKey: competence }) : null),
    [data, competence],
  );

  const waterfallPoints = useMemo(
    () => (consolidation ? buildConsolidatedWaterfall(consolidation) : []),
    [consolidation],
  );

  const toggleSegment = (segKey) => {
    if (!segKey) return;
    setSelectedSegment(selectedSegment === segKey ? '' : segKey);
  };

  // 1. Ponte do Resultado Global (Waterfall)
  const waterfallOptions = useMemo(() => {
    const base = buildBaseChartOptions(theme, {
      height: 300,
      exportFilename: `consolidado-ponte-resultado-${competence}`,
    });

    return {
      ...base,
      legend: { enabled: false },
      xAxis: {
        type: 'category',
        lineColor: theme.axisLine,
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
          const p = this.point;
          const meta = p.custom || {};
          return `
            <div style="min-width:185px">
              <div style="font-weight:600;color:${theme.textMuted};margin-bottom:5px">${escapeHtml(p.name)}</div>
              <div style="display:flex;justify-content:space-between;gap:14px"><span>Entradas</span><strong style="color:${theme.income}">${formatBRL(meta.income)}</strong></div>
              <div style="display:flex;justify-content:space-between;gap:14px"><span>Saídas</span><strong style="color:${theme.expense}">${formatBRL(meta.expense)}</strong></div>
              <div style="border-top:1px solid ${theme.grid};margin-top:5px;padding-top:4px;display:flex;justify-content:space-between;gap:14px">
                <span>Contribuição</span><strong style="color:${this.y < 0 ? theme.expense : theme.profit}">${formatBRL(this.y)}</strong>
              </div>
              ${meta.segmentKey ? `<div style="font-size:11px;color:${theme.profit};margin-top:6px">Toque para ver lançamentos do segmento</div>` : ''}
            </div>
          `;
        },
      },
      plotOptions: {
        waterfall: {
          borderRadius: 5,
          borderWidth: 0,
          lineColor: theme.axisLine,
          lineWidth: 1,
          cursor: 'pointer',
          dataLabels: {
            enabled: true,
            style: { color: theme.text, fontSize: '11px', fontWeight: '600', textOutline: 'none' },
            formatter() {
              return formatCompactBRL(this.y);
            },
          },
          point: {
            events: {
              click() {
                if (this.custom?.segmentKey) toggleSegment(this.custom.segmentKey);
              },
            },
          },
        },
      },
      series: [
        {
          type: 'waterfall',
          name: 'Resultado',
          upColor: theme.income,
          color: theme.expense,
          data: waterfallPoints.map((pt) => ({
            name: pt.name,
            ...(pt.isSum
              ? { isSum: true, color: (consolidation?.global?.result ?? 0) < 0 ? theme.expense : theme.profit }
              : { y: pt.y }),
            custom: pt,
          })),
        },
      ],
    };
  }, [waterfallPoints, consolidation, theme, competence, selectedSegment]);

  // 2. Comparativo Entradas x Saídas por segmento
  const segmentBarsOptions = useMemo(() => {
    const base = buildBaseChartOptions(theme, {
      height: 300,
      exportFilename: `consolidado-entradas-saidas-${competence}`,
    });
    const segs = consolidation?.segments || [];

    return {
      ...base,
      xAxis: {
        categories: segs.map((s) => s.label),
        crosshair: { color: theme.hoverFill },
        lineColor: theme.axisLine,
        tickLength: 0,
        labels: { style: { color: theme.text, fontSize: '11px', fontWeight: '500' } },
      },
      yAxis: {
        title: { text: null },
        gridLineColor: theme.grid,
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
          const seg = segs[idx];
          if (!seg) return '';
          return `
            <div style="min-width:185px">
              <div style="font-weight:600;color:${theme.textMuted};margin-bottom:5px">${escapeHtml(seg.label)}</div>
              <div style="display:flex;justify-content:space-between;gap:14px"><span><span style="color:${theme.income}">●</span> Entradas</span><strong>${formatBRL(seg.income)}</strong></div>
              <div style="display:flex;justify-content:space-between;gap:14px"><span><span style="color:${theme.expense}">●</span> Saídas</span><strong>${formatBRL(seg.expense)}</strong></div>
              <div style="border-top:1px solid ${theme.grid};margin-top:5px;padding-top:4px;display:flex;justify-content:space-between;gap:14px">
                <span>Resultado</span><strong style="color:${seg.result < 0 ? theme.expense : theme.profit}">${formatBRL(seg.result)}</strong>
              </div>
              <div style="font-size:11px;color:${theme.profit};margin-top:6px">Toque para detalhar (${seg.items.length} lanç.)</div>
            </div>
          `;
        },
      },
      plotOptions: {
        column: {
          borderRadius: 5,
          borderWidth: 0,
          cursor: 'pointer',
          groupPadding: 0.16,
          pointPadding: 0.06,
          point: {
            events: {
              click() {
                const seg = segs[this.index];
                if (seg) toggleSegment(seg.key);
              },
            },
          },
        },
      },
      series: [
        { type: 'column', name: 'Entradas', color: theme.income, data: segs.map((s) => s.income) },
        { type: 'column', name: 'Saídas', color: theme.expense, data: segs.map((s) => s.expense) },
      ],
    };
  }, [consolidation, theme, competence, selectedSegment]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Consolidado por segmento"
        description={(
          <>
            Resultado de cada frente — kitnets, projetos, perícias, trabalho e pessoal — com entradas e saídas separadas,
            mais o total global. Lançamentos confirmados, sem duplicar transferências ou quitação de faturas.
          </>
        )}
      />

      <MonthChips value={competence} onChange={setCompetence} />
      {error && <p role="alert">{error} <button onClick={reload}>Tentar novamente</button></p>}

      {!consolidation ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-slate-500">Carregando consolidado...</div>
      ) : (
        <>
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs uppercase tracking-normal text-slate-500">Resultado global do mês</p>
            <ResultValue value={consolidation.global.result} />
            <p className="mt-1 text-sm text-slate-500">
              {money(consolidation.global.income)} em entradas − {money(consolidation.global.expense)} em saídas
            </p>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <ChartCard
              title="Ponte do resultado global (Waterfall)"
              subtitle="Como cada frente soma ou consome o resultado final do mês"
              hint="Toque numa coluna"
              empty={!waterfallPoints.length}
              emptyMessage="Sem lançamentos confirmados neste mês."
            >
              <HighchartBox options={waterfallOptions} minHeight={300} />
            </ChartCard>

            <ChartCard
              title="Entradas × Saídas por frente"
              subtitle="Volume bruto de movimentações em cada segmento"
              hint="Toque num segmento"
              empty={!consolidation.segments.some((s) => s.income > 0 || s.expense > 0)}
              emptyMessage="Sem entradas ou saídas neste mês."
            >
              <HighchartBox options={segmentBarsOptions} minHeight={300} />
            </ChartCard>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {consolidation.segments.map((segment) => {
              const active = selectedSegment === segment.key;
              return (
                <button
                  key={segment.key}
                  type="button"
                  onClick={() => setSelectedSegment(active ? '' : segment.key)}
                  className={`rounded-xl border p-5 text-left shadow-sm transition ${
                    active
                      ? 'border-blue-500 ring-1 ring-blue-200 dark:ring-blue-900'
                      : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
                  } bg-white dark:bg-slate-900`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{segment.label}</p>
                    <span className={`ds-badge ${SEGMENT_TONES[segment.key] || 'bg-slate-100 text-slate-700'}`}>
                      {segment.result < 0 ? 'negativo' : 'resultado'}
                    </span>
                  </div>
                  <ResultValue value={segment.result} />
                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-sm dark:border-slate-800">
                    <div>
                      <p className="text-xs uppercase tracking-wide text-slate-400">Entradas</p>
                      <p className="font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">{money(segment.income)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs uppercase tracking-wide text-slate-400">Saídas</p>
                      <p className="font-semibold text-red-600 tabular-nums dark:text-red-400">{money(segment.expense)}</p>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    {segment.items.length} lançamento(s) · {active ? 'clique para fechar' : 'clique para detalhar'}
                  </p>
                </button>
              );
            })}
          </div>

          {selectedSegment ? (() => {
            const segment = consolidation.segments.find((item) => item.key === selectedSegment);
            if (!segment) return null;

            return (
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Detalhe — {segment.label}</p>
                  <button type="button" onClick={() => setSelectedSegment('')} className="text-xs text-slate-500 hover:text-slate-700">
                    fechar
                  </button>
                </div>

                <MovementDetails items={segment.items} month={competence} segment={selectedSegment} />
              </div>
            );
          })() : null}

          <div className="rounded-[var(--radius-lg)] border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
            <p className="font-semibold text-slate-600 dark:text-slate-300">Como cada segmento é montado</p>
            <ul className="mt-2 space-y-1">
              <li><strong>Kitnets</strong>: aluguéis recebidos − despesas diretas pagas (e gastos pessoais marcados como kitnets/obra).</li>
              <li><strong>Projetos / Perícias</strong>: recebimentos confirmados menos gastos atribuídos ao segmento.</li>
              <li><strong>Trabalho</strong>: renda pessoal com contexto &ldquo;Trabalho/Servidor&rdquo; já confirmada (salário previsto ainda não conta).</li>
              <li><strong>Pessoal</strong>: demais rendas e despesas pessoais confirmadas.</li>
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
