import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, Zap } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import StatePanel from '../components/ui/StatePanel.jsx';
import { MonthChips } from '../components/ui/MonthChips.jsx';
import { useReportFilters } from '../hooks/useReportFilters.js';
import { repository } from '../repository/index.js';
import { financialService } from '../services/financialService';
import { energyRepository } from '../services/energyRepository.js';
import { buildMonthlyConsumption, buildRateio, parseValor, suggestBillFromExpenses } from '../services/energyService.js';

const money = (value) => financialService.formatCurrency(value);
const kwh = (value) => `${Number(value || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kWh`;
const MONTH_NAMES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const AO_VIVO_MS = 30000; // a cada 30 s: 3 chamadas à Tuya por leitura
const AO_VIVO_LIMITE_MS = 10 * 60000; // pausa depois de 10 min para poupar a cota da Tuya
const num = (value, digits) => Number(value).toLocaleString('pt-BR', { maximumFractionDigits: digits });
const medida = (value, unit, digits = 0) => (value === undefined || value === null ? null : `${num(value, digits)} ${unit}`);
const monthLabel = (key) => {
  const [y, m] = String(key).split('-').map(Number);
  return `${MONTH_NAMES[m - 1]} de ${y}`;
};

export default function EnergyPage() {
  const { month, setMonth } = useReportFilters();
  const [allowed, setAllowed] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [valor, setValor] = useState('');
  const [areaComum, setAreaComum] = useState('proprietario');
  const [saving, setSaving] = useState(false);
  const [live, setLive] = useState(null);
  const [reading, setReading] = useState(false);
  const [aoVivo, setAoVivo] = useState(true);
  const request = useRef(0);
  const aoVivoDesde = useRef(Date.now());

  const load = useCallback(async () => {
    const version = ++request.current;
    try {
      if (!energyRepository.enabled) { setAllowed(false); return; }
      const admin = await energyRepository.isAdmin();
      if (version !== request.current) return;
      setAllowed(admin);
      if (!admin) return;
      const [devices, readings, bill, kitnets, expenses] = await Promise.all([
        energyRepository.devices(),
        energyRepository.readings(month),
        energyRepository.bill(month),
        repository.list('Kitnet'),
        repository.list('Expense'),
      ]);
      if (version !== request.current) return;
      setData({ devices, readings, bill, kitnets, expenses });
      const suggestion = suggestBillFromExpenses(expenses, month);
      const inicial = bill ? Number(bill.valor_total) : suggestion ? suggestion.valor : null;
      setValor(inicial === null ? '' : inicial.toFixed(2).replace('.', ','));
      setAreaComum(bill?.area_comum || 'proprietario');
      setError('');
    } catch (e) {
      if (version === request.current) setError(e.message);
    }
  }, [month]);

  useEffect(() => { load(); return () => { request.current += 1; }; }, [load]);

  const consumo = useMemo(
    () => (data ? buildMonthlyConsumption({ ...data, monthKey: month }) : null),
    [data, month],
  );
  const valorNumber = parseValor(valor);
  const rateio = useMemo(
    () => (consumo ? buildRateio({ consumo, valorConta: Number.isFinite(valorNumber) ? valorNumber : 0, areaComum }) : null),
    [consumo, valorNumber, areaComum],
  );
  const suggestion = data ? suggestBillFromExpenses(data.expenses, month) : null;
  const valorPorKitnet = new Map((rateio?.kitnets || []).map((k) => [k.device_id, k]));
  // A parte de cada kitnet só depende do consumo, então aparece mesmo sem a conta salva.
  const kwhMedido = consumo ? consumo.totais.kitnets + consumo.totais.comum + (consumo.totais.outros || 0) : 0;
  const parte = (row) => {
    const share = valorPorKitnet.get(row.device_id);
    if (share) return share.percentual;
    return kwhMedido > 0 ? Math.round((row.kwh / kwhMedido) * 1000) / 10 : null;
  };

  const saveBill = async () => {
    if (!Number.isFinite(valorNumber) || valorNumber <= 0) { setError('Informe o valor da conta de luz.'); return; }
    setSaving(true);
    try {
      await energyRepository.saveBill({ competencia: month, valor_total: valorNumber, area_comum: areaComum });
      setMessage(`Conta de ${monthLabel(month)} salva.`);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const readNow = useCallback(async () => {
    setReading(true);
    try {
      setLive(await energyRepository.readNow());
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setReading(false);
    }
  }, []);

  const ligarAoVivo = () => {
    aoVivoDesde.current = Date.now();
    setAoVivo(true);
    readNow();
  };

  // Atualiza o quadro "Agora" sozinho enquanto a tela está aberta e visível.
  useEffect(() => {
    if (!allowed || !aoVivo) return undefined;
    if (!live) readNow();
    const timer = setInterval(() => {
      if (Date.now() - aoVivoDesde.current > AO_VIVO_LIMITE_MS) { setAoVivo(false); return; }
      if (document.visibilityState === 'visible') readNow();
    }, AO_VIVO_MS);
    return () => clearInterval(timer);
  }, [allowed, aoVivo, readNow]);

  if (allowed === null) return <StatePanel type="loading" title="Carregando energia..." />;
  if (!allowed) {
    return (
      <div className="space-y-6">
        <PageHeader title="Energia" description="Consumo de luz por kitnet. Acesso administrativo." />
        <p className="ds-card">Somente administradores podem consultar o consumo de energia.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Energia"
        description="Consumo de luz de cada kitnet medido pelos disjuntores, e o rateio da conta pelo consumo. Só você vê esta tela."
        actions={(
          <button type="button" onClick={ligarAoVivo} disabled={reading} className="ds-btn ds-btn-secondary inline-flex items-center gap-2">
            <RefreshCw className={`h-4 w-4 ${reading ? 'animate-spin' : ''}`} /> Ler agora
          </button>
        )}
      />
      {error ? <p role="alert" className="ds-alert ds-alert-warning">{error} <button type="button" onClick={load} className="underline">Atualizar</button></p> : null}
      {message ? <p role="status" className="ds-alert ds-alert-info">{message}</p> : null}

      <MonthChips value={month} onChange={setMonth} />

      {!consumo ? <StatePanel type="loading" title="Carregando consumo..." /> : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="ds-card">
              <p className="text-xs uppercase text-slate-500">Kitnets no mês</p>
              <p className="mt-2 text-2xl font-semibold tabular-nums">{kwh(consumo.totais.kitnets)}</p>
            </div>
            <div className="ds-card">
              <p className="text-xs uppercase text-slate-500">Área comum</p>
              <p className="mt-2 text-2xl font-semibold tabular-nums">{kwh(consumo.totais.comum)}</p>
            </div>
            <div className="ds-card">
              <p className="text-xs uppercase text-slate-500">Custo médio do kWh</p>
              <p className="mt-2 text-2xl font-semibold tabular-nums">{rateio?.tarifaMedia ? money(rateio.tarifaMedia) : '—'}</p>
            </div>
          </div>

          {!consumo.completo && consumo.kitnets.length > 0 ? (
            <p className="ds-alert ds-alert-info">
              Faltam leituras de alguns dias de {monthLabel(month)}. O consumo mostrado é só dos dias medidos.
            </p>
          ) : null}

          <div className="ds-card space-y-3">
            <h2 className="text-base font-semibold">Rateio da conta de luz</h2>
            <div className="flex flex-wrap items-end gap-3">
              <label className="text-sm">
                <span className="mb-1 block text-slate-600">Valor da conta (R$)</span>
                <input className="ds-input w-40" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} />
              </label>
              <label className="text-sm">
                <span className="mb-1 block text-slate-600">Área comum</span>
                <select className="ds-input" value={areaComum} onChange={(e) => setAreaComum(e.target.value)}>
                  <option value="proprietario">Fica comigo (à parte)</option>
                  <option value="dividir">Dividir entre as kitnets</option>
                </select>
              </label>
              <button type="button" onClick={saveBill} disabled={saving} className="ds-btn ds-btn-primary">Salvar conta</button>
            </div>
            {suggestion && !data.bill ? (
              <p className="text-xs text-slate-500">
                Sugestão: despesa de Energia das kitnets lançada em {monthLabel(suggestion.mes)}, que normalmente cobra o consumo deste mês. Confira antes de salvar.
              </p>
            ) : null}
          </div>

          {consumo.kitnets.length === 0 ? (
            <StatePanel title="Nenhuma leitura ainda" description="As leituras aparecem aqui depois que a gravação diária começar." />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:bg-slate-800/70">
                  <tr>
                    <th className="px-4 py-3">Unidade</th>
                    <th className="px-4 py-3 text-right">Consumo</th>
                    <th className="px-4 py-3 text-right">Parte</th>
                    <th className="px-4 py-3 text-right">Rateio</th>
                  </tr>
                </thead>
                <tbody>
                  {consumo.kitnets.map((row) => {
                    const share = valorPorKitnet.get(row.device_id);
                    return (
                      <tr key={row.device_id} className="border-t border-slate-100 dark:border-slate-800">
                        <td className="px-4 py-3">{row.nome}{row.dias_com_leitura < row.dias_no_mes ? <span className="ml-2 text-xs text-slate-400">{row.dias_com_leitura} de {row.dias_no_mes} dias</span> : null}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{kwh(row.kwh)}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{parte(row) !== null ? `${parte(row).toLocaleString('pt-BR')}%` : '—'}</td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">{share ? money(share.valor) : '—'}</td>
                      </tr>
                    );
                  })}
                  <tr className="border-t border-slate-100 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/40">
                    <td className="px-4 py-3 text-slate-600">Área comum {areaComum === 'dividir' ? '(dividida nas kitnets)' : '(fica com você)'}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{kwh(consumo.totais.comum)}</td>
                    <td className="px-4 py-3" />
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">{rateio ? money(rateio.comum.valor) : '—'}</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr className="border-t border-slate-200 font-semibold dark:border-slate-700">
                    <td className="px-4 py-3">Total</td>
                    <td className="px-4 py-3 text-right tabular-nums">{kwh(consumo.totais.geral)}</td>
                    <td className="px-4 py-3" />
                    <td className="px-4 py-3 text-right tabular-nums">{rateio ? money(rateio.total) : '—'}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
          <p className="text-xs text-slate-500">
            A conta é dividida na proporção do consumo medido de cada disjuntor. As arandelas não medem consumo, então entram na diferença da conta.
          </p>
        </>
      )}

      {live ? (
        <div className="ds-card space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-semibold"><Zap className="h-4 w-4" /> Agora</h2>
            <p className="text-xs text-slate-500">
              {aoVivo
                ? `Atualiza sozinho a cada 30 segundos. Última leitura às ${new Date(live.lido_em).toLocaleTimeString('pt-BR')}.`
                : 'Atualização automática pausada. Toque em Ler agora para retomar.'}
            </p>
          </div>
          <ul className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
            {live.dispositivos.map((d) => {
              const partes = [medida(d.potencia_w, 'W'), medida(d.tensao_v, 'V', 1), medida(d.corrente_a, 'A', 2)].filter(Boolean);
              return (
                <li key={d.id} className="flex justify-between gap-3 py-1.5">
                  <span>{d.nome}{d.online === false ? ' (offline)' : ''}</span>
                  <span className="tabular-nums text-right text-slate-600">{partes.length ? partes.join(' · ') : '—'}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
