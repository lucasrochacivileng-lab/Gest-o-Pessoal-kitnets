// Contas da tela de Energia (consumo por kitnet e rateio da conta de luz).
// Funções puras, sem acesso a banco: recebem as linhas e devolvem os números.

const round = (value, digits) => {
  const f = 10 ** digits;
  return Math.round((Number(value) + Number.EPSILON) * f) / f;
};

export function daysInMonth(monthKey) {
  const [year, month] = String(monthKey).split('-').map(Number);
  return new Date(year, month, 0).getDate();
}

const byName = (a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR', { numeric: true });

// Soma o consumo diário de cada disjuntor no mês (YYYY-MM).
// devices: linhas de energy_devices; readings: linhas de energy_readings.
export function buildMonthlyConsumption({ devices = [], readings = [], kitnets = [], monthKey }) {
  const kitnetName = new Map(kitnets.map((k) => [k.id, String(k.name || '').trim()]));
  const totalDays = daysInMonth(monthKey);
  const rows = devices
    .filter((d) => d.ativo !== false && d.mede_consumo !== false)
    .map((device) => {
      const own = readings.filter((r) => r.device_id === device.device_id && String(r.dia).startsWith(monthKey));
      const withValue = own.filter((r) => r.consumo_kwh !== null && r.consumo_kwh !== undefined);
      const kwh = withValue.reduce((sum, r) => sum + Number(r.consumo_kwh), 0);
      return {
        device_id: device.device_id,
        nome: (device.kitnet_id && kitnetName.get(device.kitnet_id)) || device.nome,
        tipo: device.tipo,
        kitnet_id: device.kitnet_id || null,
        kwh: round(kwh, 3),
        dias_com_leitura: withValue.length,
        dias_no_mes: totalDays,
      };
    });

  const kitnetRows = rows.filter((r) => r.tipo === 'kitnet').sort(byName);
  const comum = rows.filter((r) => r.tipo === 'area_comum').sort(byName);
  const outros = rows.filter((r) => r.tipo !== 'kitnet' && r.tipo !== 'area_comum').sort(byName);
  const sum = (list) => round(list.reduce((s, r) => s + r.kwh, 0), 3);
  return {
    kitnets: kitnetRows,
    comum,
    outros,
    totais: { kitnets: sum(kitnetRows), comum: sum(comum), outros: sum(outros), geral: sum(rows) },
    completo: rows.length > 0 && rows.every((r) => r.dias_com_leitura >= totalDays),
  };
}

// Divide valores em centavos sem perder nem sobrar centavo: o resto vai para
// quem tem a maior fração (método do maior resto).
function splitCents(totalCents, weights) {
  const sumW = weights.reduce((s, w) => s + w, 0);
  if (sumW <= 0) return weights.map(() => 0);
  const raw = weights.map((w) => (totalCents * w) / sumW);
  const floors = raw.map(Math.floor);
  let rest = totalCents - floors.reduce((s, v) => s + v, 0);
  const order = raw.map((v, i) => [v - floors[i], i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; k < order.length && rest > 0; k++, rest--) floors[order[k][1]]++;
  return floors;
}

// Rateio da conta de luz pelo consumo medido.
// O valor da conta é dividido na proporção do kWh de cada disjuntor medido.
// area_comum = 'proprietario': a parte da área comum fica à parte, com o proprietário.
// area_comum = 'dividir': a parte da área comum é dividida igualmente entre as kitnets com consumo.
export function buildRateio({ consumo, valorConta, areaComum = 'proprietario' }) {
  const totalCents = Math.round(Number(valorConta || 0) * 100);
  const medidos = [...consumo.kitnets, ...consumo.comum, ...consumo.outros];
  const totalKwh = medidos.reduce((s, r) => s + r.kwh, 0);
  if (totalCents <= 0 || totalKwh <= 0) {
    return { tarifaMedia: null, kitnets: [], comum: { kwh: consumo.totais.comum, valor: 0 }, outros: { kwh: consumo.totais.outros, valor: 0 }, total: 0 };
  }

  const parts = splitCents(totalCents, medidos.map((r) => r.kwh));
  const nK = consumo.kitnets.length;
  const nC = consumo.comum.length;
  let kitnetCents = parts.slice(0, nK);
  const comumCents = parts.slice(nK, nK + nC).reduce((s, v) => s + v, 0);
  const outrosCents = parts.slice(nK + nC).reduce((s, v) => s + v, 0);

  let comumRestante = comumCents;
  if (areaComum === 'dividir') {
    const ativos = consumo.kitnets.map((r) => (r.kwh > 0 ? 1 : 0));
    const extra = splitCents(comumCents, ativos);
    kitnetCents = kitnetCents.map((c, i) => c + extra[i]);
    comumRestante = comumCents - extra.reduce((s, v) => s + v, 0);
  }

  const kitnets = consumo.kitnets.map((r, i) => ({
    ...r,
    percentual: round((r.kwh / totalKwh) * 100, 1),
    valor: kitnetCents[i] / 100,
  }));
  return {
    tarifaMedia: round(totalCents / 100 / totalKwh, 4),
    kitnets,
    comum: { kwh: consumo.totais.comum, valor: comumRestante / 100 },
    outros: { kwh: consumo.totais.outros, valor: outrosCents / 100 },
    total: totalCents / 100,
  };
}

// Sugestão do valor da conta a partir das despesas de Energia das kitnets.
// A conta paga num mês normalmente cobra o consumo do mês anterior, então
// para o consumo de YYYY-MM procura a despesa do mês seguinte.
export function suggestBillFromExpenses(expenses = [], monthKey) {
  const [y, m] = String(monthKey).split('-').map(Number);
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
  const isEnergy = (e) => ['energia', 'luz'].includes(String(e.category || '').trim().toLowerCase());
  const matches = expenses.filter((e) => e.active !== false
    && isEnergy(e)
    && String(e.segment || 'kitnets') === 'kitnets'
    && String(e.date || '').startsWith(next));
  if (!matches.length) return null;
  return { mes: next, valor: round(matches.reduce((s, e) => s + Number(e.value || 0), 0), 2) };
}

// Valor digitado na tela: aceita "175,04", "1.234,56" ou "175.04".
export function parseValor(text) {
  const t = String(text ?? '').trim();
  if (!t) return NaN;
  return Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
}

// Hora do dia em Brasília (UTC-3, sem horário de verão) e o dia, a partir de um instante.
const SP_OFFSET_MS = 3 * 3600e3;
const horaSP = (iso) => new Date(Date.parse(iso) - SP_OFFSET_MS).getUTCHours();
const diaSP = (iso) => new Date(Date.parse(iso) - SP_OFFSET_MS).toISOString().slice(0, 10);

// Horários de pico de cada kitnet: consumo médio em cada hora do dia, a partir
// das meias horas gravadas (energy_halfhours). A média é por dia com medição.
export function buildPeakHours({ devices = [], halfhours = [], kitnets = [] }) {
  const kitnetName = new Map(kitnets.map((k) => [k.id, String(k.name || '').trim()]));
  const perfil = (rows) => {
    const somas = Array(24).fill(0);
    const dias = new Set();
    for (const r of rows) {
      const v = Number(r.consumo_kwh);
      if (!Number.isFinite(v)) continue;
      somas[horaSP(r.inicio)] += v;
      dias.add(diaSP(r.inicio));
    }
    const n = dias.size;
    const horas = somas.map((s) => (n ? round(s / n, 3) : 0));
    let pico = null;
    horas.forEach((kwh, hora) => { if (kwh > 0 && (!pico || kwh > pico.kwh)) pico = { hora, kwh }; });
    return { horas, pico, dias: n };
  };

  const linhas = devices
    .filter((d) => d.tipo === 'kitnet' && d.ativo !== false && d.mede_consumo !== false)
    .map((d) => ({
      device_id: d.device_id,
      nome: (d.kitnet_id && kitnetName.get(d.kitnet_id)) || d.nome,
      ...perfil(halfhours.filter((h) => h.device_id === d.device_id)),
    }))
    .sort(byName);
  const ids = new Set(linhas.map((l) => l.device_id));
  // Todas as kitnets juntas: soma das kitnets em cada hora, média pelos dias medidos.
  const todas = perfil(halfhours.filter((h) => ids.has(h.device_id)));
  return { kitnets: linhas, todas };
}
