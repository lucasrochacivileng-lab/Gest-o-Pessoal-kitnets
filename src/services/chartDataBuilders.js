import { WEALTH_KINDS } from './wealthService.js';

const round2 = (value) => Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;

/**
 * Ordena categorias por valor decrescente, calcula participação % e agrupa
 * a cauda além de `maxBars` em "Outros (N)".
 */
export function buildCategoryChartRows(data = [], maxBars = 6) {
  const sorted = [...(data || [])]
    .map((row) => ({
      name: row.name || row.label || 'Sem categoria',
      category: row.category ?? row.key ?? '',
      value: round2(Number(row.value ?? row.total ?? 0)),
      count: Number(row.count || 0),
    }))
    .filter((row) => row.value > 0)
    .sort((a, b) => b.value - a.value);

  const total = sorted.reduce((sum, row) => sum + row.value, 0);
  if (!sorted.length) return [];

  const withShare = (row) => ({
    ...row,
    share: total > 0 ? round2((row.value / total) * 100) : 0,
  });

  if (sorted.length <= maxBars) {
    return sorted.map(withShare);
  }

  const visible = sorted.slice(0, maxBars - 1);
  const rest = sorted.slice(maxBars - 1);
  const otherValue = round2(rest.reduce((sum, row) => sum + row.value, 0));
  const otherCount = rest.reduce((sum, row) => sum + row.count, 0);

  return [
    ...visible.map(withShare),
    withShare({
      name: `Outros (${rest.length})`,
      category: '',
      value: otherValue,
      count: otherCount,
      isOther: true,
    }),
  ];
}

/**
 * Estatísticas descritivas de uma série temporal de resultado/lucro.
 */
export function buildProfitSeriesStats(rows = [], valueKey = 'lucro') {
  const valid = (rows || []).filter((row) => Number.isFinite(Number(row?.[valueKey])));
  if (!valid.length) {
    return {
      average: 0,
      total: 0,
      latest: null,
      previous: null,
      delta: null,
      deltaPercent: null,
      best: null,
      worst: null,
      positiveMonths: 0,
      negativeMonths: 0,
    };
  }

  const values = valid.map((row) => Number(row[valueKey]));
  const total = round2(values.reduce((sum, v) => sum + v, 0));
  const average = round2(total / valid.length);
  const latest = valid[valid.length - 1];
  const previous = valid.length > 1 ? valid[valid.length - 2] : null;
  const latestVal = Number(latest[valueKey]);
  const prevVal = previous ? Number(previous[valueKey]) : null;
  const delta = prevVal != null ? round2(latestVal - prevVal) : null;
  const deltaPercent = prevVal != null && Math.abs(prevVal) > 0
    ? round2((delta / Math.abs(prevVal)) * 100)
    : null;

  let best = valid[0];
  let worst = valid[0];
  for (const row of valid) {
    if (Number(row[valueKey]) > Number(best[valueKey])) best = row;
    if (Number(row[valueKey]) < Number(worst[valueKey])) worst = row;
  }

  return {
    average,
    total,
    latest,
    previous,
    delta,
    deltaPercent,
    best,
    worst,
    positiveMonths: values.filter((v) => v >= 0).length,
    negativeMonths: values.filter((v) => v < 0).length,
  };
}

/**
 * Constrói links [origem, destino, peso] para o gráfico Sankey do Meu Mês:
 * Entradas por Segmento -> Caixa do Mês -> Categorias de Gasto + Saldo retido.
 */
export function buildMonthlyFlowSankey({ segments = [], categories = [], totals = {}, maxExpenseNodes = 6 } = {}) {
  const HUB = 'Caixa do mês';
  const links = [];
  const nodeMeta = new Map([[HUB, { color: '#2563eb' }]]);

  const segmentColors = {
    kitnets: '#059669',
    projetos: '#0284c7',
    pericias: '#7c3aed',
    trabalho: '#d97706',
    pessoal: '#64748b',
  };

  const incomeSegments = (segments || [])
    .filter((seg) => Number(seg.income) > 0)
    .sort((a, b) => Number(b.income) - Number(a.income));

  const totalIncome = round2(incomeSegments.reduce((sum, seg) => sum + Number(seg.income), 0));

  for (const seg of incomeSegments) {
    const label = `Entrada · ${seg.label}`;
    const value = round2(seg.income);
    links.push([label, HUB, value]);
    nodeMeta.set(label, { color: segmentColors[seg.key] || '#059669', segmentKey: seg.key });
  }

  const positiveExpenses = (categories || [])
    .filter((cat) => Number(cat.value) > 0)
    .sort((a, b) => Number(b.value) - Number(a.value));

  const totalExpense = round2(positiveExpenses.reduce((sum, cat) => sum + Number(cat.value), 0));

  // Se gastou mais do que entrou no mês, mostra a cobertura pelo caixa acumulado
  const deficit = round2(totalExpense - totalIncome);
  if (deficit > 0 && totalExpense > 0) {
    const deficitNode = 'Reserva / saldo anterior';
    links.push([deficitNode, HUB, deficit]);
    nodeMeta.set(deficitNode, { color: '#f59e0b' });
  }

  const visibleExpenses = positiveExpenses.length <= maxExpenseNodes
    ? positiveExpenses
    : positiveExpenses.slice(0, maxExpenseNodes - 1);
  const tailExpenses = positiveExpenses.length <= maxExpenseNodes
    ? []
    : positiveExpenses.slice(maxExpenseNodes - 1);

  for (const cat of visibleExpenses) {
    const label = cat.name;
    links.push([HUB, label, round2(cat.value)]);
    nodeMeta.set(label, { color: '#dc2626', categoryKey: cat.key });
  }

  if (tailExpenses.length) {
    const otherVal = round2(tailExpenses.reduce((sum, cat) => sum + Number(cat.value), 0));
    const otherLabel = `Outros gastos (${tailExpenses.length})`;
    links.push([HUB, otherLabel, otherVal]);
    nodeMeta.set(otherLabel, { color: '#ef4444', isOther: true });
  }

  const netSurplus = round2(Number(totals.income || totalIncome) - Number(totals.expense || totalExpense));
  if (netSurplus > 0 && totalIncome > 0) {
    const surplusNode = 'Saldo positivo do mês';
    links.push([HUB, surplusNode, netSurplus]);
    nodeMeta.set(surplusNode, { color: '#10b981' });
  }

  const nodes = [...nodeMeta.entries()].map(([id, meta]) => ({ id, ...meta }));
  return {
    links,
    nodes,
    hasFlow: links.length >= 2 && (totalIncome > 0 || totalExpense > 0),
  };
}

/**
 * Composição dos ativos (exclui dívidas) por tipo para o Donut de Patrimônio.
 */
export function buildWealthAllocation(snapshot) {
  const rows = snapshot?.rows || [];
  const groups = new Map();

  for (const row of rows) {
    if (row.kind === 'divida' || row.value == null || Number(row.value) <= 0) continue;
    const current = groups.get(row.kind) || {
      kind: row.kind,
      name: WEALTH_KINDS[row.kind] || row.kind,
      value: 0,
      count: 0,
    };
    current.value = round2(current.value + Number(row.value));
    current.count += 1;
    groups.set(row.kind, current);
  }

  const items = [...groups.values()].sort((a, b) => b.value - a.value);
  const totalAssets = round2(items.reduce((sum, item) => sum + item.value, 0));
  const debts = round2(Number(snapshot?.debts || 0));

  return {
    items: items.map((item) => ({
      ...item,
      share: totalAssets > 0 ? round2((item.value / totalAssets) * 100) : 0,
    })),
    totalAssets,
    debts,
    debtRatio: totalAssets > 0 ? round2((debts / totalAssets) * 100) : 0,
  };
}

/**
 * Comparativo de rentabilidade por unidade para a página Por Kitnet.
 */
export function buildKitnetComparison(result, sortBy = 'result') {
  const rows = (result?.kitnets || []).map((unit) => {
    const income = round2(unit.income);
    const expense = round2(unit.expense);
    const net = round2(unit.result);
    const marginPct = income > 0 ? round2((net / income) * 100) : (expense > 0 ? -100 : 0);
    return {
      id: unit.id,
      name: unit.name,
      income,
      expense,
      result: net,
      marginPct,
      isGeneral: false,
    };
  });

  if (sortBy === 'result') {
    rows.sort((a, b) => b.result - a.result || a.name.localeCompare(b.name, 'pt-BR', { numeric: true }));
  } else if (sortBy === 'income') {
    rows.sort((a, b) => b.income - a.income || a.name.localeCompare(b.name, 'pt-BR', { numeric: true }));
  } else {
    rows.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { numeric: true }));
  }

  if (result?.geral && (Number(result.geral.expense) > 0 || Number(result.geral.income) > 0)) {
    rows.push({
      id: 'geral',
      name: 'Custos Gerais',
      income: round2(result.geral.income),
      expense: round2(result.geral.expense),
      result: round2(result.geral.result),
      marginPct: null,
      isGeneral: true,
    });
  }

  return rows;
}

/**
 * Série Waterfall do Consolidado: contribuição líquida de cada segmento
 * fechando no Resultado Global.
 */
export function buildConsolidatedWaterfall(consolidation) {
  const segments = (consolidation?.segments || [])
    .filter((seg) => seg.income > 0 || seg.expense > 0 || seg.result !== 0)
    .map((seg) => ({
      name: seg.label,
      y: round2(seg.result),
      income: round2(seg.income),
      expense: round2(seg.expense),
      segmentKey: seg.key,
      count: seg.items?.length || 0,
    }));

  if (!segments.length) return [];

  return [
    ...segments,
    {
      name: 'Resultado global',
      isSum: true,
      income: round2(consolidation?.global?.income || 0),
      expense: round2(consolidation?.global?.expense || 0),
      segmentKey: '',
      count: segments.reduce((sum, seg) => sum + seg.count, 0),
    },
  ];
}

/**
 * Linha do tempo diária da Previsão: entradas do dia, saídas do dia e
 * saldo acumulado ao longo do mês, identificando o dia de menor folga.
 */
export function buildForecastTimeline(forecast, month) {
  const incomes = forecast?.incomes || [];
  const outgoings = forecast?.outgoings || [];
  if (!incomes.length && !outgoings.length) {
    return {
      days: [],
      lowestDay: null,
      peakDay: null,
      negativeDaysCount: 0,
    };
  }

  const [year, monthNum] = String(month || '').split('-').map(Number);
  const daysInMonth = year && monthNum ? new Date(year, monthNum, 0).getDate() : 31;

  const extractDay = (item) => {
    const itemMonth = String(item.date || '').slice(0, 7);
    // Itens atrasados rolados de meses anteriores entram no dia 1 do mês atual
    if (month && itemMonth && itemMonth < month) return 1;
    const rawDay = Number(String(item.date || '').slice(8, 10));
    if (!Number.isFinite(rawDay) || rawDay < 1) return 1;
    return Math.min(rawDay, daysInMonth);
  };

  const buckets = new Map();
  const ensureBucket = (day) => {
    if (!buckets.has(day)) {
      buckets.set(day, { day, label: `Dia ${String(day).padStart(2, '0')}`, inflow: 0, outflow: 0, inItems: [], outItems: [] });
    }
    return buckets.get(day);
  };

  for (const item of incomes) {
    const val = round2(item.value);
    if (val <= 0) continue;
    const bucket = ensureBucket(extractDay(item));
    bucket.inflow = round2(bucket.inflow + val);
    bucket.inItems.push(item.label);
  }

  for (const item of outgoings) {
    const val = round2(item.value);
    if (val <= 0) continue;
    const bucket = ensureBucket(extractDay(item));
    bucket.outflow = round2(bucket.outflow + val);
    bucket.outItems.push(item.label);
  }

  const sortedDays = [...buckets.values()].sort((a, b) => a.day - b.day);
  let running = 0;
  let lowestDay = null;
  let peakDay = null;
  let negativeDaysCount = 0;

  const days = sortedDays.map((bucket) => {
    const netDay = round2(bucket.inflow - bucket.outflow);
    running = round2(running + netDay);
    const point = { ...bucket, netDay, runningBalance: running };
    if (running < 0) negativeDaysCount += 1;
    if (!lowestDay || running < lowestDay.runningBalance) lowestDay = point;
    if (!peakDay || running > peakDay.runningBalance) peakDay = point;
    return point;
  });

  return { days, lowestDay, peakDay, negativeDaysCount };
}

/**
 * Agrupa receitas e despesas previstas por origem (aluguel, cartão, pessoal, kitnets...).
 */
export function buildForecastSourceBreakdown(forecast) {
  const aggregate = (rows = [], kind) => {
    const map = new Map();
    for (const row of rows) {
      const val = round2(row.value);
      if (val <= 0) continue;
      const rawSource = String(row.source || 'outros').trim();
      const label = rawSource.charAt(0).toUpperCase() + rawSource.slice(1);
      const current = map.get(label) || { name: label, value: 0, count: 0, kind };
      current.value = round2(current.value + val);
      current.count += 1;
      map.set(label, current);
    }
    return [...map.values()].sort((a, b) => b.value - a.value);
  };

  return {
    incomes: aggregate(forecast?.incomes, 'income'),
    outgoings: aggregate(forecast?.outgoings, 'expense'),
  };
}
