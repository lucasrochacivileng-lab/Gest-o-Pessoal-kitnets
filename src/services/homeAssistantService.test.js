import { describe, expect, it } from 'vitest';
import {
  buildAgora, buildAlertas, buildCurvaHoje, buildMes, buildSolarDiario, buildSolarMensal, buildSolarVsConsumo,
} from './homeAssistantService.js';

const agora = Date.parse('2026-12-27T19:45:00Z');

describe('homeAssistantService', () => {
  it('mostra se o solar está mandando energia para a rede', () => {
    const a = buildAgora({ lido_em: '2026-12-27T19:41:00Z', solar_w: '8335', consumo_w: '839.6', rede_importada_w: '0', rede_exportada_w: '7495.4' }, agora);
    expect(a.minutos).toBe(4);
    expect(a.atrasado).toBe(false);
    expect(a.rede).toBe('mandando');
    expect(a.rede_w).toBe(7495.4);
  });

  it('avisa quando a última amostra está velha e mostra quando puxa da rede', () => {
    const a = buildAgora({ lido_em: '2026-12-27T19:00:00Z', solar_w: null, rede_importada_w: 900, rede_exportada_w: 0 }, agora);
    expect(a.atrasado).toBe(true);
    expect(a.rede).toBe('puxando');
    expect(a.solar_w).toBe(null);
  });

  it('sem amostra não monta o quadro', () => {
    expect(buildAgora(null, agora)).toBe(null);
  });

  it('soma o mês e calcula quanto do solar ficou nas kitnets', () => {
    const m = buildMes([
      { dia: '2026-12-27', solar_kwh: 40, rede_exportada_kwh: 30, rede_importada_kwh: 2 },
      { dia: '2026-12-28', solar_kwh: 60, rede_exportada_kwh: 40, rede_importada_kwh: 3 },
      { dia: '2027-01-01', solar_kwh: 99, rede_exportada_kwh: 0, rede_importada_kwh: 0 },
    ], '2026-12');
    expect(m.dias).toBe(2);
    expect(m.solar_kwh).toBe(100);
    expect(m.rede_exportada_kwh).toBe(70);
    expect(m.autoconsumo_pct).toBe(30);
    expect(m.primeiro).toBe('2026-12-27');
    expect(buildMes([], '2026-12')).toBe(null);
  });

  it('ordena a curva de hoje pelo horário', () => {
    const c = buildCurvaHoje([
      { lido_em: '2026-12-27T19:45:00Z', solar_w: 1, consumo_w: 2 },
      { lido_em: '2026-12-27T19:40:00Z', solar_w: 3, consumo_w: null },
    ]);
    expect(c.map((p) => p.solar)).toEqual([3, 1]);
    expect(c[0].consumo).toBe(null);
  });

  it('alerta fica aberto até chegar o "normalizou" do mesmo assunto', () => {
    const r = buildAlertas([
      { id: 1, tipo: 'disjuntor_indisponivel', entidade: 'switch.kitnet_05_interruptor', estado: 'disparou', ocorrido_em: '2026-12-27T10:00:00Z' },
      { id: 2, tipo: 'disjuntor_indisponivel', entidade: 'switch.kitnet_05_interruptor', estado: 'normalizou', ocorrido_em: '2026-12-27T10:30:00Z', visto_em: '2026-12-27T11:00:00Z' },
      { id: 3, tipo: 'tensao_fora', nome: 'Entrada de energia', estado: 'disparou', ocorrido_em: '2026-12-27T12:00:00Z' },
    ]);
    expect(r.abertos.map((a) => a.id)).toEqual([3]);
    expect(r.recentes.map((a) => a.id)).toEqual([3, 2, 1]);
    expect(r.naoVistos).toEqual([3, 1]);
  });

  it('trata mês só com histórico Elekeeper sem inventar rede nem autoconsumo', () => {
    const m = buildMes([
      { dia: '2026-11-01', solar_kwh: 94.54, rede_exportada_kwh: null, rede_importada_kwh: null, origem: 'elekeeper', estimado: false },
      { dia: '2026-11-02', solar_kwh: 111.75, rede_exportada_kwh: null, rede_importada_kwh: null, origem: 'elekeeper', estimado: false },
    ], '2026-11');
    expect(m.dias).toBe(2);
    expect(m.dias_rede).toBe(0);
    expect(m.tem_historico).toBe(true);
    expect(m.solar_kwh).toBeCloseTo(206.29, 2);
    expect(m.rede_exportada_kwh).toBe(null);
    expect(m.rede_importada_kwh).toBe(null);
    expect(m.autoconsumo_pct).toBe(null);
  });

  it('trata mês de transição (Elekeeper + Home Assistant) sem distorcer autoconsumo', () => {
    const m = buildMes([
      { dia: '2026-12-26', solar_kwh: 103.98, rede_exportada_kwh: null, rede_importada_kwh: null, origem: 'elekeeper', estimado: false },
      { dia: '2026-12-27', solar_kwh: 108.48, rede_exportada_kwh: 4.5, rede_importada_kwh: 0, origem: 'misto', estimado: false },
    ], '2026-12');
    expect(m.dias).toBe(2);
    expect(m.dias_rede).toBe(1);
    expect(m.primeiro_rede).toBe('2026-12-27');
    expect(m.solar_kwh).toBeCloseTo(212.46, 2);
    expect(m.rede_exportada_kwh).toBe(4.5);
    expect(m.autoconsumo_pct).toBe(null);
  });

  it('agrupa geração solar por mês e por dia ordenados', () => {
    const dias = [
      { dia: '2026-07-06', solar_kwh: 56.908, origem: 'elekeeper', estimado: true },
      { dia: '2026-07-01', solar_kwh: 55.88, origem: 'elekeeper', estimado: false },
      { dia: '2026-06-30', solar_kwh: 60.58, origem: 'elekeeper', estimado: false },
      { dia: '2025-12-31', solar_kwh: 99, origem: 'elekeeper', estimado: false },
    ];
    const mensal = buildSolarMensal(dias, '2026');
    expect(mensal.meses.map((m) => m.mes)).toEqual(['2026-06', '2026-07']);
    expect(mensal.meses[0].solar_kwh).toBeCloseTo(60.58, 2);
    expect(mensal.meses[0].estimado).toBe(false);
    expect(mensal.meses[1].solar_kwh).toBeCloseTo(112.788, 3);
    expect(mensal.meses[1].estimado).toBe(true);
    expect(mensal.total_kwh).toBeCloseTo(173.368, 3);

    const diario = buildSolarDiario(dias, '2026-07');
    expect(diario.map((d) => d.dia)).toEqual(['2026-07-01', '2026-07-06']);
    expect(diario[1].estimado).toBe(true);
  });

  it('compara geração solar e consumo mensal e ignora mês com poucas kitnets medidas', () => {
    const solarMensal = {
      ano: '2026',
      meses: [
        { mes: '2026-05', solar_kwh: 1000, dias: 19, estimado: false },
        { mes: '2026-06', solar_kwh: 1500, dias: 30, estimado: false },
      ],
    };
    const historico = {
      meses: ['2026-05', '2026-06'],
      linhas: [
        { device_id: 'k1', tipo: 'kitnet', valores: [{ kwh: 100 }, { kwh: 200 }] },
        { device_id: 'k2', tipo: 'kitnet', valores: [null, { kwh: 300 }] },
        { device_id: 'k3', tipo: 'kitnet', valores: [null, { kwh: 250 }] },
        { device_id: 'c1', tipo: 'area_comum', valores: [null, { kwh: 50 }] },
      ],
    };
    const cmp = buildSolarVsConsumo(solarMensal, historico);
    expect(cmp).toEqual([
      { mes: '2026-05', solar_kwh: 1000, consumo_kwh: null, saldo_kwh: null },
      { mes: '2026-06', solar_kwh: 1500, consumo_kwh: 800, saldo_kwh: 700 },
    ]);
  });
});
