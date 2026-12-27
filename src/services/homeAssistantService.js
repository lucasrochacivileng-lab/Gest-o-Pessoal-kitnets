// Contas da área "Solar e rede" da tela Energia, com os dados que o Home Assistant
// das kitnets manda a cada 5 minutos (tabelas ha_samples, ha_daily e ha_alerts).

export const AMOSTRA_MIN = 5;
// Sem amostra há mais que isso, o quadro avisa que o Home Assistant parou de mandar.
export const ATRASO_MAX_MIN = 20;

const n = (v) => (v === null || v === undefined || v === '' ? null : Number(v));
const soma = (lista, campo) => lista.reduce((s, d) => s + (n(d[campo]) || 0), 0);

// Situação de agora: última amostra e se ela ainda vale.
export function buildAgora(ultima, now = Date.now()) {
  if (!ultima) return null;
  const minutos = Math.max(0, Math.round((now - Date.parse(ultima.lido_em)) / 60000));
  const importada = n(ultima.rede_importada_w) || 0;
  const exportada = n(ultima.rede_exportada_w) || 0;
  let rede = 'equilibrio';
  if (exportada > 1) rede = 'mandando';
  else if (importada > 1) rede = 'puxando';
  return {
    lido_em: ultima.lido_em,
    minutos,
    atrasado: minutos > ATRASO_MAX_MIN,
    solar_w: n(ultima.solar_w),
    consumo_w: n(ultima.consumo_w),
    rede,
    rede_w: rede === 'mandando' ? exportada : importada,
    cpu_temp_c: n(ultima.cpu_temp_c),
  };
}

// Totais do mês a partir de ha_daily (uma linha por dia, horário de Brasília).
// Dias vindos só do histórico (Elekeeper) não têm rede medida (valores nulos).
export function buildMes(dias = [], monthKey) {
  const doMes = dias.filter((d) => String(d.dia).startsWith(monthKey));
  if (!doMes.length) return null;
  const solar = soma(doMes, 'solar_kwh');
  const comRede = doMes.filter((d) => n(d.rede_exportada_kwh) !== null || n(d.rede_importada_kwh) !== null);
  const temRede = comRede.length > 0;
  const redeCompleta = comRede.length === doMes.length && doMes.every((d) => d.origem !== 'misto');
  const exportada = temRede ? soma(comRede, 'rede_exportada_kwh') : null;
  const importada = temRede ? soma(comRede, 'rede_importada_kwh') : null;
  return {
    dias: doMes.length,
    primeiro: doMes.map((d) => String(d.dia)).sort()[0],
    dias_rede: comRede.length,
    primeiro_rede: temRede ? comRede.map((d) => String(d.dia)).sort()[0] : null,
    tem_historico: doMes.some((d) => d.origem === 'elekeeper' || d.origem === 'misto'),
    tem_estimado: doMes.some((d) => Boolean(d.estimado)),
    solar_kwh: solar,
    rede_exportada_kwh: exportada,
    rede_importada_kwh: importada,
    // Só calcula autoconsumo quando o mês inteiro tem geração e rede medidas juntas.
    autoconsumo_pct: redeCompleta && solar > 0
      ? Math.round(Math.min(Math.max((solar - exportada) / solar, 0), 1) * 100)
      : null,
  };
}

// Geração solar mês a mês no ano a partir de ha_daily.
export function buildSolarMensal(dias = [], year) {
  const prefixo = `${year}-`;
  const porMes = new Map();
  for (const d of dias) {
    const dia = String(d.dia || '');
    if (!dia.startsWith(prefixo)) continue;
    const mes = dia.slice(0, 7);
    const atual = porMes.get(mes) || { mes, solar_kwh: 0, dias: 0, estimado: false };
    atual.solar_kwh += n(d.solar_kwh) || 0;
    atual.dias += 1;
    if (d.estimado) atual.estimado = true;
    porMes.set(mes, atual);
  }
  const meses = [...porMes.values()].sort((a, b) => a.mes.localeCompare(b.mes));
  return {
    ano: String(year),
    meses,
    total_kwh: meses.reduce((s, m) => s + m.solar_kwh, 0),
  };
}

// Geração solar dia a dia no mês selecionado.
export function buildSolarDiario(dias = [], monthKey) {
  return dias
    .filter((d) => String(d.dia).startsWith(monthKey))
    .sort((a, b) => String(a.dia).localeCompare(String(b.dia)))
    .map((d) => ({
      dia: String(d.dia),
      solar_kwh: n(d.solar_kwh) || 0,
      estimado: Boolean(d.estimado),
      origem: d.origem || 'home_assistant',
    }));
}

// Compara geração solar mês a mês com o consumo total medido (kitnets + área comum).
// Só inclui o consumo de um mês quando pelo menos metade das kitnets tem leitura.
export function buildSolarVsConsumo(solarMensal, historico) {
  const solarPorMes = new Map((solarMensal?.meses || []).map((m) => [m.mes, m.solar_kwh]));
  const consumoPorMes = new Map();
  if (historico?.meses?.length && historico?.linhas?.length) {
    const kitnets = historico.linhas.filter((l) => l.tipo === 'kitnet');
    const minimo = Math.ceil(kitnets.length / 2);
    historico.meses.forEach((mes, i) => {
      const kitnetsComDado = kitnets.filter((l) => l.valores[i]).length;
      if (kitnetsComDado < minimo) return;
      const total = historico.linhas.reduce((s, l) => s + (n(l.valores[i]?.kwh) || 0), 0);
      consumoPorMes.set(mes, total);
    });
  }
  const meses = [...new Set([...solarPorMes.keys(), ...consumoPorMes.keys()])].sort();
  return meses.map((mes) => {
    const solar_kwh = solarPorMes.has(mes) ? solarPorMes.get(mes) : null;
    const consumo_kwh = consumoPorMes.has(mes) ? consumoPorMes.get(mes) : null;
    return {
      mes,
      solar_kwh,
      consumo_kwh,
      saldo_kwh: solar_kwh !== null && consumo_kwh !== null ? solar_kwh - consumo_kwh : null,
    };
  });
}

// Curva de hoje (potência a cada 5 min) para o gráfico.
export function buildCurvaHoje(amostras = []) {
  return [...amostras]
    .sort((a, b) => Date.parse(a.lido_em) - Date.parse(b.lido_em))
    .map((a) => ({ t: Date.parse(a.lido_em), solar: n(a.solar_w), consumo: n(a.consumo_w) }));
}

const chaveAlerta = (a) => `${a.tipo}|${a.entidade || a.nome || ''}`;

// Alertas abertos: o último evento de cada assunto ainda é "disparou".
export function buildAlertas(alertas = []) {
  const ordem = [...alertas].sort((a, b) => Date.parse(b.ocorrido_em) - Date.parse(a.ocorrido_em));
  const ultimoPorAssunto = new Map();
  for (const a of ordem) if (!ultimoPorAssunto.has(chaveAlerta(a))) ultimoPorAssunto.set(chaveAlerta(a), a);
  const abertos = [...ultimoPorAssunto.values()].filter((a) => a.estado === 'disparou');
  return {
    abertos,
    recentes: ordem.slice(0, 10),
    naoVistos: ordem.filter((a) => !a.visto_em).map((a) => a.id),
  };
}

export const TITULO_ALERTA = {
  cpu_quente: 'Servidor quente',
  disjuntor_indisponivel: 'Disjuntor sem comunicação',
  tensao_fora: 'Tensão fora de 200 a 240 V',
  outro: 'Aviso do Home Assistant',
};
