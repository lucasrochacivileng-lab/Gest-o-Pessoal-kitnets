import { describe, expect, it } from 'vitest';
import { buildMonthlyConsumption, buildPeakHours, buildRateio, daysInMonth, parseValor, suggestBillFromExpenses } from './energyService.js';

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
    expect(r.tarifaMedia).toBe(10);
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

  it('sugere a conta de energia das kitnets lançada no mês seguinte', () => {
    const expenses = [
      { category: 'Energia', segment: 'kitnets', date: '2027-01-10', value: 175.04 },
      { category: 'Energia', segment: 'pessoal', date: '2027-01-10', value: 70 },
      { category: 'Energia', segment: 'kitnets', date: '2026-12-10', value: 99 },
    ];
    expect(suggestBillFromExpenses(expenses, '2026-12')).toEqual({ mes: '2027-01', valor: 175.04 });
    expect(suggestBillFromExpenses(expenses, '2026-10')).toBeNull();
  });

  it('lê o valor da conta digitado com vírgula ou ponto', () => {
    expect(parseValor('175,04')).toBe(175.04);
    expect(parseValor('1.234,56')).toBe(1234.56);
    expect(parseValor('175.04')).toBe(175.04);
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

  it('soma só as kitnets no perfil geral', () => {
    const p = buildPeakHours({ devices, halfhours, kitnets });
    expect(p.todas.horas[23]).toBe(0.25);
    expect(p.todas.pico.hora).toBe(19);
  });
});
