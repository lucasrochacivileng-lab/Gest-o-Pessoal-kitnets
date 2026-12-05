import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { repository } from '../repository/index.js';
import { supabase, isSupabaseEnabled } from '../services/supabaseClient.js';
import { useEntitySync } from '../hooks/useEntitySync.js';
import { useReportFilters } from '../hooks/useReportFilters.js';
import { MonthChips } from '../components/ui/MonthChips.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import { ChartCard } from '../components/charts/ChartCard.jsx';
import { HighchartBox } from '../components/charts/HighchartBox.jsx';
import { CHART_PALETTE, escapeHtml, formatBRL, formatCompactBRL, formatPercent } from '../components/charts/highchartsSetup.js';
import { buildBaseChartOptions, useChartTheme } from '../components/charts/useChartTheme.js';
import { wealthService, WEALTH_KINDS, buildWealthHistory } from '../services/wealthService.js';
import { buildWealthAllocation } from '../services/chartDataBuilders.js';
import { todayLocalISO, formatDateBR } from '../services/dateUtils.js';
import { financialService } from '../services/financialService';

const money = (v) => (v == null ? 'Não apurado' : financialService.formatCurrency(v));
const initialAsset = () => ({ name: '', kind: 'imovel', start_date: todayLocalISO(), notes: '' });
const initialPosition = () => ({ asset_id: '', date: todayLocalISO(), value: '', ownership_percent: 100, source: '', reason: '' });

export default function Wealth() {
  const { month, setMonth } = useReportFilters();
  const theme = useChartTheme();
  const [data, setData] = useState(null);
  const [allowed, setAllowed] = useState(!isSupabaseEnabled);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [asset, setAsset] = useState(initialAsset);
  const [position, setPosition] = useState(initialPosition);
  const request = useRef(0);

  const reload = useCallback(async () => {
    const version = ++request.current;
    try {
      if (isSupabaseEnabled) {
        const access = await supabase.rpc('wealth_access');
        if (access.error) throw new Error('Patrimônio indisponível. Confira a conexão e a aplicação da migração de patrimônio no Supabase.');
        if (!access.data) { setAllowed(false); setData({ assets: [], valuations: [] }); return; }
      }
      const [assets, valuations] = await Promise.all([repository.list('WealthAsset'), repository.list('WealthValuation')]);
      if (version !== request.current) return;
      setAllowed(true);
      setData({ assets, valuations });
      setError('');
    } catch (e) {
      if (version === request.current) setError(e.message);
    }
  }, []);

  useEffect(() => { reload(); return () => { request.current += 1; }; }, [reload]);
  useEntitySync(['WealthAsset', 'WealthValuation'], reload);

  const history = useMemo(() => (data ? buildWealthHistory(data.assets, data.valuations, month) : []), [data, month]);
  const snapshot = history.at(-1);
  const allocation = useMemo(() => buildWealthAllocation(snapshot), [snapshot]);

  const evolutionOptions = useMemo(() => {
    const base = buildBaseChartOptions(theme, {
      height: 310,
      zoomType: 'x',
      exportFilename: `patrimonio-evolucao-${month}`,
    });

    const selectedIdx = history.findIndex((r) => r.month === month);

    return {
      ...base,
      xAxis: {
        categories: history.map((r) => r.label),
        crosshair: { color: theme.axisLine, dashStyle: 'Dash', width: 1 },
        lineColor: theme.axisLine,
        tickLength: 0,
        plotBands: selectedIdx >= 0 ? [{ from: selectedIdx - 0.45, to: selectedIdx + 0.45, color: theme.bandHighlight }] : [],
        labels: { style: { color: theme.textMuted, fontSize: '11px' } },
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
          const row = history[idx];
          if (!row) return '';
          const hasCarried = row.rows?.some((a) => a.carried);
          return `
            <div style="min-width:190px">
              <div style="font-weight:600;color:${theme.textMuted};margin-bottom:6px">${escapeHtml(row.label)} (até ${formatDateBR(row.date)})</div>
              <div style="display:flex;justify-content:space-between;gap:14px;margin:2px 0">
                <span><span style="color:${theme.profit}">●</span> Patrimônio líquido</span>
                <strong>${formatBRL(row.net)}</strong>
              </div>
              <div style="display:flex;justify-content:space-between;gap:14px;margin:2px 0">
                <span><span style="color:${theme.income}">●</span> Ativos avaliados</span>
                <strong>${formatBRL(row.totalAssets)}</strong>
              </div>
              <div style="display:flex;justify-content:space-between;gap:14px;margin:2px 0">
                <span><span style="color:${theme.expense}">●</span> Dívidas</span>
                <strong>${formatBRL(row.debts)}</strong>
              </div>
              ${hasCarried ? `<div style="font-size:11px;color:${theme.warning};margin-top:5px">Contém valores transportados de meses anteriores</div>` : ''}
              <div style="font-size:11px;color:${theme.profit};margin-top:5px">Toque para focar nesta data</div>
            </div>
          `;
        },
      },
      plotOptions: {
        series: {
          connectNulls: false,
          cursor: 'pointer',
          animation: { duration: 440 },
          point: {
            events: {
              click() {
                const target = history[this.index]?.month;
                if (target) setMonth(target);
              },
            },
          },
        },
      },
      series: [
        {
          type: 'areaspline',
          name: 'Patrimônio líquido',
          color: theme.profit,
          lineWidth: 3,
          fillColor: {
            linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 },
            stops: [[0, 'rgba(37, 99, 235, 0.22)'], [1, 'rgba(37, 99, 235, 0.01)']],
          },
          marker: { radius: 4, lineWidth: 2, lineColor: theme.isDark ? '#0f172a' : '#ffffff' },
          data: history.map((r) => (r.net == null ? null : r.net)),
        },
        {
          type: 'spline',
          name: 'Ativos avaliados',
          color: theme.income,
          lineWidth: 2,
          dashStyle: 'ShortDash',
          marker: { enabled: false },
          data: history.map((r) => (r.rows?.length ? r.totalAssets : null)),
        },
        {
          type: 'spline',
          name: 'Dívidas',
          color: theme.expense,
          lineWidth: 2,
          dashStyle: 'Dot',
          marker: { enabled: false },
          data: history.map((r) => (r.rows?.length ? r.debts : null)),
        },
      ],
    };
  }, [history, month, theme, setMonth]);

  const allocationOptions = useMemo(() => {
    const base = buildBaseChartOptions(theme, {
      height: 310,
      exportFilename: `patrimonio-alocacao-${month}`,
    });

    return {
      ...base,
      tooltip: {
        ...base.tooltip,
        formatter() {
          const item = this.point.custom;
          if (!item) return '';
          return `
            <div>
              <div style="font-weight:700;font-size:13px">${formatBRL(item.value)}</div>
              <div style="color:${theme.textMuted};margin-top:2px">${escapeHtml(item.name)} · <strong>${formatPercent(item.share)}</strong></div>
              <div style="font-size:11px;color:${theme.textMuted}">${item.count} item(ns) avaliado(s)</div>
            </div>
          `;
        },
      },
      plotOptions: {
        pie: {
          innerSize: '58%',
          borderWidth: 2,
          borderColor: theme.isDark ? '#0f172a' : '#ffffff',
          dataLabels: {
            enabled: true,
            distance: 14,
            style: { color: theme.text, fontSize: '11px', fontWeight: '600', textOutline: 'none' },
            formatter() {
              return `${escapeHtml(this.point.name)} (${formatPercent(this.percentage, 0)})`;
            },
          },
          showInLegend: true,
        },
      },
      series: [
        {
          type: 'pie',
          name: 'Alocação',
          data: allocation.items.map((item) => ({
            name: item.name,
            y: item.value,
            color: CHART_PALETTE.wealthKinds[item.kind] || CHART_PALETTE.slate,
            custom: item,
          })),
        },
      ],
    };
  }, [allocation, theme, month]);

  const submit = async (event, type) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    setMessage('');
    try {
      if (type === 'asset') {
        const saved = await wealthService.createAsset(asset);
        setAsset(initialAsset());
        setPosition({ ...initialPosition(), asset_id: saved.id });
        setMessage('Cadastro salvo. Registre a primeira posição para apurar seu valor.');
      } else {
        await wealthService.recordValuation(position, data.assets.find((a) => a.id === position.asset_id));
        setPosition(initialPosition());
        setMessage('Posição registrada. O histórico anterior foi preservado.');
      }
      await reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Patrimônio" description="Bens, investimentos e dívidas com posições datadas. Acesso administrativo." />
      {error && <p role="alert" className="ds-alert ds-alert-warning">{error} <button onClick={reload} className="underline">Atualizar</button></p>}
      {message && <p role="status" className="ds-alert ds-alert-info">{message}</p>}
      {!data ? (
        <p>Carregando patrimônio...</p>
      ) : !allowed ? (
        <p className="ds-card">Somente administradores podem consultar ou registrar patrimônio.</p>
      ) : (
        <>
          <MonthChips value={month} onChange={setMonth} />
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Posição até {formatDateBR(snapshot.date)}. Inclui apenas bens e dívidas cadastrados e sua participação informada. Contas, imóveis e investimentos não são importados automaticamente: cadastre cada saldo uma única vez.
          </p>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              ['Ativos avaliados', snapshot.totalAssets],
              ['Dívidas informadas', snapshot.debts],
              ['Patrimônio líquido estimado', snapshot.net],
            ].map(([label, value]) => (
              <div key={label} className="ds-card">
                <p className="text-sm text-slate-500">{label}</p>
                <p className="mt-2 text-2xl font-bold">{money(value)}</p>
              </div>
            ))}
          </div>

          {!!snapshot.missing.length && (
            <p className="ds-alert ds-alert-warning">
              Falta posição para {snapshot.missing.map((r) => r.name).join(', ')}. O patrimônio líquido não será apurado até completar os valores.
            </p>
          )}
          {!data.assets.length && (
            <p className="ds-card">Comece cadastrando seus bens, contas, investimentos e dívidas. Sem posições, não existe histórico suficiente para calcular patrimônio.</p>
          )}

          <div className="grid gap-6 xl:grid-cols-3">
            <ChartCard
              title="Evolução do patrimônio registrado"
              subtitle="Sem avaliação, a linha fica interrompida; toque na legenda para alternar Ativos e Dívidas."
              hint="Toque num mês"
              className="xl:col-span-2"
              empty={!history.some((r) => r.rows?.length)}
              emptyMessage="Cadastre bens e posições para ver a evolução patrimonial."
            >
              <HighchartBox options={evolutionOptions} minHeight={310} />
            </ChartCard>

            <ChartCard
              title="Alocação de ativos"
              subtitle={`Distribuição em ${formatDateBR(snapshot.date)}`}
              badge={allocation.totalAssets > 0 ? `Endividamento: ${formatPercent(allocation.debtRatio)}` : null}
              empty={!allocation.items.length}
              emptyMessage="Nenhum ativo avaliado nesta data."
            >
              <HighchartBox options={allocationOptions} minHeight={310} />
            </ChartCard>
          </div>

          <section className="ds-card overflow-x-auto">
            <h2 className="font-semibold">Composição na data selecionada</h2>
            <table className="mt-3 w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="p-2">Bem ou dívida</th>
                  <th className="p-2">Tipo</th>
                  <th className="p-2">Avaliação</th>
                  <th className="p-2">Participação</th>
                  <th className="p-2 text-right">Seu valor</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.rows.map((r) => (
                  <tr className="border-t" key={r.id}>
                    <td className="p-2">
                      <button
                        className="text-blue-700 underline dark:text-blue-400"
                        onClick={() => {
                          setPosition({ ...initialPosition(), asset_id: r.id });
                          document.getElementById('wealth-position')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                      >
                        {r.name}
                      </button>
                    </td>
                    <td className="p-2">{WEALTH_KINDS[r.kind]}</td>
                    <td className="p-2">{r.valuation ? formatDateBR(r.valuation.date) : 'Sem posição'}{r.carried ? ' · valor anterior' : ''}</td>
                    <td className="p-2">{r.valuation ? `${r.valuation.ownership_percent}%` : '—'}</td>
                    <td className="p-2 text-right">{money(r.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <form className="ds-card space-y-3" onSubmit={(e) => submit(e, 'asset')}>
              <h2 className="font-semibold">Cadastrar bem ou dívida</h2>
              <label className="block text-sm">Nome<input required className="ds-input mt-1" value={asset.name} onChange={(e) => setAsset({ ...asset, name: e.target.value })} placeholder="Ex.: Kitnet 01, CDB, financiamento" /></label>
              <label className="block text-sm">Tipo<select className="ds-input mt-1" value={asset.kind} onChange={(e) => setAsset({ ...asset, kind: e.target.value })}>{Object.entries(WEALTH_KINDS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
              <label className="block text-sm">Aquisição ou início da dívida<input required type="date" max={todayLocalISO()} className="ds-input mt-1" value={asset.start_date} onChange={(e) => setAsset({ ...asset, start_date: e.target.value })} /></label>
              <label className="block text-sm">Observações<input className="ds-input mt-1" value={asset.notes} onChange={(e) => setAsset({ ...asset, notes: e.target.value })} /></label>
              <button disabled={saving} className="ds-btn ds-btn-primary">{saving ? 'Salvando...' : 'Cadastrar'}</button>
            </form>
            <form id="wealth-position" className="ds-card space-y-3 scroll-mt-6" onSubmit={(e) => submit(e, 'position')}>
              <h2 className="font-semibold">Registrar posição / avaliação</h2>
              <label className="block text-sm">Bem ou dívida<select required className="ds-input mt-1" value={position.asset_id} onChange={(e) => setPosition({ ...position, asset_id: e.target.value })}><option value="">Selecione</option>{data.assets.map((a) => <option value={a.id} key={a.id}>{a.name} · {WEALTH_KINDS[a.kind]}</option>)}</select></label>
              <label className="block text-sm">Data da posição<input required type="date" max={todayLocalISO()} className="ds-input mt-1" value={position.date} onChange={(e) => setPosition({ ...position, date: e.target.value })} /></label>
              <label className="block text-sm">Valor total do bem ou saldo devedor (R$)<input required type="number" min="0" step="0.01" className="ds-input mt-1" value={position.value} onChange={(e) => setPosition({ ...position, value: e.target.value })} /></label>
              <label className="block text-sm">Sua participação ou responsabilidade (%)<input required type="number" min="0.01" max="100" step="0.01" className="ds-input mt-1" value={position.ownership_percent} onChange={(e) => setPosition({ ...position, ownership_percent: e.target.value })} /></label>
              <label className="block text-sm">Fonte da informação<input required className="ds-input mt-1" placeholder="Extrato, avaliação, estimativa própria" value={position.source} onChange={(e) => setPosition({ ...position, source: e.target.value })} /></label>
              <label className="block text-sm">Motivo / observação<input required className="ds-input mt-1" placeholder="Posição mensal, reavaliação, amortização, correção" value={position.reason} onChange={(e) => setPosition({ ...position, reason: e.target.value })} /></label>
              <p className="text-xs text-slate-500">Para corrigir, registre outra posição na mesma data; a mais recente prevalece e a anterior fica no histórico. Ao vender um bem ou quitar uma dívida, registre valor zero. Isto não lança receita nem despesa.</p>
              <button disabled={saving || !data.assets.length} className="ds-btn ds-btn-primary">{saving ? 'Salvando...' : 'Registrar posição'}</button>
            </form>
          </div>

          <details className="ds-card">
            <summary className="cursor-pointer font-semibold">Histórico de posições registradas</summary>
            <div className="overflow-x-auto">
              <table className="mt-4 w-full text-left text-sm">
                <thead><tr><th>Data</th><th>Bem/dívida</th><th>Valor total</th><th>Participação</th><th>Fonte e motivo</th></tr></thead>
                <tbody>
                  {[...data.valuations].sort((a, b) => b.date.localeCompare(a.date) || String(b.recorded_at || '').localeCompare(String(a.recorded_at || ''))).map((v) => (
                    <tr key={v.id} className="border-t">
                      <td className="py-3">{formatDateBR(v.date)}</td>
                      <td>{data.assets.find((a) => a.id === v.asset_id)?.name || 'Cadastro não encontrado'}</td>
                      <td>{money(v.value)}</td>
                      <td>{v.ownership_percent}%</td>
                      <td>{v.source} · {v.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>

          <details className="ds-card">
            <summary className="cursor-pointer font-semibold">Valores do gráfico</summary>
            <div className="mt-3 space-y-2">
              {history.map((r) => (
                <p key={r.month}>
                  {r.label}: {money(r.net)}{r.rows.some((a) => a.carried) ? ' · contém posições de meses anteriores' : ''}
                </p>
              ))}
            </div>
          </details>
        </>
      )}
    </div>
  );
}
