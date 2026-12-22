import { describe, expect, it } from 'vitest';
import { bombaLigada, buildBomba, buildDailySeries, buildSituacao, buildMonthlyConsumption, buildPeakHours, buildRateio, buildYearHistory, daysInMonth, missingYesterday, parseValor, suggestBillFromExpenses } from './energyService.js';

const devices = [
  { device_id: 'k1', nome: 'kitnet 01', tipo: 'kitnet', kitnet_id: 'kit-1', mede_consumo: true },
  { device_id: 'k2', nome: 'kitnet 02', tipo: 'kitnet', kitnet_id: 'kit-2', mede_consumo: true },
  { device_id: 'k3', nome: 'kitnet 03', tipo: 'kitnet', kitnet_id: 'kit-3', mede_consumo: true },
  { device_id: 'cg', nome: 'Condomínio geral', tipo: 'area_comum', mede_consumo: true },
  { device_id: 'ar', nome: 'Arandelas', tipo: 'area_comum', mede_consumo: false },
];
const kitnets = [{ id: 'kit-1', name: 'Kitnet 01 ' }, { id: 'kit-2', name: 'Kitnet 02' }, { id: 'kit-3', name: 'Kitnet 03' }];
const readings = [
  { device_id: 'k1', dia: '2026-12-01', consumo_kwh: 2 },
  { device_id: 'k1', dia: '2026-12-02', consumo_kwh: 3 },
  { device_id: 'k2', dia: '2026-12-01', consumo_kwh: 5 },
  { device_id: 'k3', dia: '2026-12-01', consumo_kwh: 0 },
  { device_id: 'cg', dia: '2026-12-01', consumo_kwh: 1 },
  { device_id: 'cg', dia: '2026-12-02', consumo_kwh: null },
  { device_id: 'k1', dia: '2026-11-30', consumo_kwh: 99 },
];

describe('energyService', () => {
  it('conta os dias do mês', () => {
    expect(daysInMonth('2026-02')).toBe(28);
    expect(daysInMonth('2026-12')).toBe(31);
  });

  it('soma o consumo do mês por disjuntor e ignora quem não mede', () => {
    const c = buildMonthlyConsumption({ devices, readings, kitnets, monthKey: '2026-12' });
    expect(c.kitnets.map((r) => [r.nome, r.kwh])).toEqual([['Kitnet 01', 5], ['Kitnet 02', 5], ['Kitnet 03', 0]]);
    expect(c.comum).toHaveLength(1);
    expect(c.totais).toEqual({ kitnets: 10, comum: 1, outros: 0, geral: 11 });
    expect(c.comum[0].dias_com_leitura).toBe(1);
    expect(c.completo).toBe(false);
  });

  it('rateia a conta pelo kWh com a área comum à parte', () => {
    const c = buildMonthlyConsumption({ devices, readings, kitnets, monthKey: '2026-12' });
    const r = buildRateio({ consumo: c, valorConta: 110, areaComum: 'proprietario' });
    expect(r.tarifaMedia).toBeNull(); // só 2 de 31 dias medidos
    expect(r.kitnets.map((k) => k.valor)).toEqual([50, 50, 0]);
    expect(r.comum.valor).toBe(10);
    expect(r.kitnets.reduce((s, k) => s + k.valor, 0) + r.comum.valor).toBe(110);
  });

  it('divide a área comum só entre as kitnets com consumo', () => {
    const c = buildMonthlyConsumption({ devices, readings, kitnets, monthKey: '2026-12' });
    const r = buildRateio({ consumo: c, valorConta: 110, areaComum: 'dividir' });
    expect(r.kitnets.map((k) => k.valor)).toEqual([55, 55, 0]);
    expect(r.comum.valor).toBe(0);
  });

  it('não perde centavo no arredondamento', () => {
    const consumo = buildMonthlyConsumption({
      devices: devices.slice(0, 3),
      readings: [
        { device_id: 'k1', dia: '2026-12-01', consumo_kwh: 1 },
        { device_id: 'k2', dia: '2026-12-01', consumo_kwh: 1 },
        { device_id: 'k3', dia: '2026-12-01', consumo_kwh: 1 },
      ],
      kitnets,
      monthKey: '2026-12',
    });
    const r = buildRateio({ consumo, valorConta: 100 });
    expect(r.kitnets.reduce((s, k) => s + Math.round(k.valor * 100), 0)).toBe(10000);
  });

  it('sem conta ou sem consumo não rateia', () => {
    const c = buildMonthlyConsumption({ devices, readings: [], kitnets, monthKey: '2026-12' });
    expect(buildRateio({ consumo: c, valorConta: 100 }).kitnets).toEqual([]);
  });

  it('só mostra o custo do kWh com o mês quase todo medido', () => {
    const mes = (dias, envios = 48) => Array.from({ length: dias }, (_, i) => ({
      device_id: 'k1', dia: `2026-12-${String(i + 1).padStart(2, '0')}`, consumo_kwh: 1, bruto: { envios },
    }));
    const rateio = (r) => buildRateio({
      consumo: buildMonthlyConsumption({ devices: devices.slice(0, 1), readings: r, kitnets, monthKey: '2026-12' }), valorConta: 31,
    });
    expect(rateio(mes(31)).tarifaMedia).toBe(1);
    expect(rateio(mes(11)).tarifaMedia).toBeNull();
    expect(rateio(mes(11)).kitnets[0].valor).toBe(31);
    // Dia com poucos envios é parcial: soma o consumo, mas não conta como dia medido.
    expect(rateio(mes(31, 9)).tarifaMedia).toBeNull();
  });

  it('sugere a conta paga de energia das kitnets lançada no mês seguinte', () => {
    const base = { category: 'Energia', segment: 'kitnets', status: 'pago' };
    const expenses = [
      { ...base, date: '2027-01-10', value: 175.04 },
      { ...base, segment: 'pessoal', date: '2027-01-10', value: 70 },
      { ...base, date: '2026-12-10', value: 99 },
    ];
    expect(suggestBillFromExpenses(expenses, '2026-12')).toEqual({ mes: '2027-01', valor: 175.04 });
    expect(suggestBillFromExpenses(expenses, '2026-10')).toBeNull();
    expect(suggestBillFromExpenses([{ ...base, status: 'pendente', date: '2027-01-01', value: 292.36 }], '2026-12')).toBeNull();
  });

  it('separa pela referência duas contas lançadas no mesmo mês', () => {
    const base = { category: 'Energia', segment: 'kitnets', status: 'pago', date: '2026-05-01' };
    const comRef = [
      { ...base, value: 896.76, notes: 'Referencia 04/2026, consumo 1024 kWh' },
      { ...base, value: 672.14, notes: 'Referencia 05/2026, consumo 826 kWh' },
    ];
    expect(suggestBillFromExpenses(comRef, '2026-04').valor).toBe(896.76);
    expect(suggestBillFromExpenses(comRef, '2026-05').valor).toBe(672.14);
    // Sem referência não dá para saber qual é: não sugere.
    expect(suggestBillFromExpenses(comRef.map((e) => ({ ...e, notes: '' })), '2026-04')).toBeNull();
  });

  it('avisa os disjuntores sem a leitura completa de ontem', () => {
    const now = Date.parse('2026-12-22T14:00:00Z');
    const recent = [
      { device_id: 'k1', dia: '2026-12-21', bruto: { envios: 47 } },
      { device_id: 'k2', dia: '2026-12-21', bruto: { envios: 9 } },
      { device_id: 'k3', dia: '2026-12-20', bruto: { envios: 48 } },
      { device_id: 'cg', dia: '2026-12-21', bruto: { envios: 48 } },
    ];
    expect(missingYesterday({ devices, recent, now })).toEqual({ dia: '2026-12-21', nomes: ['kitnet 02', 'kitnet 03'] });
  });

  it('lê o valor da conta digitado com vírgula ou ponto', () => {
    expect(parseValor('175,04')).toBe(175.04);
    expect(parseValor('1.234,56')).toBe(1234.56);
    expect(parseValor('175.04')).toBe(175.04);
    expect(parseValor('1.234')).toBe(1234);
    expect(parseValor('R$ 175,04')).toBe(175.04);
    expect(Number.isNaN(parseValor(''))).toBe(true);
  });
});

describe('horários de pico', () => {
  const halfhours = [
    // 19:00 e 19:30 de Brasília são 22:00 e 22:30 em UTC
    { device_id: 'k1', inicio: '2026-12-15T22:00:00Z', consumo_kwh: 0.4 },
    { device_id: 'k1', inicio: '2026-12-15T22:30:00Z', consumo_kwh: 0.2 },
    { device_id: 'k1', inicio: '2026-12-16T22:00:00Z', consumo_kwh: 0.2 },
    { device_id: 'k1', inicio: '2026-12-16T12:00:00Z', consumo_kwh: 0.1 },
    // 23:30 de Brasília do dia 15 é 02:30 UTC do dia 16
    { device_id: 'k2', inicio: '2026-12-16T02:30:00Z', consumo_kwh: 0.5 },
    { device_id: 'cg', inicio: '2026-12-16T02:30:00Z', consumo_kwh: 9 },
  ];

  it('acha a hora de maior consumo médio de cada kitnet, no horário de Brasília', () => {
    const p = buildPeakHours({ devices, halfhours, kitnets });
    const [k1, k2] = p.kitnets;
    expect(k1.nome).toBe('Kitnet 01');
    expect(k1.dias).toBe(2);
    expect(k1.horas[19]).toBe(0.4);
    expect(k1.horas[9]).toBe(0.05);
    expect(k1.pico).toEqual({ hora: 19, kwh: 0.4 });
    expect(k2.pico.hora).toBe(23);
    expect(k2.dias).toBe(1);
  });

  it('deixa de fora da média os dias medidos só em parte', () => {
    const p = buildPeakHours({ devices, halfhours, kitnets, minMeiasPorDia: 2 });
    // k2 só tem uma meia hora no dia 15: sai da conta.
    expect(p.kitnets[1]).toMatchObject({ dias: 0, pico: null });
    expect(p.kitnets[0].dias).toBe(2);
  });

  it('soma só as kitnets no perfil geral', () => {
    const p = buildPeakHours({ devices, halfhours, kitnets });
    expect(p.todas.horas[23]).toBe(0.25);
    expect(p.todas.pico.hora).toBe(19);
  });
});

describe('visualização', () => {
  it('monta o consumo de cada dia e separa dia sem leitura de dia parcial', () => {
    const r = [
      { device_id: 'k1', dia: '2026-12-01', consumo_kwh: 2, bruto: { envios: 48 } },
      { device_id: 'k2', dia: '2026-12-01', consumo_kwh: 3, bruto: { envios: 48 } },
      { device_id: 'k3', dia: '2026-12-01', consumo_kwh: 0, bruto: { envios: 48 } },
      { device_id: 'cg', dia: '2026-12-01', consumo_kwh: 9, bruto: { envios: 48 } },
      { device_id: 'k1', dia: '2026-12-02', consumo_kwh: 1, bruto: { envios: 9 } },
    ];
    const todas = buildDailySeries({ devices, readings: r, monthKey: '2026-12' });
    expect(todas).toHaveLength(31);
    expect(todas[0]).toEqual({ dia: '2026-12-01', kwh: 5, parcial: false });
    expect(todas[1]).toEqual({ dia: '2026-12-02', kwh: 1, parcial: true });
    expect(todas[2]).toEqual({ dia: '2026-12-03', kwh: null, parcial: false });
    expect(buildDailySeries({ devices, readings: r, monthKey: '2026-12', deviceId: 'cg' })[0].kwh).toBe(9);
  });

  it('estima a situação pelos últimos 3 dias completos', () => {
    const now = Date.parse('2026-12-22T14:00:00Z');
    const dia = (device_id, d, consumo_kwh, envios = 48) => ({ device_id, dia: `2026-12-${d}`, consumo_kwh, bruto: { envios } });
    const k4 = { device_id: 'k4', nome: 'kitnet 04', tipo: 'kitnet' };
    const s = buildSituacao({
      devices: [...devices, k4],
      recent: [dia('k1', 21, 1.8), dia('k2', 21, 1.8), dia('k3', 21, 0.08), dia('k4', 22, 5, 22), dia('k4', 18, 5)],
      fortes: [
        { device_id: 'k1', inicio: '2026-12-20T22:30:00Z', consumo_kwh: 0.5 },
        { device_id: 'k2', inicio: '2026-12-15T22:30:00Z', consumo_kwh: 0.9 },
      ],
      now,
    });
    expect([...s].map(([id, v]) => [id, v.status])).toEqual([
      ['k1', 'em_uso'], ['k2', 'pouco_uso'], ['k3', 'desligada'], ['k4', 'sem_leitura'],
    ]);
  });
});

describe('bomba do poço', () => {
  // Um dia de meias horas a 0,011 kWh; picos: índice da meia hora -> kWh.
  const dia = (d, picos = {}) => Array.from({ length: 48 }, (_, i) => ({
    inicio: new Date(Date.parse(`2026-12-${d}T03:00:00Z`) + i * 1800e3).toISOString(), consumo_kwh: picos[i] ?? 0.011,
  }));

  it('conta as vezes e o tempo, juntando meias horas seguidas', () => {
    const { dias } = buildBomba({ halfhours: [...dia(12, { 2: 0.063, 3: 0.131 }), ...dia(13, { 29: 0.195, 39: 0.175, 40: 0.074 }), ...dia(14)] });
    expect(dias.map((d) => [d.vezes, d.horarios])).toEqual([[1, ['01:00']], [2, ['14:30', '19:30']], [0, []]]);
    expect(dias[0].minutos).toBe(18);
    expect(dias[2].minutos).toBe(0);
  });

  it('uma vez que atravessa a meia-noite conta só no dia em que começou', () => {
    const { dias } = buildBomba({ halfhours: [...dia(12, { 47: 0.1 }), ...dia(13, { 0: 0.1 })] });
    expect(dias.map((d) => d.vezes)).toEqual([1, 0]);
    expect(dias[1].minutos).toBeGreaterThan(0);
  });

  it('avisa só quando o último dia passa muito do normal', () => {
    const normais = [12, 13, 14, 15, 16].flatMap((d) => dia(d, { 20: 0.2 }));
    expect(buildBomba({ halfhours: [...normais, ...dia(17, { 20: 0.2 })] }).alerta).toBe(false);
    expect(buildBomba({ halfhours: [...normais, ...dia(17, { 20: 0.3, 21: 0.3, 22: 0.3 })] }).alerta).toBe(true);
    // Com pouco histórico não dá para saber o normal.
    expect(buildBomba({ halfhours: [...dia(16, { 20: 0.2 }), ...dia(17, { 20: 0.3, 21: 0.3, 22: 0.3 })] }).alerta).toBe(false);
  });

  it('deixa de fora dia medido em parte e reconhece a bomba ao vivo', () => {
    expect(buildBomba({ halfhours: dia(12, { 1: 0.2 }).slice(0, 10) }).dias).toEqual([]);
    expect(bombaLigada(600)).toBe(true);
    expect(bombaLigada(22)).toBe(false);
  });
});

describe('histórico mensal', () => {
  const monthly = [
    { device_id: 'k2', competencia: '2026-11', consumo_kwh: 118.65 },
    { device_id: 'k3', competencia: '2026-11', consumo_kwh: 50, estimado: true },
    { device_id: 'k1', competencia: '2026-11', consumo_kwh: 500 },
    { device_id: 'k2', competencia: '2026-12', consumo_kwh: 999 },
  ];

  it('usa o total do mês só para quem não tem leitura diária no mês', () => {
    const c = buildMonthlyConsumption({ devices, readings, kitnets, monthKey: '2026-11', monthly });
    const [k1, k2, k3] = c.kitnets;
    expect(k1.kwh).toBe(99);
    expect(k1.fonte).toBe('diaria');
    expect(k2.kwh).toBe(118.65);
    expect(k2.fonte).toBe('mensal');
    expect(k2.dias_com_leitura).toBe(30);
    expect(k3.estimado).toBe(true);
    expect(c.mensal).toBe(true);
    const dez = buildMonthlyConsumption({ devices, readings, kitnets, monthKey: '2026-12', monthly });
    expect(dez.kitnets[1].kwh).toBe(5);
    expect(dez.mensal).toBe(false);
  });

  it('monta o ano só com os meses que têm dado', () => {
    const h = buildYearHistory({ devices, readings, monthly, kitnets, year: '2026' });
    expect(h.meses).toEqual(['2026-11', '2026-12']);
    const k2 = h.linhas.find((l) => l.device_id === 'k2');
    expect(k2.valores.map((v) => v.kwh)).toEqual([118.7, 5]);
    expect(h.linhas.find((l) => l.device_id === 'k3').valores[0].estimado).toBe(true);
    expect(h.linhas.at(-1).tipo).toBe('area_comum');
  });
});

describe('começo do mês de outra fonte', () => {
  it('soma os dias 1 a N às leituras diárias e conta esses dias como medidos', () => {
    const leituras = [
      { device_id: 'k1', dia: '2026-12-11', consumo_kwh: 0.5, bruto: { envios: 9 } },
      { device_id: 'k1', dia: '2026-12-12', consumo_kwh: 3, bruto: { envios: 48 } },
    ];
    const inicio = [{ device_id: 'k1', competencia: '2026-12', consumo_kwh: 26.27, dias_cobertos: 11, estimado: true }];
    const c = buildMonthlyConsumption({ devices, readings: leituras, kitnets, monthKey: '2026-12', monthly: inicio });
    const k1 = c.kitnets[0];
    expect(k1.kwh).toBe(29.77);
    expect(k1.dias_com_leitura).toBe(12);
    expect(k1.estimado).toBe(true);
    expect(c.inicioMensal).toBe(11);
    const h = buildYearHistory({ devices, readings: leituras, monthly: inicio, kitnets, year: '2026' });
    expect(h.linhas.find((l) => l.device_id === 'k1').valores[0].kwh).toBe(29.8);
  });
});
