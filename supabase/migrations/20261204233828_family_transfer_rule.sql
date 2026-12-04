-- Regra de "conta da família / própria".
--
-- Pix para (ou de) contas que o usuário usa só para movimentar dinheiro — a
-- conta do pai, a da esposa — não é gasto nem receita: é dinheiro mudando de
-- lugar. Antes, todo Pix enviado entrava como 'expense' e inflava os gastos do
-- mês (ex.: R$ 12.000 para a conta do pai em julho).
--
-- As pessoas NÃO ficam no código: são registros ClassificationRule com
-- data.as_transfer = true, cadastrados na tela "Regras de classificação".
-- Este gatilho aplica a regra a TODO lançamento pessoal novo, venha de onde
-- vier (Caixa de Entrada, extrato importado, SQL ou tela), na mesma transação.
-- Só no INSERT: se o usuário editar depois e voltar para despesa, vale a edição.

create or replace function public.apply_family_transfer_rule()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  normalized text;
  matched_keyword text;
begin
  if current_setting('app.restore_scope', true) = 'restore' then return new; end if;
  if new.entity <> 'PersonalIncome' or coalesce(new.data->>'type', '') not in ('expense', 'income') then
    return new;
  end if;

  normalized := translate(lower(coalesce(new.data->>'description', '')),
    'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc');

  select btrim(r.data->>'keyword') into matched_keyword
  from public.records r
  where r.entity = 'ClassificationRule'
    and r.active
    and r.data->>'as_transfer' = 'true'
    and coalesce(r.data->>'enabled', 'true') <> 'false'
    and nullif(btrim(r.data->>'keyword'), '') is not null
    and position(translate(lower(btrim(r.data->>'keyword')), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc') in normalized) > 0
  order by case when r.data->>'priority' ~ '^-?[0-9]+(\.[0-9]+)?$' then (r.data->>'priority')::numeric else 0 end,
           r.data->>'keyword'
  limit 1;

  if matched_keyword is null then return new; end if;

  new.data := new.data || jsonb_build_object(
    'type', 'transfer',
    'original_type', new.data->>'type',
    'reclassified_reason', 'Regra de conta da família: ' || matched_keyword
  );
  return new;
end;
$$;

drop trigger if exists records_08_family_transfer on public.records;
create trigger records_08_family_transfer
  before insert on public.records
  for each row execute function public.apply_family_transfer_rule();

revoke execute on function public.apply_family_transfer_rule() from public, anon, authenticated;
