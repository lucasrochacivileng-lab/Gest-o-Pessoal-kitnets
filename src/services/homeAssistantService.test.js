import { describe, expect, it } from 'vitest';
import { buildAgora, buildAlertas, buildCurvaHoje, buildMes } from './homeAssistantService.js';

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
});
