import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

// Leitura dos disjuntores Tuya. Nunca envia comando aos disjuntores.
// Secrets: TUYA_ACCESS_ID, TUYA_ACCESS_SECRET; opcional TUYA_BASE_URL (padrão: Western America).
// Dois modos:
//  - leitura ao vivo: só usuário com perfil ADMIN ativo (JWT do app);
//  - ?salvar=1: chamado pelo agendamento diário com o cabeçalho x-job-key
//    (chave gerada e guardada no Vault pela migration energy_daily_job);
//    soma os relatórios de consumo de hoje e dos 3 dias anteriores e grava em
//    energy_readings, para recuperar noites em que a gravação falhou;
//  - ?historico=1&dias=N: mesma chave; refaz os últimos N dias (até 60) com o
//    histórico de relatórios que a Tuya guarda.
// O disjuntor manda add_ele a cada 30 min com o gasto desde o último envio, então
// o consumo do dia é a soma desses envios.
// Publicar com verify_jwt = false: a função faz a própria autenticação nos dois modos.

const BASE_URL = Deno.env.get("TUYA_BASE_URL") ?? "https://openapi.tuyaus.com";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-job-key",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const enc = new TextEncoder();
const toHex = (buf: ArrayBuffer) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

async function sha256Hex(text: string) {
  return toHex(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}

async function hmacUpper(secret: string, text: string) {
  const key = await crypto.subtle.importKey(
    "raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  return toHex(await crypto.subtle.sign("HMAC", key, enc.encode(text))).toUpperCase();
}

// A Tuya assina a URL com os parâmetros em ordem alfabética.
function sortedPath(path: string) {
  const [base, query] = path.split("?");
  if (!query) return base;
  const parts = query.split("&").filter(Boolean).sort((a, b) => a.split("=")[0].localeCompare(b.split("=")[0]));
  return `${base}?${parts.join("&")}`;
}

async function tuyaRequest(rawPath: string, accessToken = "") {
  const path = sortedPath(rawPath);
  const clientId = Deno.env.get("TUYA_ACCESS_ID");
  const secret = Deno.env.get("TUYA_ACCESS_SECRET");
  if (!clientId || !secret) throw new Error("Faltam os secrets TUYA_ACCESS_ID e TUYA_ACCESS_SECRET");

  const t = Date.now().toString();
  const nonce = crypto.randomUUID();
  const stringToSign = ["GET", await sha256Hex(""), "", path].join("\n");
  const sign = await hmacUpper(secret, clientId + accessToken + t + nonce + stringToSign);

  const headers: Record<string, string> = {
    client_id: clientId, sign, t, nonce, sign_method: "HMAC-SHA256",
  };
  if (accessToken) headers.access_token = accessToken;

  const res = await fetch(BASE_URL + path, { headers });
  const json = await res.json();
  if (!json.success) throw new Error(`Tuya ${path}: ${json.code} ${json.msg}`);
  return json.result;
}

// Valores mais comuns dos disjuntores com medição. A escala pode variar por modelo,
// por isso o valor bruto também é devolvido.
function readMetrics(status: { code: string; value: unknown }[]) {
  const get = (c: string) => status.find((s) => s.code === c)?.value;
  const num = (v: unknown) => (typeof v === "number" ? v : undefined);
  return {
    ligado: get("switch") ?? get("switch_1"),
    energia_kwh: num(get("add_ele")) !== undefined ? num(get("add_ele"))! / 1000 : undefined, // escala 3 na Tuya (kWh)
    potencia_w: num(get("cur_power")) !== undefined ? num(get("cur_power"))! / 10 : undefined,
    tensao_v: num(get("cur_voltage")) !== undefined ? num(get("cur_voltage"))! / 10 : undefined,
    corrente_a: num(get("cur_current")) !== undefined ? num(get("cur_current"))! / 1000 : undefined,
  };
}

type Reading = ReturnType<typeof readMetrics> & {
  id: string; nome?: string; online?: boolean; bruto: { code: string; value: unknown }[];
};

// Palpite inicial do tipo de cada disjuntor pelo nome; o administrador corrige na tela.
function guessDevice(nome: string, kitnets: { id: string; name: string }[]) {
  const n = nome.toLowerCase();
  const m = n.match(/kitnet\s*0*(\d+)/);
  if (m) {
    const k = kitnets.find((r) => Number((r.name.match(/(\d+)/) ?? [])[1]) === Number(m[1]));
    return { tipo: "kitnet", kitnet_id: k?.id ?? null, mede_consumo: true };
  }
  if (n.includes("arandela")) return { tipo: "area_comum", kitnet_id: null, mede_consumo: false };
  if (n.includes("condom")) return { tipo: "area_comum", kitnet_id: null, mede_consumo: true };
  return { tipo: "outro", kitnet_id: null, mede_consumo: true };
}

// Dia em Brasília (UTC-3, sem horário de verão), como YYYY-MM-DD.
const diaSP = (ms: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(ms));
const inicioDiaSP = (dia: string) => Date.parse(`${dia}T00:00:00-03:00`);

// Cada envio de add_ele traz o consumo desde o envio anterior do disjuntor.
// O valor é dividido entre as meias horas que esse intervalo cruza, na
// proporção do tempo. Sem envio anterior (ou com intervalo maior), vale 30 min.
const MEIA_HORA = 30 * 60e3;
const MIN_ENVIOS_DIA = 40; // um dia inteiro tem cerca de 48 envios
function dividirPorMeiaHora(
  acc: Map<number, { kwh: number; envios: number }>, de: number, ate: number, kwh: number,
) {
  if (ate <= de) {
    const inicio = Math.floor((ate - 1) / MEIA_HORA) * MEIA_HORA;
    const m = acc.get(inicio) ?? { kwh: 0, envios: 0 };
    m.kwh += kwh; m.envios += 1; acc.set(inicio, m);
    return;
  }
  for (let inicio = Math.floor(de / MEIA_HORA) * MEIA_HORA; inicio < ate; inicio += MEIA_HORA) {
    const parte = (Math.min(ate, inicio + MEIA_HORA) - Math.max(de, inicio)) / (ate - de);
    if (parte <= 0) continue;
    const m = acc.get(inicio) ?? { kwh: 0, envios: 0 };
    m.kwh += kwh * parte; m.envios += 1; acc.set(inicio, m);
  }
}

// Todos os envios de add_ele de um disjuntor num intervalo, página por página.
async function reportLogs(accessToken: string, deviceId: string, start: number, end: number) {
  const logs: { event_time: number; value: string }[] = [];
  let rowKey = "";
  for (let i = 0; i < 300; i++) {
    const page = await tuyaRequest(
      `/v2.0/cloud/thing/${deviceId}/report-logs?codes=add_ele&start_time=${start}&end_time=${end}&size=100` +
        (rowKey ? `&last_row_key=${encodeURIComponent(rowKey)}` : ""),
      accessToken,
    );
    logs.push(...(page?.logs ?? []));
    if (!page?.has_more || !page?.last_row_key || page.last_row_key === rowKey) break;
    rowKey = page.last_row_key;
  }
  return logs;
}

// deno-lint-ignore no-explicit-any
async function saveDays(admin: any, accessToken: string, readings: Reading[], dias: number) {
  const agora = Date.now();
  const hoje = diaSP(agora);
  const primeiro = diaSP(inicioDiaSP(hoje) - dias * 86400e3);
  const start = inicioDiaSP(primeiro);

  const { data: kitnetRows } = await admin
    .from("records").select("id, data").eq("entity", "Kitnet").eq("active", true);
  const kitnets = (kitnetRows ?? []).map((r: { id: string; data: { name?: string } }) => ({
    id: r.id, name: String(r.data?.name ?? ""),
  }));

  // Disjuntor novo entra com um palpite; os já cadastrados não são alterados.
  const novos = readings.map((r) => ({ device_id: r.id, nome: r.nome ?? r.id, ...guessDevice(r.nome ?? "", kitnets) }));
  await admin.from("energy_devices").upsert(novos, { onConflict: "device_id", ignoreDuplicates: true });

  const { data: devices } = await admin.from("energy_devices").select("device_id, mede_consumo, ativo");
  const mede = new Map((devices ?? []).map((d: { device_id: string; mede_consumo: boolean; ativo: boolean }) =>
    [d.device_id, d.mede_consumo && d.ativo]));

  let gravados = 0;
  let meiasHoras = 0;
  let diaMaisAntigo: string | null = null;
  const erros: string[] = [];
  for (const r of readings) {
    if (!mede.get(r.id)) continue;
    let logs;
    try {
      logs = await reportLogs(accessToken, r.id, start, agora);
    } catch (e) {
      erros.push(`${r.nome}: ${e instanceof Error ? e.message : e}`);
      continue;
    }
    // O que já está gravado: um dia só é regravado se a Tuya devolver ao menos os
    // mesmos envios. Ela guarda cerca de 7 dias, e o mais antigo pode vir cortado.
    const { data: gravadas, error: erroGravadas } = await admin.from("energy_readings")
      .select("dia, bruto, potencia_w, tensao_v, corrente_a, online").eq("device_id", r.id).gte("dia", primeiro);
    if (erroGravadas) { erros.push(`${r.nome}: ${erroGravadas.message}`); continue; }
    // deno-lint-ignore no-explicit-any
    const jaGravado = new Map<string, any>((gravadas ?? []).map((g: any) => [String(g.dia), g]));
    const porDia = new Map<string, { kwh: number; envios: number }>();
    const porMeiaHora = new Map<number, { kwh: number; envios: number }>();
    let anterior: number | null = null;
    for (const l of [...logs].sort((a, b) => Number(a.event_time) - Number(b.event_time))) {
      const v = Number(l.value);
      const t = Number(l.event_time);
      if (!Number.isFinite(v) || v < 0 || !Number.isFinite(t)) continue;
      const d = diaSP(t);
      const acc = porDia.get(d) ?? { kwh: 0, envios: 0 };
      acc.kwh += v / 1000; // escala 3: o valor vem em milésimos de kWh
      acc.envios += 1;
      porDia.set(d, acc);
      const de = anterior !== null && t - anterior <= MEIA_HORA ? anterior : t - MEIA_HORA;
      dividirPorMeiaHora(porMeiaHora, de, t, v / 1000);
      anterior = t;
    }
    const podeGravar = (dia: string) =>
      (porDia.get(dia)?.envios ?? 0) >= Number(jaGravado.get(dia)?.bruto?.envios ?? 0);
    // Meias horas, para os horários de pico. Falha aqui não impede o consumo do dia.
    // Meias horas de antes do início da busca ficariam incompletas: não regrava.
    const meias = [...porMeiaHora.entries()].filter(([inicio]) => inicio >= start && podeGravar(diaSP(inicio))).map(([inicio, acc]) => ({
      device_id: r.id, inicio: new Date(inicio).toISOString(),
      consumo_kwh: Math.round(acc.kwh * 1000) / 1000, envios: acc.envios, lido_em: new Date().toISOString(),
    }));
    if (meias.length) {
      const { error: erroMeias } = await admin.from("energy_halfhours").upsert(meias, { onConflict: "device_id,inicio" });
      if (erroMeias) erros.push(`${r.nome} (meias horas): ${erroMeias.message}`);
      else meiasHoras += meias.length;
    }
    const linhas = [...porDia.entries()].filter(([dia]) => podeGravar(dia)).map(([dia, acc]) => {
      if (!diaMaisAntigo || dia < diaMaisAntigo) diaMaisAntigo = dia;
      const atual = dia === hoje;
      // Potência, tensão e corrente são do momento da leitura: nos dias passados, mantém as que já existem.
      const momento = atual ? r : jaGravado.get(dia);
      return {
        device_id: r.id, dia, consumo_kwh: Math.round(acc.kwh * 1000) / 1000, origem: "tuya_registros",
        contador_kwh: null,
        potencia_w: momento?.potencia_w ?? null,
        tensao_v: momento?.tensao_v ?? null,
        corrente_a: momento?.corrente_a ?? null,
        online: momento?.online ?? null,
        lido_em: new Date().toISOString(),
        bruto: { envios: acc.envios, dia_completo: !atual && acc.envios >= MIN_ENVIOS_DIA },
      };
    });
    if (!linhas.length) continue;
    const { error } = await admin.from("energy_readings").upsert(linhas, { onConflict: "device_id,dia" });
    if (error) erros.push(`${r.nome}: ${error.message}`);
    else gravados += linhas.length;
  }
  return { gravados, meias_horas: meiasHoras, desde: diaMaisAntigo, erros };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const reply = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    const url = new URL(req.url);
    const salvar = url.searchParams.get("salvar") === "1";
    const historico = url.searchParams.get("historico") === "1";
    const dias = historico ? Math.min(Math.max(Number(url.searchParams.get("dias")) || 30, 1), 60) : 3;
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    if (salvar || historico) {
      const key = req.headers.get("x-job-key") ?? "";
      const { data: ok } = await admin.rpc("energy_job_key_ok", { p_key: key });
      if (!key || ok !== true) return reply({ error: "Sem permissão" }, 403);
    } else {
      // Leitura ao vivo: só o administrador.
      const supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_ANON_KEY")!,
        { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } },
      );
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return reply({ error: "Não autenticado" }, 401);
      const { data: profile } = await supabase
        .from("profiles").select("role, active").eq("id", user.id).maybeSingle();
      if (!profile || profile.role !== "ADMIN" || profile.active === false) {
        return reply({ error: "Sem permissão" }, 403);
      }
    }

    const token = await tuyaRequest("/v1.0/token?grant_type=1");
    const accessToken: string = token.access_token;

    // Dispositivos do projeto na nuvem.
    const devices: { id: string; name?: string; customName?: string; isOnline?: boolean }[] = [];
    let lastId = "";
    for (let i = 0; i < 10; i++) {
      const q = `/v2.0/cloud/thing/device?page_size=20${lastId ? `&last_id=${lastId}` : ""}`;
      const page = await tuyaRequest(q, accessToken);
      const list = Array.isArray(page) ? page : (page?.list ?? []);
      devices.push(...list);
      if (list.length < 20) break;
      lastId = list[list.length - 1].id;
    }

    // Status em lotes de 20.
    const statusById = new Map<string, { code: string; value: unknown }[]>();
    for (let i = 0; i < devices.length; i += 20) {
      const ids = devices.slice(i, i + 20).map((d) => d.id).join(",");
      const result = await tuyaRequest(`/v1.0/iot-03/devices/status?device_ids=${ids}`, accessToken);
      for (const r of result ?? []) statusById.set(r.id, r.status ?? []);
    }

    const readings = devices.map((d) => {
      const status = statusById.get(d.id) ?? [];
      return {
        id: d.id,
        nome: d.customName || d.name,
        online: d.isOnline,
        ...readMetrics(status),
        bruto: status,
      };
    });

    if (!salvar && !historico) return reply({ lido_em: new Date().toISOString(), dispositivos: readings });

    const resultado = await saveDays(admin, accessToken, readings, dias);
    return reply({ lido_em: new Date().toISOString(), ...resultado });
  } catch (e) {
    return reply({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
