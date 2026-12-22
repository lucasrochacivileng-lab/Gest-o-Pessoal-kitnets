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

// Um dia inteiro tem cerca de 48 envios do disjuntor (um a cada 30 min).
// Com menos de 40, o dia conta como parcial.
export const MIN_ENVIOS_DIA = 40;
const diaCompleto = (r) => {
  const envios = r.bruto?.envios;
  return envios === undefined || envios === null || Number(envios) >= MIN_ENVIOS_DIA;
};

const byName = (a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR', { numeric: true });

// Soma o consumo diário de cada disjuntor no mês (YYYY-MM).
// devices: linhas de energy_devices; readings: linhas de energy_readings.
// monthly: linhas de energy_monthly (total do mês vindo do app Smart Life). Só valem
// para o disjuntor que não tem nenhuma leitura diária no mês.
export function buildMonthlyConsumption({ devices = [], readings = [], kitnets = [], monthKey, monthly = [] }) {
  const kitnetName = new Map(kitnets.map((k) => [k.id, String(k.name || '').trim()]));
  const totalDays = daysInMonth(monthKey);
  const rows = devices
    .filter((d) => d.ativo !== false && d.mede_consumo !== false)
    .map((device) => {
      const own = readings.filter((r) => r.device_id === device.device_id && String(r.dia).startsWith(monthKey));
      const withValue = own.filter((r) => r.consumo_kwh !== null && r.consumo_kwh !== undefined);
      const doDisjuntor = monthly.filter((m) => m.device_id === device.device_id && m.competencia === monthKey);
      // Começo do mês (dias 1 a N) de outra fonte, somado às leituras diárias.
      const inicio = doDisjuntor.find((m) => m.dias_cobertos);
      const doMes = !withValue.length ? doDisjuntor.find((m) => !m.dias_cobertos) : null;
      const diario = withValue.reduce((sum, r) => sum + Number(r.consumo_kwh), 0);
      const completos = withValue.filter((r) => diaCompleto(r) && Number(String(r.dia).slice(8)) > (inicio?.dias_cobertos || 0)).length;
      const kwh = doMes ? Number(doMes.consumo_kwh) : diario + (inicio ? Number(inicio.consumo_kwh) : 0);
      return {
        device_id: device.device_id,
        nome: (device.kitnet_id && kitnetName.get(device.kitnet_id)) || device.nome,
        tipo: device.tipo,
        kitnet_id: device.kitnet_id || null,
        kwh: round(kwh, 3),
        dias_com_leitura: doMes ? totalDays : Math.min(totalDays, completos + (inicio ? inicio.dias_cobertos : 0)),
        dias_no_mes: totalDays,
        fonte: doMes ? 'mensal' : 'diaria',
        inicio_mensal: inicio ? inicio.dias_cobertos : 0,
        estimado: Boolean(doMes?.estimado || inicio?.estimado),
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
    // Parte do mês coberta pelo disjuntor com menos dias inteiros medidos.
    cobertura: rows.length ? Math.min(...rows.map((r) => r.dias_com_leitura)) / totalDays : 0,
    completo: rows.length > 0 && rows.every((r) => r.dias_com_leitura >= totalDays),
    mensal: rows.some((r) => r.fonte === 'mensal'),
    inicioMensal: Math.max(0, ...rows.map((r) => r.inicio_mensal)),
  };
}

// Consumo de cada disjuntor em cada mês do ano: total do mês (energy_monthly) ou
// soma das leituras diárias. Meses sem nenhum dado ficam de fora das colunas.
export function buildYearHistory({ devices = [], readings = [], monthly = [], kitnets = [], year }) {
  const meses = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`);
  const kitnetName = new Map(kitnets.map((k) => [k.id, String(k.name || '').trim()]));
  const linhas = devices
    .filter((d) => d.ativo !== false && d.mede_consumo !== false && (d.tipo === 'kitnet' || d.tipo === 'area_comum'))
    .map((d) => {
      const valores = meses.map((mes) => {
        const dia = readings.filter((r) => r.device_id === d.device_id && String(r.dia).startsWith(mes)
          && r.consumo_kwh !== null && r.consumo_kwh !== undefined);
        if (dia.length) {
          const inicio = monthly.find((x) => x.device_id === d.device_id && x.competencia === mes && x.dias_cobertos);
          const n = inicio ? inicio.dias_cobertos : 0;
          const total = dia.reduce((s, r) => s + Number(r.consumo_kwh), 0) + (inicio ? Number(inicio.consumo_kwh) : 0);
          const completos = dia.filter((r) => diaCompleto(r) && Number(String(r.dia).slice(8)) > n).length + n;
          return { kwh: round(total, 1), estimado: Boolean(inicio?.estimado), parcial: completos < daysInMonth(mes) };
        }
        const m = monthly.find((x) => x.device_id === d.device_id && x.competencia === mes && !x.dias_cobertos);
        return m ? { kwh: round(Number(m.consumo_kwh), 1), estimado: Boolean(m.estimado), parcial: false } : null;
      });
      return {
        device_id: d.device_id,
        tipo: d.tipo,
        nome: (d.kitnet_id && kitnetName.get(d.kitnet_id)) || d.nome,
        valores,
      };
    })
    .sort((a, b) => (a.tipo === 'kitnet' ? 0 : 1) - (b.tipo === 'kitnet' ? 0 : 1) || byName(a, b));
  const usados = meses.map((_, i) => linhas.some((l) => l.valores[i])).map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
  return {
    meses: usados.map((i) => meses[i]),
    linhas: linhas.map((l) => ({ ...l, valores: usados.map((i) => l.valores[i]) })),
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

// Abaixo desta cobertura do mês, conta ÷ kWh medido daria um custo por kWh falso.
export const COBERTURA_MINIMA = 0.9;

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
    // A conta é do mês inteiro: só dá para achar o custo do kWh com o mês quase todo medido.
    tarifaMedia: consumo.cobertura >= COBERTURA_MINIMA ? round(totalCents / 100 / totalKwh, 4) : null,
    kitnets,
    comum: { kwh: consumo.totais.comum, valor: comumRestante / 100 },
    outros: { kwh: consumo.totais.outros, valor: outrosCents / 100 },
    total: totalCents / 100,
  };
}

// Mês de consumo anotado na despesa ("Referencia 11/2025"), como YYYY-MM.
function referencia(expense) {
  const m = String(expense.notes || '').match(/refer[eê]ncia\s+(0[1-9]|1[0-2])\/(\d{4})/i);
  return m ? `${m[2]}-${m[1]}` : null;
}

// Sugestão do valor da conta a partir das despesas pagas de Energia das kitnets.
// Vale primeiro a referência anotada na despesa. Sem ela, a conta paga num mês
// normalmente cobra o consumo do mês anterior. Com mais de uma candidata não
// sugere nada: somar duas contas daria um valor errado.
export function suggestBillFromExpenses(expenses = [], monthKey) {
  const [y, m] = String(monthKey).split('-').map(Number);
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
  const isEnergy = (e) => ['energia', 'luz'].includes(String(e.category || '').trim().toLowerCase());
  const pagas = expenses.filter((e) => e.active !== false
    && isEnergy(e)
    && String(e.segment || 'kitnets') === 'kitnets'
    && String(e.status || '').toLowerCase() === 'pago');
  const daReferencia = pagas.filter((e) => referencia(e) === monthKey);
  const matches = daReferencia.length
    ? daReferencia
    : pagas.filter((e) => !referencia(e) && String(e.date || '').startsWith(next));
  if (matches.length !== 1) return null;
  return { mes: String(matches[0].date || next).slice(0, 7), valor: round(matches[0].value || 0, 2) };
}

// Valor digitado na tela: aceita "175,04", "1.234,56", "1.234", "175.04" e "R$ 175,04".
export function parseValor(text) {
  const t = String(text ?? '').replace(/R\$/i, '').trim();
  if (!t) return NaN;
  if (t.includes(',') || /^\d{1,3}(\.\d{3})+$/.test(t)) return Number(t.replace(/\./g, '').replace(',', '.'));
  return Number(t);
}

// Hora do dia em Brasília (UTC-3, sem horário de verão) e o dia, a partir de um instante.
const SP_OFFSET_MS = 3 * 3600e3;
const horaSP = (iso) => new Date(Date.parse(iso) - SP_OFFSET_MS).getUTCHours();
const diaSP = (iso) => new Date(Date.parse(iso) - SP_OFFSET_MS).toISOString().slice(0, 10);

// Horários de pico de cada kitnet: consumo médio em cada hora do dia, a partir
// das meias horas gravadas (energy_halfhours). A média é por dia com medição.
// Dias com menos de `minMeiasPorDia` meias horas ficam de fora: puxariam a média para baixo.
export function buildPeakHours({ devices = [], halfhours = [], kitnets = [], minMeiasPorDia = 1 }) {
  const porDia = new Map();
  const chave = (r) => `${r.device_id}|${diaSP(r.inicio)}`;
  halfhours.forEach((r) => porDia.set(chave(r), (porDia.get(chave(r)) || 0) + 1));
  const inteiras = halfhours.filter((r) => porDia.get(chave(r)) >= minMeiasPorDia);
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
      ...perfil(inteiras.filter((h) => h.device_id === d.device_id)),
    }))
    .sort(byName);
  const ids = new Set(linhas.map((l) => l.device_id));
  // Todas as kitnets juntas: soma das kitnets em cada hora, média pelos dias medidos.
  const todas = perfil(inteiras.filter((h) => ids.has(h.device_id)));
  return { kitnets: linhas, todas };
}

// Disjuntores sem a leitura de ontem. A gravação roda às 23:50, então o dia
// anterior já deveria estar completo; se falta, a gravação falhou.
export function missingYesterday({ devices = [], recent = [], now = Date.now() }) {
  const ontem = diaSP(new Date(now - 24 * 3600e3).toISOString());
  const lidos = new Set(recent.filter((r) => String(r.dia) === ontem && diaCompleto(r)).map((r) => r.device_id));
  const nomes = devices
    .filter((d) => d.ativo !== false && d.mede_consumo !== false && !lidos.has(d.device_id))
    .map((d) => d.nome);
  return { dia: ontem, nomes };
}

// Consumo de cada dia do mês: soma das kitnets, ou de um disjuntor só.
// Dia sem leitura vem com kwh null (não é zero).
export function buildDailySeries({ devices = [], readings = [], monthKey, deviceId = null }) {
  const alvo = devices.filter((d) => d.ativo !== false && d.mede_consumo !== false
    && (deviceId ? d.device_id === deviceId : d.tipo === 'kitnet'));
  const ids = new Set(alvo.map((d) => d.device_id));
  return Array.from({ length: daysInMonth(monthKey) }, (_, i) => {
    const dia = `${monthKey}-${String(i + 1).padStart(2, '0')}`;
    const doDia = readings.filter((r) => ids.has(r.device_id) && String(r.dia) === dia
      && r.consumo_kwh !== null && r.consumo_kwh !== undefined);
    return {
      dia,
      kwh: doDia.length ? round(doDia.reduce((s, r) => s + Number(r.consumo_kwh), 0), 3) : null,
      parcial: doDia.length > 0 && (doDia.length < ids.size || !doDia.every(diaCompleto)),
    };
  });
}

// Limites da situação de cada kitnet. São uma estimativa pelo consumo, não uma certeza.
export const PICO_FORTE_KWH = 0.2; // em meia hora: chuveiro, ferro, micro-ondas
const DIA_EM_USO_KWH = 2.3; // acima do que geladeira e aparelhos em espera gastam
const DIA_DESLIGADA_KWH = 0.3; // nem uma geladeira ligada

// Situação de cada kitnet pelos últimos 3 dias completos.
// fortes: meias horas recentes com consumo de PICO_FORTE_KWH ou mais.
export function buildSituacao({ devices = [], recent = [], fortes = [], now = Date.now() }) {
  const dias = [1, 2, 3].map((n) => diaSP(new Date(now - n * 24 * 3600e3).toISOString()));
  return new Map(devices.filter((d) => d.tipo === 'kitnet').map((d) => {
    const lidos = recent.filter((r) => r.device_id === d.device_id && dias.includes(String(r.dia))
      && diaCompleto(r) && r.consumo_kwh !== null && r.consumo_kwh !== undefined);
    if (!lidos.length) return [d.device_id, { status: 'sem_leitura', media: null }];
    const valores = lidos.map((r) => Number(r.consumo_kwh));
    const media = round(valores.reduce((s, v) => s + v, 0) / valores.length, 2);
    const pico = fortes.some((h) => h.device_id === d.device_id
      && Number(h.consumo_kwh) >= PICO_FORTE_KWH && dias.includes(diaSP(h.inicio)));
    let status = 'pouco_uso';
    if (pico || Math.max(...valores) >= DIA_EM_USO_KWH) status = 'em_uso';
    else if (media < DIA_DESLIGADA_KWH) status = 'desligada';
    return [d.device_id, { status, media }];
  }));
}

// Bomba do poço artesiano, no disjuntor da área comum: puxa cerca de 600 W
// ligada, contra uns 20 W do resto. Tempo e vezes são estimados pelo consumo.
const BOMBA_W = 600;
const BOMBA_LIGADA_W = 300; // acima disto, ao vivo, a bomba está ligada
const BOMBA_MEIA_HORA_KWH = 0.05; // meia hora em que a bomba ligou
export const bombaLigada = (potenciaW) => Number(potenciaW) >= BOMBA_LIGADA_W;

const mediana = (valores) => {
  const v = [...valores].sort((a, b) => a - b);
  if (!v.length) return 0;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
};

// Vezes e minutos que a bomba ligou em cada dia medido por inteiro.
// Meias horas seguidas contam como uma vez só, no dia em que começou.
export function buildBomba({ halfhours = [], minMeiasPorDia = MIN_ENVIOS_DIA }) {
  const meias = halfhours
    .filter((h) => h.consumo_kwh !== null && Number.isFinite(Number(h.consumo_kwh)))
    .map((h) => ({ ms: Date.parse(h.inicio), dia: diaSP(h.inicio), kwh: Number(h.consumo_kwh) }))
    .sort((a, b) => a.ms - b.ms);
  const base = mediana(meias.map((h) => h.kwh));
  const porDia = new Map();
  let anterior = null;
  for (const h of meias) {
    const d = porDia.get(h.dia) || { dia: h.dia, meias: 0, vezes: 0, kwh: 0, horarios: [] };
    d.meias += 1;
    // A folga de 0,01 kWh tira a variação normal das luzes.
    if (h.kwh > base + 0.01) d.kwh += h.kwh - base;
    const ligou = h.kwh >= BOMBA_MEIA_HORA_KWH;
    const continua = anterior?.ligou && h.ms - anterior.ms === 30 * 60e3;
    if (ligou && !continua) {
      d.vezes += 1;
      d.horarios.push(new Date(h.ms - SP_OFFSET_MS).toISOString().slice(11, 16));
    }
    porDia.set(h.dia, d);
    anterior = { ms: h.ms, ligou };
  }
  const potenciaKw = BOMBA_W / 1000 - base * 2;
  const dias = [...porDia.values()].filter((d) => d.meias >= minMeiasPorDia).map((d) => ({
    dia: d.dia,
    vezes: d.vezes,
    minutos: Math.round((d.kwh / potenciaKw) * 60),
    kwh: round(d.kwh, 3),
    horarios: d.horarios,
  }));

  // Aviso: o último dia passou de 1 hora e de 2 vezes o normal dos dias em que ela ligou.
  const ultimo = dias[dias.length - 1] || null;
  const comBomba = dias.slice(0, -1).filter((d) => d.vezes > 0);
  const normal = comBomba.length >= 5 ? Math.round(mediana(comBomba.map((d) => d.minutos))) : null;
  const alerta = Boolean(ultimo && normal && ultimo.minutos >= 60 && ultimo.minutos > normal * 2);
  return { dias, ultimo, normal, alerta };
}
