-- Medição de energia das kitnets (disjuntores Tuya).
-- Tudo aqui é só do administrador: nem gestor de locações nem anon leem.
-- As leituras são gravadas pela função tuya-energy (service_role), nunca pelo app.

-- 1. Disjuntores conhecidos e a qual kitnet cada um pertence.
create table public.energy_devices (
  device_id text primary key,
  nome text not null,
  tipo text not null default 'outro' check (tipo in ('kitnet', 'area_comum', 'outro')),
  kitnet_id text,                       -- id do registro Kitnet em public.records
  mede_consumo boolean not null default true,
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Uma linha por disjuntor por dia (horário de Brasília).
create table public.energy_readings (
  id bigint generated always as identity primary key,
  device_id text not null references public.energy_devices (device_id),
  dia date not null,
  consumo_kwh numeric(12,3) check (consumo_kwh is null or consumo_kwh >= 0),
  origem text not null default 'contador' check (origem in ('tuya_estatistica', 'contador')),
  contador_kwh numeric(12,3),           -- valor do add_ele no momento da leitura
  potencia_w numeric(10,1),
  tensao_v numeric(8,1),
  corrente_a numeric(8,3),
  online boolean,
  lido_em timestamptz not null default now(),
  bruto jsonb not null default '[]'::jsonb,
  unique (device_id, dia)
);
create index energy_readings_dia_idx on public.energy_readings (dia);

-- 3. Valor da conta de luz de cada mês de consumo, para o rateio.
create table public.energy_bills (
  competencia text primary key check (competencia ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  valor_total numeric(12,2) not null check (valor_total >= 0),
  kwh_conta numeric(12,3) check (kwh_conta is null or kwh_conta >= 0),
  area_comum text not null default 'proprietario' check (area_comum in ('proprietario', 'dividir')),
  observacao text,
  updated_by uuid default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger energy_devices_set_updated_at before update on public.energy_devices
  for each row execute function public.set_updated_at();
create trigger energy_bills_set_updated_at before update on public.energy_bills
  for each row execute function public.set_updated_at();

alter table public.energy_devices enable row level security;
alter table public.energy_readings enable row level security;
alter table public.energy_bills enable row level security;

create policy energy_devices_admin on public.energy_devices
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Leituras: o administrador só lê. Quem grava é a função, com service_role.
create policy energy_readings_admin_read on public.energy_readings
  for select to authenticated using ((select public.is_admin()));

create policy energy_bills_admin on public.energy_bills
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Sem delete para ninguém pelo app (regra do projeto: nada é apagado).
revoke all on table public.energy_devices, public.energy_readings, public.energy_bills from public, anon, authenticated;
grant select, insert, update on table public.energy_devices to authenticated;
grant select on table public.energy_readings to authenticated;
grant select, insert, update on table public.energy_bills to authenticated;
grant all on table public.energy_devices, public.energy_readings, public.energy_bills to service_role;
