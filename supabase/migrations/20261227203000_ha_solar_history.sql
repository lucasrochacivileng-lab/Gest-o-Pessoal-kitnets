-- Histórico diário de geração solar importado do inversor SAJ Elekeeper
-- (via estatísticas de longo prazo do Home Assistant), para os dias anteriores
-- ao início da coleta de 5 em 5 minutos em ha_samples (27/12/2026 às 16:41).
-- Só leitura no app, só para administrador.

create table if not exists public.ha_solar_history (
  dia date primary key,
  solar_kwh numeric(10,3) not null check (solar_kwh >= 0),
  origem text not null default 'elekeeper' check (origem in ('elekeeper', 'manual')),
  estimado boolean not null default false,
  observacao text,
  created_at timestamptz not null default now()
);

comment on table public.ha_solar_history is
  'Geração solar diária histórica (kWh) importada do SAJ Elekeeper para dias anteriores ou parciais antes da coleta contínua em ha_samples.';

alter table public.ha_solar_history enable row level security;

revoke all on table public.ha_solar_history from public, anon, authenticated;
grant select on table public.ha_solar_history to authenticated;
grant all on table public.ha_solar_history to service_role;

drop policy if exists ha_solar_history_admin_read on public.ha_solar_history;
create policy ha_solar_history_admin_read on public.ha_solar_history
  for select to authenticated using ((select public.is_admin()));

-- Combina o histórico solar diário (ha_solar_history) com as amostras ao vivo
-- (ha_samples). Em dias sem amostras ao vivo, rede_importada_kwh e
-- rede_exportada_kwh ficam nulos. Em dias de transição (presentes nas duas
-- tabelas, como 27/12/2026), soma a parcela anterior às amostras com a parcela
-- medida ao vivo.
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
), live as (
  select
    dia,
    greatest(solar_max - coalesce(case when dia_ant = dia - 1 then solar_ant end, solar_min), 0) as solar_kwh,
    greatest(imp_max - coalesce(case when dia_ant = dia - 1 then imp_ant end, imp_min), 0) as rede_importada_kwh,
    greatest(exp_max - coalesce(case when dia_ant = dia - 1 then exp_ant end, exp_min), 0) as rede_exportada_kwh,
    solar_pico_w,
    amostras,
    ultima_amostra
  from l
)
select
  coalesce(live.dia, hist.dia) as dia,
  coalesce(live.solar_kwh, 0) + coalesce(hist.solar_kwh, 0) as solar_kwh,
  live.rede_importada_kwh,
  live.rede_exportada_kwh,
  live.solar_pico_w,
  coalesce(live.amostras, 0) as amostras,
  live.ultima_amostra,
  case
    when live.dia is not null and hist.dia is not null then 'misto'
    when live.dia is not null then 'home_assistant'
    else hist.origem
  end as origem,
  coalesce(hist.estimado, false) as estimado
from live
full outer join public.ha_solar_history hist on hist.dia = live.dia;

comment on view public.ha_daily is
  'Solar e rede por dia (kWh), combinando amostras do Home Assistant e histórico solar do SAJ Elekeeper.';

revoke all on public.ha_daily from anon, authenticated;
grant select on public.ha_daily to authenticated;
