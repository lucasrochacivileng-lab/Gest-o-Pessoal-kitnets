import { test } from "node:test";
import assert from "node:assert/strict";
import { montarAlerta, montarAmostra, numero, quando } from "./logic.ts";

const agora = Date.parse("2026-12-27T15:02:41Z");

test("numero: estados do HA sem valor viram null", () => {
  assert.equal(numero("unavailable"), null);
  assert.equal(numero("unknown"), null);
  assert.equal(numero(""), null);
  assert.equal(numero("1234.5678"), 1234.568);
  assert.equal(numero("12,5"), 12.5);
});

test("quando: relógio fora do razoável usa a hora de chegada", () => {
  assert.equal(quando("1970-01-01T00:00:00Z", agora), new Date(agora).toISOString());
  assert.equal(quando("2026-12-27T15:00:00Z", agora), "2026-12-27T15:00:00.000Z");
});

test("montarAmostra arredonda para o minuto e ignora campos estranhos", () => {
  const a = montarAmostra({ lido_em: "2026-12-27T15:00:37Z", solar_w: "2100", extra: "x" }, agora);
  assert.equal(a.lido_em, "2026-12-27T15:00:00.000Z");
  assert.equal(a.solar_w, 2100);
  assert.equal(a.rede_importada_w, null);
  assert.equal("extra" in a, false);
});

test("montarAlerta limita tipo e estado", () => {
  const a = montarAlerta({ alerta: "apagar_tudo", estado: "x", valor: "251.3" }, agora);
  assert.equal(a.tipo, "outro");
  assert.equal(a.estado, "disparou");
  assert.equal(a.valor, 251.3);
});
