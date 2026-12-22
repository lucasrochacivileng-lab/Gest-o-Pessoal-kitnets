-- Consumo de cada disjuntor por meia hora, para os horários de pico da tela Energia.
-- Vem dos mesmos envios de add_ele que a Tuya guarda (cerca de 7 dias) e que a
-- gravação das 23:50 já busca; nenhuma chamada a mais à Tuya.
-- Só o administrador lê; quem grava é a função tuya-energy (service_role).

create table public.energy_halfhours (
  device_id text not null references public.energy_devices (device_id),
  inicio timestamptz not null,          -- começo da meia hora medida
  consumo_kwh numeric(10,3) not null check (consumo_kwh >= 0),
  envios integer not null default 1,
  lido_em timestamptz not null default now(),
  primary key (device_id, inicio)
);
create index energy_halfhours_inicio_idx on public.energy_halfhours (inicio);

alter table public.energy_halfhours enable row level security;

create policy energy_halfhours_admin_read on public.energy_halfhours
  for select to authenticated using ((select public.is_admin()));

revoke all on table public.energy_halfhours from public, anon, authenticated;
grant select on table public.energy_halfhours to authenticated;
grant all on table public.energy_halfhours to service_role;
