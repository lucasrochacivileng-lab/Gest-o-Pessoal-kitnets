import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { montarAlerta, montarAmostra } from "./logic.ts";

// Recebe os dados do Home Assistant das kitnets. Só grava; nunca manda comando
// para o HA nem para os disjuntores.
// O HA chama por POST, com o cabeçalho x-ha-key. A chave fica só no secrets.yaml
// do HA; aqui ela é conferida pelo hash guardado no Vault (ha_ingest_key_ok).
// Publicar com verify_jwt = false: a própria função confere a chave.
//
// Corpo:
//  { "tipo": "amostra", "lido_em": ISO, "solar_w", "consumo_w", "rede_importada_w",
//    "rede_exportada_w", "solar_total_kwh", "rede_importada_kwh", "rede_exportada_kwh",
//    "cpu_temp_c" }
//  { "tipo": "alerta", "ocorrido_em": ISO, "alerta": "cpu_quente" | "disjuntor_indisponivel"
//    | "tensao_fora" | "outro", "estado": "disparou" | "normalizou", "entidade", "nome",
//    "valor", "unidade", "mensagem" }

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return reply({ error: "Use POST" }, 405);
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const key = req.headers.get("x-ha-key") ?? "";
    const { data: ok } = await admin.rpc("ha_ingest_key_ok", { p_key: key });
    if (!key || ok !== true) return reply({ error: "Sem permissão" }, 403);

    const raw = await req.text();
    if (raw.length > 20000) return reply({ error: "Corpo grande demais" }, 413);
    const body = JSON.parse(raw);

    if (body?.tipo === "amostra") {
      const linha = montarAmostra(body);
      const { error } = await admin.from("ha_samples").upsert(linha, { onConflict: "lido_em" });
      if (error) return reply({ error: error.message }, 500);
      return reply({ ok: true, gravado: "amostra", lido_em: linha.lido_em });
    }
    if (body?.tipo === "alerta") {
      const linha = montarAlerta(body);
      const { error } = await admin.from("ha_alerts").insert(linha);
      if (error) return reply({ error: error.message }, 500);
      return reply({ ok: true, gravado: "alerta", tipo: linha.tipo, estado: linha.estado });
    }
    return reply({ error: "tipo deve ser amostra ou alerta" }, 400);
  } catch (e) {
    return reply({ error: e instanceof Error ? e.message : String(e) }, 400);
  }
});
