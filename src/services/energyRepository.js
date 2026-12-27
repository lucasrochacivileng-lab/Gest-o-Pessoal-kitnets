// Acesso aos dados de energia no Supabase. As tabelas são só do administrador
// (RLS); a leitura ao vivo passa pela função tuya-energy, que também confere o perfil.
// Os dados do Home Assistant chegam pela função home-assistant e ficam em ha_*.
import { supabase, isSupabaseEnabled } from './supabaseClient.js';

const nextMonth = (monthKey) => {
  const [y, m] = monthKey.split('-').map(Number);
  return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
};

function check({ data, error }, message) {
  if (error) throw new Error(message);
  return data;
}

export const energyRepository = {
  enabled: isSupabaseEnabled,

  async isAdmin() {
    if (!isSupabaseEnabled) return false;
    const { data, error } = await supabase.rpc('is_admin');
    return !error && data === true;
  },

  async devices() {
    return check(await supabase.from('energy_devices').select('*').order('nome'),
      'Não consegui ler os disjuntores. Confira se a migração de energia foi aplicada.');
  },

  async readings(monthKey) {
    return check(await supabase.from('energy_readings')
      .select('device_id, dia, consumo_kwh, origem, potencia_w, online, lido_em, bruto')
      .gte('dia', `${monthKey}-01`).lt('dia', nextMonth(monthKey)),
    'Não consegui ler o histórico de consumo.');
  },

  // Leituras dos últimos dias: aviso de falha na gravação e situação de cada kitnet.
  async recentReadings() {
    const desde = new Date(Date.now() - 4 * 86400e3).toISOString().slice(0, 10);
    return check(await supabase.from('energy_readings').select('device_id, dia, consumo_kwh, bruto').gte('dia', desde),
      'Não consegui conferir a gravação diária.');
  },

  // Só as meias horas de consumo forte dos últimos dias (poucas linhas).
  async recentPeaks(minKwh) {
    const desde = new Date(Date.now() - 4 * 86400e3).toISOString();
    return check(await supabase.from('energy_halfhours').select('device_id, inicio, consumo_kwh')
      .gte('inicio', desde).gte('consumo_kwh', minKwh),
    'Não consegui ler os picos recentes.');
  },

  // Meias horas dos últimos 14 dias de um disjuntor (no máximo 720 linhas).
  async deviceHalfhours(deviceId) {
    const desde = new Date(Date.now() - 15 * 86400e3).toISOString();
    return check(await supabase.from('energy_halfhours').select('inicio, consumo_kwh')
      .eq('device_id', deviceId).gte('inicio', desde).order('inicio'),
    'Não consegui ler o consumo da bomba.');
  },

  // Consumo por meia hora do mês (horário de Brasília), em páginas de 1000 linhas.
  async halfhours(monthKey) {
    const desde = `${monthKey}-01T00:00:00-03:00`;
    const ate = `${nextMonth(monthKey)}T00:00:00-03:00`;
    const linhas = [];
    for (let de = 0; de < 50000; de += 1000) {
      const pagina = check(await supabase.from('energy_halfhours')
        .select('device_id, inicio, consumo_kwh')
        .gte('inicio', desde).lt('inicio', ate)
        .order('device_id').order('inicio')
        .range(de, de + 999),
      'Não consegui ler o consumo por horário.');
      linhas.push(...pagina);
      if (pagina.length < 1000) break;
    }
    return linhas;
  },

  // Totais mensais de outra fonte (app Smart Life), para os meses sem leitura diária.
  async monthly(year) {
    return check(await supabase.from('energy_monthly')
      .select('device_id, competencia, consumo_kwh, origem, estimado, observacao, dias_cobertos')
      .gte('competencia', `${year}-01`).lte('competencia', `${year}-12`),
    'Não consegui ler o histórico mensal.');
  },

  // Leituras diárias do ano, em páginas de 1000 linhas.
  async readingsYear(year) {
    const linhas = [];
    for (let de = 0; de < 20000; de += 1000) {
      const pagina = check(await supabase.from('energy_readings')
        .select('device_id, dia, consumo_kwh, bruto')
        .gte('dia', `${year}-01-01`).lte('dia', `${year}-12-31`)
        .order('device_id').order('dia')
        .range(de, de + 999),
      'Não consegui ler o histórico do ano.');
      linhas.push(...pagina);
      if (pagina.length < 1000) break;
    }
    return linhas;
  },

  async bill(monthKey) {
    return check(await supabase.from('energy_bills').select('*').eq('competencia', monthKey).maybeSingle(),
      'Não consegui ler a conta de luz salva.');
  },

  async saveBill({ competencia, valor_total, area_comum, observacao }) {
    return check(await supabase.from('energy_bills')
      .upsert({ competencia, valor_total, area_comum, observacao: observacao || null }, { onConflict: 'competencia' })
      .select().single(),
    'Não consegui salvar a conta de luz.');
  },

  async updateDevice(device_id, patch) {
    return check(await supabase.from('energy_devices').update(patch).eq('device_id', device_id).select().single(),
      'Não consegui salvar o disjuntor.');
  },

  // Dados do Home Assistant (solar, rede e alertas), gravados pela função home-assistant.
  async haUltima() {
    return check(await supabase.from('ha_samples')
      .select('lido_em, solar_w, consumo_w, rede_importada_w, rede_exportada_w, cpu_temp_c')
      .order('lido_em', { ascending: false }).limit(1).maybeSingle(),
    'Não consegui ler os dados do Home Assistant.');
  },

  // Amostras de hoje (horário de Brasília), no máximo 288.
  async haHoje() {
    const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
    return check(await supabase.from('ha_samples').select('lido_em, solar_w, consumo_w')
      .gte('lido_em', `${hoje}T00:00:00-03:00`).order('lido_em').limit(400),
    'Não consegui ler a curva de hoje.');
  },

  async haDias(monthKey) {
    return check(await supabase.from('ha_daily')
      .select('dia, solar_kwh, rede_importada_kwh, rede_exportada_kwh, solar_pico_w, amostras, origem, estimado')
      .gte('dia', `${monthKey}-01`).lt('dia', nextMonth(monthKey)).order('dia'),
    'Não consegui ler o solar do mês.');
  },

  async haDiasAno(year) {
    return check(await supabase.from('ha_daily')
      .select('dia, solar_kwh, rede_importada_kwh, rede_exportada_kwh, solar_pico_w, amostras, origem, estimado')
      .gte('dia', `${year}-01-01`).lte('dia', `${year}-12-31`).order('dia'),
    'Não consegui ler o histórico solar do ano.');
  },

  // Alertas dos últimos 30 dias.
  async haAlertas() {
    const desde = new Date(Date.now() - 30 * 86400e3).toISOString();
    return check(await supabase.from('ha_alerts')
      .select('id, ocorrido_em, tipo, estado, entidade, nome, valor, unidade, mensagem, visto_em')
      .gte('ocorrido_em', desde).order('ocorrido_em', { ascending: false }).limit(100),
    'Não consegui ler os alertas.');
  },

  async haMarcarVistos(ids) {
    if (!ids.length) return [];
    return check(await supabase.from('ha_alerts').update({ visto_em: new Date().toISOString() }).in('id', ids).select('id'),
      'Não consegui marcar os alertas como vistos.');
  },

  // Leitura ao vivo dos disjuntores (só leitura, nada é enviado a eles).
  async readNow() {
    const { data, error } = await supabase.functions.invoke('tuya-energy', { method: 'GET' });
    if (error) throw new Error('A Tuya não respondeu agora. Tente de novo em alguns minutos.');
    if (data?.error) throw new Error(data.error);
    return data;
  },
};

export default energyRepository;
