-- Dados que o Home Assistant das kitnets manda para o app: solar (SAJ),
-- rede calculada (disjuntores menos solar) e alertas.
-- Só leitura no app, só para administrador. Nada aqui envia comando aos disjuntores.
-- O HA chama a função home-assistant com o cabeçalho x-ha-key; a chave fica no
-- secrets.yaml do HA e aqui só fica o hash sha256 dela, no Vault
-- (segredo 'ha_ingest_key_sha256', gravado à parte, fora desta migration).

-- Amostras a cada 5 minutos.
create table if not exists public.ha_samples (
  id bigint generated always as identity primary key,
  lido_em timestamptz not null unique,
  solar_w numeric,
  consumo_w numeric,
  rede_importada_w numeric,
  rede_exportada_w numeric,
  solar_total_kwh numeric,
  rede_importada_kwh numeric,
  rede_exportada_kwh numeric,
  cpu_temp_c numeric,
  recebido_em timestamptz not null default now()
);

comment on table public.ha_samples is
  'Amostras de 5 em 5 minutos enviadas pelo Home Assistant: potência (W) e contadores acumulados (kWh).';

-- Alertas disparados (e normalizados) no Home Assistant.
create table if not exists public.ha_alerts (
  id bigint generated always as identity primary key,
  ocorrido_em timestamptz not null,
  tipo text not null check (tipo in ('cpu_quente', 'disjuntor_indisponivel', 'tensao_fora', 'outro')),
  estado text not null default 'disparou' check (estado in ('disparou', 'normalizou')),
  entidade text,
  nome text,
  valor numeric,
  unidade text,
  mensagem text,
  recebido_em timestamptz not null default now(),
  visto_em timestamptz
);

create index if not exists ha_alerts_ocorrido_em_idx on public.ha_alerts (ocorrido_em desc);

comment on table public.ha_alerts is
  'Alertas do Home Assistant: CPU quente, disjuntor indisponível e tensão fora de 200 a 240 V.';

-- Total por dia (horário de Brasília), pela diferença dos contadores acumulados.
-- Usa o último valor do dia anterior quando ele existe, para não perder o
-- intervalo da meia-noite. Contador que voltou para trás conta como zero.
create or replace view public.ha_daily with (security_invoker = true) as
with d as (
  select
    (lido_em at time zone 'America/Sao_Paulo')::date as dia,
    min(solar_total_kwh) as solar_min, max(solar_total_kwh) as solar_max,
    min(rede_importada_kwh) as imp_min, max(rede_importada_kwh) as imp_max,
    min(rede_exportada_kwh) as exp_min, max(rede_exportada_kwh) as exp_max,
    max(solar_w) as solar_pico_w,
    count(*) as amostras,
    max(lido_em) as ultima_amostra
  from public.ha_samples
  group by 1
), l as (
  select d.*,
    lag(dia) over w as dia_ant,
    lag(solar_max) over w as solar_ant,
    lag(imp_max) over w as imp_ant,
    lag(exp_max) over w as exp_ant
  from d
  window w as (order by dia)
)
select
  dia,
  greatest(solar_max - coalesce(case when dia_ant = dia - 1 then solar_ant end, solar_min), 0) as solar_kwh,
  greatest(imp_max - coalesce(case when dia_ant = dia - 1 then imp_ant end, imp_min), 0) as rede_importada_kwh,
  greatest(exp_max - coalesce(case when dia_ant = dia - 1 then exp_ant end, exp_min), 0) as rede_exportada_kwh,
  solar_pico_w,
  amostras,
  ultima_amostra
from l;

comment on view public.ha_daily is
  'Solar e rede por dia (kWh), calculados das amostras do Home Assistant. Um dia completo tem cerca de 288 amostras.';

-- Permissões: só administrador lê; o app só pode marcar alerta como visto.
alter table public.ha_samples enable row level security;
alter table public.ha_alerts enable row level security;

revoke all on public.ha_samples from anon, authenticated;
revoke all on public.ha_alerts from anon, authenticated;
revoke all on public.ha_daily from anon, authenticated;
grant select on public.ha_samples to authenticated;
grant select on public.ha_alerts to authenticated;
grant update (visto_em) on public.ha_alerts to authenticated;
grant select on public.ha_daily to authenticated;

drop policy if exists ha_samples_admin_read on public.ha_samples;
create policy ha_samples_admin_read on public.ha_samples
  for select to authenticated using ((select public.is_admin()));

drop policy if exists ha_alerts_admin_read on public.ha_alerts;
create policy ha_alerts_admin_read on public.ha_alerts
  for select to authenticated using ((select public.is_admin()));

drop policy if exists ha_alerts_admin_mark_seen on public.ha_alerts;
create policy ha_alerts_admin_mark_seen on public.ha_alerts
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Confere a chave do HA pelo hash. Só a função (service_role) pode chamar.
create or replace function public.ha_ingest_key_ok(p_key text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(length(p_key), 0) >= 32 and exists (
    select 1 from vault.decrypted_secrets
    where name = 'ha_ingest_key_sha256'
      and decrypted_secret = encode(extensions.digest(p_key, 'sha256'), 'hex')
  );
$$;

revoke execute on function public.ha_ingest_key_ok(text) from public, anon, authenticated;
grant execute on function public.ha_ingest_key_ok(text) to service_role;
