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
export function buildMes(dias = [], monthKey) {
  const doMes = dias.filter((d) => String(d.dia).startsWith(monthKey));
  if (!doMes.length) return null;
  const solar = soma(doMes, 'solar_kwh');
  const exportada = soma(doMes, 'rede_exportada_kwh');
  const importada = soma(doMes, 'rede_importada_kwh');
  return {
    dias: doMes.length,
    primeiro: doMes.map((d) => String(d.dia)).sort()[0],
    solar_kwh: solar,
    rede_exportada_kwh: exportada,
    rede_importada_kwh: importada,
    // Do que o solar gerou, quanto foi usado nas próprias kitnets.
    autoconsumo_pct: solar > 0 ? Math.round(Math.min(Math.max((solar - exportada) / solar, 0), 1) * 100) : null,
  };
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
