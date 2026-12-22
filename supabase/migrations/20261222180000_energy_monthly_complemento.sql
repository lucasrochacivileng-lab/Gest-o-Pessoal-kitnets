-- Total de outra fonte que cobre só o começo do mês, antes da gravação diária.
-- dias_cobertos nulo: o valor é o mês inteiro (vale só sem leitura diária no mês).
-- dias_cobertos = N: o valor cobre os dias 1 a N e soma com as leituras diárias.
alter table public.energy_monthly add column dias_cobertos integer
  check (dias_cobertos is null or dias_cobertos between 1 and 31);
