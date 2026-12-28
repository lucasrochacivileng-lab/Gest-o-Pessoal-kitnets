import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BarChart3, Receipt, RefreshCw, Sun, Zap } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import StatePanel from '../components/ui/StatePanel.jsx';
import { DailyChart } from '../components/energy/DailyChart.jsx';
import { MonthlyChart } from '../components/energy/MonthlyChart.jsx';
import { PumpCard } from '../components/energy/PumpCard.jsx';
import { LiveNow } from '../components/energy/LiveNow.jsx';
import { SolarAgoraCard, SolarHistorico, SolarHojeChart } from '../components/energy/SolarRede.jsx';
import { HaAlertas, HaAlertasBanner } from '../components/energy/HaAlertas.jsx';
import { MonthChips } from '../components/ui/MonthChips.jsx';
import { useReportFilters } from '../hooks/useReportFilters.js';
import { repository } from '../repository/index.js';
import { financialService } from '../services/financialService';
import { energyRepository } from '../services/energyRepository.js';
import {
  buildBomba, buildDailySeries, buildMonthlyConsumption, buildPeakHours, buildRateio, buildSituacao, buildYearHistory,
  MIN_ENVIOS_DIA, missingYesterday, parseValor, PICO_FORTE_KWH, suggestBillFromExpenses,
} from '../services/energyService.js';
import {
  buildAgora, buildAlertas, buildCurvaHoje, buildMes, buildSolarDiario, buildSolarMensal, buildSolarVsConsumo,
} from '../services/homeAssistantService.js';

const money = (value) => financialService.formatCurrency(value);
const kwh = (value) => `${Number(value || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kWh`;
const MONTH_NAMES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const AO_VIVO_MS = 30000; // a cada 30 s: 3 chamadas à Tuya por leitura
const AO_VIVO_LIMITE_MS = 10 * 60000; // pausa depois de 10 min para poupar a cota da Tuya
const HA_MS = 60000; // o Home Assistant grava a cada 5 min; conferir a cada minuto basta
const faixa = (hora) => `${hora}h às ${(hora + 1) % 24}h`;

const ENERGY_TABS = [
  { id: 'agora', label: 'Agora', icon: Zap },
  { id: 'rateio', label: 'Rateio', icon: Receipt },
  { id: 'solar', label: 'Solar', icon: Sun },
  { id: 'historico', label: 'Histórico', icon: BarChart3 },
];
const TAB_IDS = new Set(ENERGY_TABS.map((t) => t.id));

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

export function useEnergyNavigation() {
  const { month, segment, setMonth } = useReportFilters();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab');
  const activeTab = TAB_IDS.has(tab) ? tab : 'agora';

  const navigate = (nextTab, mesAlvo) => {
    if (!TAB_IDS.has(nextTab)) return;
    // Mês e aba precisam mudar na mesma navegação: duas chamadas a
    // setSearchParams no mesmo evento podem sobrescrever uma à outra.
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (mesAlvo !== undefined) {
        next.set('month', mesAlvo);
        next.set('segment', segment);
      }
      if (nextTab === 'agora') next.delete('tab');
      else next.set('tab', nextTab);
      return next;
    }, { replace: mesAlvo === undefined });
  };

  return {
    month, setMonth, activeTab,
    setActiveTab: (nextTab) => navigate(nextTab),
    abrirRateioDoMes: (mesAlvo) => navigate('rateio', mesAlvo),
  };
}

export default function EnergyPage() {
  const { month, setMonth, activeTab, setActiveTab, abrirRateioDoMes } = useEnergyNavigation();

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
  const [agora, setAgora] = useState(null);
  const [unidade, setUnidade] = useState('');
  const [unidadeMes, setUnidadeMes] = useState('');
  const [ha, setHa] = useState(null);
  const [haDias, setHaDias] = useState([]);
  const [marcando, setMarcando] = useState(false);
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
      const ano = month.slice(0, 4);
      const [devices, readings, halfhours, bill, kitnets, expenses, recent, fortes, monthly, readingsAno] = await Promise.all([
        energyRepository.devices(),
        energyRepository.readings(month),
        // Sem a tabela de meias horas, o resto da tela continua funcionando.
        energyRepository.halfhours(month).catch(() => null),
        energyRepository.bill(month),
        repository.list('Kitnet'),
        repository.list('Expense'),
        energyRepository.recentReadings(),
        energyRepository.recentPeaks(PICO_FORTE_KWH).catch(() => []),
        // Totais dos meses antes da gravação diária (prints do Smart Life). Sem a tabela, fica vazio.
        energyRepository.monthly(ano).catch(() => []),
        energyRepository.readingsYear(ano).catch(() => []),
      ]);
      if (version !== request.current) return;
      setData({ mes: month, devices, readings, halfhours, bill, kitnets, expenses, recent, monthly, readingsAno });
      // Fica fora do mês escolhido: o quadro Agora não some ao trocar de mês.
      const comum = devices.find((d) => d.tipo === 'area_comum' && d.ativo !== false && d.mede_consumo !== false);
      const meiasBomba = comum ? await energyRepository.deviceHalfhours(comum.device_id).catch(() => null) : null;
      if (version !== request.current) return;
      const nomes = new Map(kitnets.map((k) => [k.id, String(k.name || '').trim()]));
      setAgora({
        unidades: devices.filter((d) => d.ativo !== false && d.mede_consumo !== false)
          .map((d) => ({ device_id: d.device_id, tipo: d.tipo, nome: nomes.get(d.kitnet_id) || d.nome }))
          .sort((a, b) => (a.tipo === 'kitnet' ? 0 : 1) - (b.tipo === 'kitnet' ? 0 : 1)
            || a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true })),
        situacao: buildSituacao({ devices, recent, fortes }),
        bomba: meiasBomba ? buildBomba({ halfhours: meiasBomba }) : null,
      });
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
  const historico = useMemo(
    () => (data ? buildYearHistory({ devices: data.devices, readings: data.readingsAno, monthly: data.monthly, kitnets: data.kitnets, year: month.slice(0, 4) }) : null),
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
  const dias = useMemo(
    () => (data ? buildDailySeries({ ...data, monthKey: month, deviceId: unidade || null }) : []),
    [data, month, unidade],
  );
  const maiorConsumo = consumo ? Math.max(...consumo.kitnets.map((k) => k.kwh), 0) : 0;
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
    setActiveTab('agora');
    readNow();
  };

  // Atualiza o quadro "Agora" sozinho enquanto a aba Agora está aberta e visível.
  useEffect(() => {
    if (!allowed || !aoVivo || activeTab !== 'agora') return undefined;
    if (!live) readNow();
    const timer = setInterval(() => {
      if (Date.now() - aoVivoDesde.current > AO_VIVO_LIMITE_MS) { setAoVivo(false); return; }
      if (document.visibilityState === 'visible') readNow();
    }, AO_VIVO_MS);
    return () => clearInterval(timer);
  }, [allowed, aoVivo, activeTab, readNow]);

  // Solar, rede e alertas do Home Assistant. Sem as tabelas, o resto da tela segue igual.
  const loadHa = useCallback(async () => {
    try {
      const [ultima, hoje, alertas] = await Promise.all([
        energyRepository.haUltima(),
        energyRepository.haHoje(),
        energyRepository.haAlertas(),
      ]);
      setHa({ agora: buildAgora(ultima), curva: buildCurvaHoje(hoje), alertas: buildAlertas(alertas) });
    } catch {
      setHa(null);
    }
  }, []);

  useEffect(() => {
    if (!allowed) return undefined;
    loadHa();
    const timer = setInterval(() => { if (document.visibilityState === 'visible') loadHa(); }, HA_MS);
    return () => clearInterval(timer);
  }, [allowed, loadHa]);

  const anoSelecionado = month.slice(0, 4);
  useEffect(() => {
    if (!allowed) return undefined;
    let ativo = true;
    energyRepository.haDiasAno(anoSelecionado).then((d) => { if (ativo) setHaDias(d); }).catch(() => { if (ativo) setHaDias([]); });
    return () => { ativo = false; };
  }, [allowed, anoSelecionado]);

  const haMes = useMemo(() => buildMes(haDias, month), [haDias, month]);
  const haSolarDiario = useMemo(() => buildSolarDiario(haDias, month), [haDias, month]);
  const haSolarMensal = useMemo(() => buildSolarMensal(haDias, anoSelecionado), [haDias, anoSelecionado]);
  const solarVsConsumo = useMemo(() => buildSolarVsConsumo(haSolarMensal, historico), [haSolarMensal, historico]);

  const marcarVistos = async (ids) => {
    setMarcando(true);
    try {
      await energyRepository.haMarcarVistos(ids);
      await loadHa();
    } catch (e) {
      setError(e.message);
    } finally {
      setMarcando(false);
    }
  };

  if (allowed === null) return <StatePanel type="loading" title="Carregando energia..." />;
  if (!allowed) {
    return (
      <div className="space-y-6">
        <PageHeader title="Energia" description="Consumo de luz por kitnet. Acesso administrativo." />
        <p className="ds-card">Somente administradores podem consultar o consumo de energia.</p>
      </div>
    );
  }

  const alertasAbertosCount = ha?.alertas?.abertos?.length || 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Energia"
        description="Consumo ao vivo, rateio mensal da conta, geração solar e histórico das kitnets. Só você vê esta tela."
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

      {ha ? <HaAlertasBanner alertas={ha.alertas} onMarcarVistos={marcarVistos} marcando={marcando} /> : null}

      {/* Sub-abas da tela Energia */}
      <div
        role="tablist"
        aria-label="Seções de energia"
        className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-900"
      >
        {ENERGY_TABS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(id)}
              className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                active
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{label}</span>
              {id === 'agora' && alertasAbertosCount > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[11px] font-bold text-white">
                  {alertasAbertosCount}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* ABA 1: AGORA */}
      {activeTab === 'agora' ? (
        <div role="tabpanel" className="space-y-4">
          {ha ? <SolarAgoraCard agora={ha.agora} /> : null}
          {agora ? <LiveNow unidades={agora.unidades} situacao={agora.situacao} live={live} aoVivo={aoVivo} /> : <StatePanel type="loading" title="Carregando medidores..." />}
          {ha ? <SolarHojeChart curva={ha.curva} /> : null}
          {agora?.bomba ? <PumpCard bomba={agora.bomba} /> : null}
          {ha ? <HaAlertas alertas={ha.alertas} onMarcarVistos={marcarVistos} marcando={marcando} /> : null}
        </div>
      ) : null}

      {/* ABA 2: RATEIO */}
      {activeTab === 'rateio' ? (
        <div role="tabpanel" className="space-y-4">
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

              {consumo.mensal ? (
                <p className="ds-alert ds-alert-info">
                  O consumo de {monthLabel(month)} vem do total do mês no app Smart Life, porque a gravação diária só começou em 11/12/2026. Por isso este mês não tem consumo por dia nem horários de pico.
                </p>
              ) : null}

              {consumo.inicioMensal ? (
                <p className="ds-alert ds-alert-info">
                  Os dias 1 a {consumo.inicioMensal} de {monthLabel(month)} vêm do app Smart Life, porque a gravação diária só começou no fim do dia {consumo.inicioMensal}. Eles entram no total de cada kitnet, mas não no consumo por dia.
                </p>
              ) : null}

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
                            <td className="px-4 py-3"><span className="whitespace-nowrap">{row.nome}</span>{row.estimado ? <span className="block whitespace-nowrap text-xs sm:ml-2 sm:inline text-amber-700">estimado</span> : null}{row.dias_com_leitura < row.dias_no_mes ? <span className="block whitespace-nowrap text-xs sm:ml-2 sm:inline text-slate-500">{row.dias_com_leitura} de {row.dias_no_mes} dias</span> : null}
                              <div className="mt-1.5 h-1.5 max-w-64 rounded-full bg-slate-100" aria-hidden="true">
                                <div className="h-full rounded-full bg-blue-600" style={{ width: `${maiorConsumo > 0 ? (row.kwh / maiorConsumo) * 100 : 0}%` }} />
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{kwh(row.kwh)}</td>
                            <td className="px-4 py-3 text-right tabular-nums">{parte(row) !== null ? `${parte(row).toLocaleString('pt-BR')}%` : '—'}</td>
                            <td className="px-4 py-3 text-right font-semibold tabular-nums">{share ? money(share.valor) : '—'}</td>
                          </tr>
                        );
                      })}
                      <tr className="border-t border-slate-100 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/40">
                        <td className="px-4 py-3 text-slate-600">Área comum {areaComum === 'dividir' ? '(dividida nas kitnets)' : '(fica com você)'}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{kwh(consumo.totais.comum)}</td>
                        <td className="px-4 py-3" />
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">{rateio?.total > 0 ? money(rateio.comum.valor) : '—'}</td>
                      </tr>
                    </tbody>
                    <tfoot>
                      <tr className="border-t border-slate-200 font-semibold dark:border-slate-700">
                        <td className="px-4 py-3">Total</td>
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{kwh(consumo.totais.geral)}</td>
                        <td className="px-4 py-3" />
                        <td className="px-4 py-3 text-right tabular-nums">{rateio?.total > 0 ? money(rateio.total) : '—'}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}

              <p className="text-xs text-slate-500">
                A conta é dividida na proporção do consumo medido de cada disjuntor. A área comum é o circuito do condomínio: bomba do poço e boia, câmeras e arandelas. O que não passa pelos disjuntores está dentro da conta e acaba repartido entre todos na mesma proporção.
              </p>

              {agora && consumo.kitnets.length > 0 && !consumo.mensal ? (
                <DailyChart dias={dias} unidades={agora.unidades} selecionada={unidade} onSelect={setUnidade} />
              ) : null}
            </>
          )}
        </div>
      ) : null}

      {/* ABA 3: SOLAR */}
      {activeTab === 'solar' ? (
        <div role="tabpanel" className="space-y-4">
          <MonthChips value={month} onChange={setMonth} />
          <SolarHistorico
            mes={haMes}
            mesLabel={monthLabel(month)}
            monthKey={month}
            consumoMesKwh={consumo?.totais?.geral || null}
            solarDiario={haSolarDiario}
            solarMensal={haSolarMensal}
            solarVsConsumo={solarVsConsumo}
            onMes={setMonth}
          />
        </div>
      ) : null}

      {/* ABA 4: HISTÓRICO */}
      {activeTab === 'historico' ? (
        <div role="tabpanel" className="space-y-4">
          <MonthChips value={month} onChange={setMonth} />

          {!data ? <StatePanel type="loading" title="Carregando histórico..." /> : (
            <>
              {historico?.meses.length ? (
                <MonthlyChart historico={historico} selecionada={unidadeMes} onSelect={setUnidadeMes} onMes={abrirRateioDoMes} />
              ) : null}

              {historico?.meses.length ? (
                <div className="ds-card space-y-3">
                  <h2 className="text-base font-semibold">Mês a mês em {anoSelecionado}</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-sm tabular-nums">
                      <thead className="text-xs font-semibold uppercase text-slate-500">
                        <tr>
                          <th className="sticky left-0 bg-white py-2 pr-3 text-left dark:bg-slate-900">Unidade</th>
                          {historico.meses.map((m) => (
                            <th key={m} className="px-2 py-2">
                              <button type="button" onClick={() => abrirRateioDoMes(m)} className={m === month ? 'text-blue-700 underline' : 'hover:underline'}>
                                {MONTH_NAMES[Number(m.slice(5)) - 1].slice(0, 3)}
                              </button>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {historico.linhas.map((l) => (
                          <tr key={l.device_id} className="border-t border-slate-100 dark:border-slate-800">
                            <td className="sticky left-0 whitespace-nowrap bg-white py-2 pr-3 text-left dark:bg-slate-900">{l.nome}</td>
                            {l.valores.map((v, i) => (
                              <td key={historico.meses[i]} className={`whitespace-nowrap px-2 py-2 ${v?.estimado || v?.parcial ? 'text-slate-400' : ''}`}>
                                {v ? `${Math.round(v.kwh).toLocaleString('pt-BR')}${v.estimado ? '*' : ''}${v.parcial ? '¹' : ''}` : '—'}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs text-slate-500">
                    Em kWh. Até novembro, os números vêm do total do mês no app Smart Life; depois, da gravação diária. * estimado. ¹ mês com dias sem leitura. Toque no mês para abrir o rateio dele.
                  </p>
                </div>
              ) : null}

              <div className="ds-card space-y-4">
                <h2 className="text-base font-semibold">Horários de pico ({monthLabel(month)})</h2>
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
        </div>
      ) : null}
    </div>
  );
}
