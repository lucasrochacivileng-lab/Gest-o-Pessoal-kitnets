import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, Zap } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import StatePanel from '../components/ui/StatePanel.jsx';
import { MonthChips } from '../components/ui/MonthChips.jsx';
import { useReportFilters } from '../hooks/useReportFilters.js';
import { repository } from '../repository/index.js';
import { financialService } from '../services/financialService';
import { energyRepository } from '../services/energyRepository.js';
import { buildMonthlyConsumption, buildPeakHours, buildRateio, MIN_ENVIOS_DIA, missingYesterday, parseValor, suggestBillFromExpenses } from '../services/energyService.js';

const money = (value) => financialService.formatCurrency(value);
const kwh = (value) => `${Number(value || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kWh`;
const MONTH_NAMES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const AO_VIVO_MS = 30000; // a cada 30 s: 3 chamadas à Tuya por leitura
const AO_VIVO_LIMITE_MS = 10 * 60000; // pausa depois de 10 min para poupar a cota da Tuya
const num = (value, digits) => Number(value).toLocaleString('pt-BR', { maximumFractionDigits: digits });
const medida = (value, unit, digits = 0) => (value === undefined || value === null ? null : `${num(value, digits)} ${unit}`);
const faixa = (hora) => `${hora}h às ${(hora + 1) % 24}h`;

// Barras das 24 horas do dia; a hora de pico fica destacada.
function PeakBars({ horas, pico, alto = 'h-16', legenda = false }) {
  const max = Math.max(...horas, 0);
  return (
    <div>
      <div className={`flex items-end gap-px ${alto}`} aria-hidden="true">
        {horas.map((v, h) => (
          <div
            key={h}
            title={`${faixa(h)}: ${kwh(v)}`}
            className={`flex-1 rounded-t-sm ${pico && h === pico.hora ? 'bg-amber-500' : 'bg-slate-300'}`}
            style={{ height: `${max > 0 ? Math.max((v / max) * 100, v > 0 ? 4 : 0) : 0}%` }}
          />
        ))}
      </div>
      {legenda ? (
        <div className="mt-1 flex justify-between text-[10px] text-slate-400">
          <span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>23h</span>
        </div>
      ) : null}
    </div>
  );
}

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
      const [devices, readings, halfhours, bill, kitnets, expenses, recent] = await Promise.all([
        energyRepository.devices(),
        energyRepository.readings(month),
        // Sem a tabela de meias horas, o resto da tela continua funcionando.
        energyRepository.halfhours(month).catch(() => null),
        energyRepository.bill(month),
        repository.list('Kitnet'),
        repository.list('Expense'),
        energyRepository.recentReadings(),
      ]);
      if (version !== request.current) return;
      setData({ mes: month, devices, readings, halfhours, bill, kitnets, expenses, recent });
      const suggestion = suggestBillFromExpenses(expenses, month);
      const inicial = bill ? Number(bill.valor_total) : suggestion ? suggestion.valor : null;
      setValor(inicial === null ? '' : inicial.toFixed(2).replace('.', ','));
      setAreaComum(bill?.area_comum || 'proprietario');
      setError('');
    } catch (e) {
      if (version === request.current) setError(e.message);
    }
  }, [month]);

  // Troca de mês: limpa a tela antes de carregar, para o valor de um mês não ser salvo em outro.
  useEffect(() => { setData(null); setValor(''); setMessage(''); }, [month]);
  useEffect(() => { load(); return () => { request.current += 1; }; }, [load]);

  const consumo = useMemo(
    () => (data ? buildMonthlyConsumption({ ...data, monthKey: month }) : null),
    [data, month],
  );
  const picos = useMemo(
    () => (data?.halfhours ? buildPeakHours({ devices: data.devices, halfhours: data.halfhours, kitnets: data.kitnets, minMeiasPorDia: MIN_ENVIOS_DIA }) : null),
    [data],
  );
  const valorNumber = parseValor(valor);
  const rateio = useMemo(
    () => (consumo ? buildRateio({ consumo, valorConta: Number.isFinite(valorNumber) ? valorNumber : 0, areaComum }) : null),
    [consumo, valorNumber, areaComum],
  );
  const suggestion = data ? suggestBillFromExpenses(data.expenses, month) : null;
  const semLeitura = useMemo(() => (data ? missingYesterday(data) : null), [data]);
  const valorPorKitnet = new Map((rateio?.kitnets || []).map((k) => [k.device_id, k]));
  // A parte de cada kitnet só depende do consumo, então aparece mesmo sem a conta salva.
  const kwhMedido = consumo ? consumo.totais.kitnets + consumo.totais.comum + (consumo.totais.outros || 0) : 0;
  const parte = (row) => {
    const share = valorPorKitnet.get(row.device_id);
    if (share) return share.percentual;
    return kwhMedido > 0 ? Math.round((row.kwh / kwhMedido) * 1000) / 10 : null;
  };

  const saveBill = async () => {
    if (data?.mes !== month) return;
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

      {semLeitura?.nomes.length ? (
        <p role="alert" className="ds-alert ds-alert-warning">
          A gravação de {semLeitura.dia.split('-').reverse().join('/')} falhou ou veio incompleta para: {semLeitura.nomes.join(', ')}. A próxima, às 23:50, tenta de novo os últimos dias.
        </p>
      ) : null}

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
              {rateio?.total > 0 && !rateio.tarifaMedia ? <p className="mt-1 text-xs text-slate-500">Aparece com o mês quase todo medido.</p> : null}
            </div>
          </div>

          {!consumo.completo && consumo.kitnets.length > 0 ? (
            <p className="ds-alert ds-alert-info">
              Faltam leituras de alguns dias de {monthLabel(month)}. O consumo mostrado é só dos dias medidos, e o rateio é uma estimativa: divide a conta do mês inteiro pela proporção desses dias.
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
            A conta é dividida na proporção do consumo medido de cada disjuntor. As arandelas e o que não passa pelos disjuntores não são medidos: esse gasto está dentro da conta e acaba repartido entre todos na mesma proporção.
          </p>

          <div className="ds-card space-y-4">
            <h2 className="text-base font-semibold">Horários de pico</h2>
            {!picos?.todas.pico ? (
              <p className="text-sm text-slate-500">
                Os horários de pico aparecem depois que a gravação das 23:50 guardar o consumo de cada meia hora.
              </p>
            ) : (
              <>
                <div className="space-y-2">
                  <p className="text-sm">
                    Todas as kitnets juntas gastam mais <strong>das {faixa(picos.todas.pico.hora)}</strong>, em média {kwh(picos.todas.pico.kwh)} nessa hora.
                  </p>
                  <PeakBars horas={picos.todas.horas} pico={picos.todas.pico} alto="h-24" legenda />
                  <p className="text-xs text-slate-500">Média por hora nos {picos.todas.dias} dias com medição de {monthLabel(month)}.</p>
                </div>
                <ul className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
                  {picos.kitnets.map((k) => (
                    <li key={k.device_id} className="grid grid-cols-[minmax(0,1fr)_7rem] items-center gap-3 py-2 sm:grid-cols-[10rem_minmax(0,1fr)_8rem]">
                      <span>{k.nome}</span>
                      <div className="order-last col-span-2 sm:order-none sm:col-span-1"><PeakBars horas={k.horas} pico={k.pico} alto="h-8" /></div>
                      <span className="text-right tabular-nums text-slate-600">{k.pico ? `das ${faixa(k.pico.hora)}` : 'sem consumo'}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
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
