begin;
set local role authenticated;
set local request.jwt.claims='{"sub":"d5781e1e-91cd-41bb-8219-2f6875533731","role":"authenticated"}';
insert into public.records(id,entity,data) values
('ftr-rule','ClassificationRule','{"id":"ftr-rule","keyword":"Fulano Família Teste","as_transfer":true,"enabled":true}'),
('ftr-off','ClassificationRule','{"id":"ftr-off","keyword":"Desligado Teste","as_transfer":true,"enabled":false}'),
('ftr-out','PersonalIncome','{"id":"ftr-out","type":"expense","status":"pago","value":500,"date":"2026-07-01","description":"Pix enviado - FULANO FAMILIA TESTE"}'),
('ftr-in','PersonalIncome','{"id":"ftr-in","type":"income","status":"recebido","value":300,"date":"2026-07-02","description":"Pix recebido - Fulano Família Teste"}'),
('ftr-other','PersonalIncome','{"id":"ftr-other","type":"expense","status":"pago","value":50,"date":"2026-07-03","description":"Pix enviado - Outra Pessoa"}'),
('ftr-disabled','PersonalIncome','{"id":"ftr-disabled","type":"expense","status":"pago","value":20,"date":"2026-07-03","description":"Pix enviado - Desligado Teste"}'),
('ftr-card','PersonalIncome','{"id":"ftr-card","type":"card_transaction","status":"pago","value":70,"date":"2026-07-03","description":"Fulano Familia Teste loja"}');
do $$ begin
  assert (select data->>'type' from public.records where id='ftr-out') = 'transfer', 'Pix enviado à família continuou como gasto';
  assert (select data->>'original_type' from public.records where id='ftr-out') = 'expense', 'Tipo original não foi guardado';
  assert (select data->>'type' from public.records where id='ftr-in') = 'transfer', 'Pix recebido da família continuou como receita';
  assert (select data->>'type' from public.records where id='ftr-other') = 'expense', 'Pix para terceiro virou transferência';
  assert (select data->>'type' from public.records where id='ftr-disabled') = 'expense', 'Regra desligada foi aplicada';
  assert (select data->>'type' from public.records where id='ftr-card') = 'card_transaction', 'Compra no cartão virou transferência';
  update public.records set data = data || '{"type":"expense"}' where id='ftr-out';
  assert (select data->>'type' from public.records where id='ftr-out') = 'expense', 'Edição manual foi sobrescrita pela regra';
end $$;
rollback;
