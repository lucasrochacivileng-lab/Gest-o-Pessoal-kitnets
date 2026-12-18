-- O consumo do dia passa a vir da soma dos envios de consumo que a Tuya guarda
-- (relatórios de 30 em 30 minutos de cada disjuntor).
alter table public.energy_readings drop constraint energy_readings_origem_check;
alter table public.energy_readings add constraint energy_readings_origem_check
  check (origem in ('tuya_estatistica', 'contador', 'tuya_registros'));
