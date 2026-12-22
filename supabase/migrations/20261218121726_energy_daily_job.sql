-- Gravação diária das leituras de energia.
-- Precisa das extensões pg_cron e pg_net (Supabase Cron). Aplicar só depois que
-- a leitura da Tuya estiver funcionando e o administrador aprovar.
--
-- A chave que autoriza o agendamento a chamar a função é gerada aqui dentro do
-- banco e guardada no Vault: ninguém precisa copiar nem colar segredo.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'tuya_energy_job_key',
  'Chave do agendamento diário da função tuya-energy')
where not exists (select 1 from vault.secrets where name = 'tuya_energy_job_key');

-- A função tuya-energy (com service_role) confere a chave recebida por aqui.
create function public.energy_job_key_ok(p_key text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from vault.decrypted_secrets
    where name = 'tuya_energy_job_key' and decrypted_secret = p_key
  );
$$;
revoke execute on function public.energy_job_key_ok(text) from public, anon, authenticated;
grant execute on function public.energy_job_key_ok(text) to service_role;

-- Todo dia às 23:50 de Brasília (02:50 UTC).
select cron.schedule(
  'tuya-energy-diario',
  '50 2 * * *',
  $job$
  select net.http_post(
    url := 'https://ngtazecajkiescyxlqou.supabase.co/functions/v1/tuya-energy?salvar=1',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-job-key', (select decrypted_secret from vault.decrypted_secrets where name = 'tuya_energy_job_key')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  $job$
);
