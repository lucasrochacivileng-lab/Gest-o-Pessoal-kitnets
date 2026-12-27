// Montagem das linhas a partir do que o Home Assistant manda. Sem dependências,
// para os testes rodarem no Node.

const ALERTAS = new Set(["cpu_quente", "disjuntor_indisponivel", "tensao_fora", "outro"]);
const ESTADOS = new Set(["disparou", "normalizou"]);
const CAMPOS_AMOSTRA = [
  "solar_w", "consumo_w", "rede_importada_w", "rede_exportada_w",
  "solar_total_kwh", "rede_importada_kwh", "rede_exportada_kwh", "cpu_temp_c",
] as const;

// O HA manda "unavailable" ou "unknown" quando o sensor não tem valor: vira null.
export function numero(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? Math.round(n * 1000) / 1000 : null;
}

export function quando(v: unknown, agora = Date.now()): string {
  const t = typeof v === "string" || typeof v === "number" ? Date.parse(String(v)) : NaN;
  // Hora do HA fora do razoável (relógio errado): usa a hora de chegada.
  if (!Number.isFinite(t) || Math.abs(t - agora) > 2 * 86400e3) return new Date(agora).toISOString();
  return new Date(t).toISOString();
}

const texto = (v: unknown, max = 200) =>
  v === null || v === undefined ? null : String(v).slice(0, max);

// deno-lint-ignore no-explicit-any
export function montarAmostra(body: any, agora = Date.now()) {
  const linha: Record<string, unknown> = { lido_em: quando(body.lido_em, agora) };
  // Arredonda para o minuto: reenvio do mesmo ciclo não duplica a linha.
  linha.lido_em = new Date(Math.floor(Date.parse(String(linha.lido_em)) / 60e3) * 60e3).toISOString();
  for (const c of CAMPOS_AMOSTRA) linha[c] = numero(body[c]);
  return linha;
}

// deno-lint-ignore no-explicit-any
export function montarAlerta(body: any, agora = Date.now()) {
  const tipo = ALERTAS.has(body.alerta) ? body.alerta : "outro";
  return {
    ocorrido_em: quando(body.ocorrido_em, agora),
    tipo,
    estado: ESTADOS.has(body.estado) ? body.estado : "disparou",
    entidade: texto(body.entidade),
    nome: texto(body.nome),
    valor: numero(body.valor),
    unidade: texto(body.unidade, 20),
    mensagem: texto(body.mensagem, 500),
  };
}
