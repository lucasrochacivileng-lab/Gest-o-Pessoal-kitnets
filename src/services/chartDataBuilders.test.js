import { describe, expect, it } from 'vitest';
import {
  buildCategoryChartRows,
  buildConsolidatedWaterfall,
  buildForecastSourceBreakdown,
  buildForecastTimeline,
  buildKitnetComparison,
  buildMonthlyFlowSankey,
  buildProfitSeriesStats,
  buildWealthAllocation,
} from './chartDataBuilders.js';

describe('chartDataBuilders', () => {
  it('agrupa categorias excedentes em Outros preservando percentuais', () => {
    const rows = buildCategoryChartRows([
      { name: 'Água', category: 'agua', value: 100 },
      { name: 'Energia', category: 'energia', value: 300 },
      { name: 'Manutenção', category: 'manutencao', value: 200 },
      { name: 'Internet', category: 'internet', value: 150 },
      { name: 'IPTU', category: 'iptu', value: 120 },
      { name: 'Limpeza', category: 'limpeza', value: 80 },
      { name: 'Pintura', category: 'pintura', value: 50 },
    ], 6);

    expect(rows).toHaveLength(6);
    expect(rows[0].name).toBe('Energia');
    expect(rows[0].share).toBe(30);
    expect(rows[5].name).toBe('Outros (2)');
    expect(rows[5].value).toBe(130);
    expect(rows[5].isOther).toBe(true);
  });

  it('calcula estatísticas de lucro (média, variação e extremos)', () => {
    const stats = buildProfitSeriesStats([
      { month: 'Jan', lucro: 1000 },
      { month: 'Fev', lucro: -200 },
      { month: 'Mar', lucro: 1600 },
    ]);

    expect(stats.average).toBe(800);
    expect(stats.best.month).toBe('Mar');
    expect(stats.worst.month).toBe('Fev');
    expect(stats.delta).toBe(1800);
    expect(stats.positiveMonths).toBe(2);
    expect(stats.negativeMonths).toBe(1);
  });

  it('monta Sankey de fluxo mensal incluindo saldo positivo quando receita > despesa', () => {
    const sankey = buildMonthlyFlowSankey({
      segments: [
        { key: 'kitnets', label: 'Kitnets', income: 5000 },
        { key: 'trabalho', label: 'Trabalho', income: 3000 },
      ],
      categories: [
        { key: 'moradia', name: 'Moradia', value: 2000 },
        { key: 'alimentacao', name: 'Alimentação', value: 1500 },
      ],
      totals: { income: 8000, expense: 3500 },
    });

    expect(sankey.hasFlow).toBe(true);
    expect(sankey.links).toContainEqual(['Entrada · Kitnets', 'Caixa do mês', 5000]);
    expect(sankey.links).toContainEqual(['Caixa do mês', 'Moradia', 2000]);
    expect(sankey.links).toContainEqual(['Caixa do mês', 'Saldo positivo do mês', 4500]);
  });

  it('calcula alocação de ativos excluindo dívidas e expondo razão de endividamento', () => {
    const alloc = buildWealthAllocation({
      debts: 50000,
      rows: [
        { id: '1', kind: 'imovel', value: 300000 },
        { id: '2', kind: 'investimento', value: 100000 },
        { id: '3', kind: 'divida', value: 50000 },
      ],
    });

    expect(alloc.totalAssets).toBe(400000);
    expect(alloc.debtRatio).toBe(12.5);
    expect(alloc.items[0].kind).toBe('imovel');
    expect(alloc.items[0].share).toBe(75);
  });

  it('ordena kitnets por resultado e calcula margem operacional', () => {
    const rows = buildKitnetComparison({
      kitnets: [
        { id: 'k1', name: 'Kit 01', income: 1000, expense: 400, result: 600 },
        { id: 'k2', name: 'Kit 02', income: 1000, expense: 100, result: 900 },
      ],
      geral: { income: 0, expense: 200, result: -200 },
    }, 'result');

    expect(rows[0].name).toBe('Kit 02');
    expect(rows[0].marginPct).toBe(90);
    expect(rows[2].isGeneral).toBe(true);
  });

  it('constrói Waterfall do consolidado com fechamento isSum', () => {
    const points = buildConsolidatedWaterfall({
      segments: [
        { key: 'kitnets', label: 'Kitnets', income: 4000, expense: 500, result: 3500, items: [1, 2] },
        { key: 'pessoal', label: 'Pessoal', income: 0, expense: 1200, result: -1200, items: [3] },
      ],
      global: { income: 4000, expense: 1700, result: 2300 },
    });

    expect(points).toHaveLength(3);
    expect(points[2].isSum).toBe(true);
    expect(points[2].name).toBe('Resultado global');
  });

  it('constrói linha do tempo diária da previsão com saldo acumulado e ponto mais baixo', () => {
    const timeline = buildForecastTimeline({
      incomes: [
        { label: 'Aluguel atrasado', value: 500, date: '2026-08-10', source: 'atrasado' },
        { label: 'Salário', value: 3000, date: '2026-09-10', source: 'pessoal' },
      ],
      outgoings: [
        { label: 'Fatura cartão', value: 1800, date: '2026-09-05', source: 'cartão' },
      ],
    }, '2026-09');

    expect(timeline.days.map((d) => d.day)).toEqual([1, 5, 10]);
    expect(timeline.days.map((d) => d.runningBalance)).toEqual([500, -1300, 1700]);
    expect(timeline.lowestDay.day).toBe(5);
    expect(timeline.negativeDaysCount).toBe(1);

    const breakdown = buildForecastSourceBreakdown({
      incomes: [{ source: 'pessoal', value: 3000 }],
      outgoings: [{ source: 'cartão', value: 1800 }],
    });
    expect(breakdown.incomes[0].name).toBe('Pessoal');
    expect(breakdown.outgoings[0].value).toBe(1800);
  });
});
