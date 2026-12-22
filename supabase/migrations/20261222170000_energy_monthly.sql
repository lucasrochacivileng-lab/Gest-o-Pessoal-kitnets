-- Consumo mensal de cada disjuntor vindo de outra fonte que não a gravação diária,
-- como os totais do app Smart Life de meses antes da ligação com a Tuya.
-- A tela Energia usa estes valores só nos meses sem leitura diária.
-- Só o administrador lê; os valores são gravados pelo banco (migração ou SQL do administrador).

create table public.energy_monthly (
  device_id text not null references public.energy_devices (device_id),
  competencia text not null check (competencia ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  consumo_kwh numeric(12,3) not null check (consumo_kwh >= 0),
  origem text not null default 'smart_life' check (origem in ('smart_life', 'manual')),
  estimado boolean not null default false,  -- valor calculado ou disjuntor deduzido, não lido direto
  observacao text,
  created_at timestamptz not null default now(),
  primary key (device_id, competencia)
);

alter table public.energy_monthly enable row level security;

create policy energy_monthly_admin_read on public.energy_monthly
  for select to authenticated using ((select public.is_admin()));

revoke all on table public.energy_monthly from public, anon, authenticated;
grant select on table public.energy_monthly to authenticated;
grant all on table public.energy_monthly to service_role;
