# Orientações para agentes neste repositório

## Dados financeiros — regras que não podem ser quebradas

- **Contas da família / próprias não são gasto nem receita.** O usuário usa contas de familiares (ex.: pai, esposa) para movimentar dinheiro. Pix enviado para ou recebido dessas pessoas é **transferência** (`type: 'transfer'`), nunca `expense` nem `income`.
  - As pessoas estão cadastradas como `ClassificationRule` com `as_transfer: true` (tela "Regras de classificação"). Não copie nomes para o código: o repositório pode ser público.
  - O banco já aplica a regra a todo `PersonalIncome` novo (trigger `records_08_family_transfer`, migration `20261204233828_family_transfer_rule.sql`). Ao lançar dados por SQL ou importação, confira a lista de regras antes e não force o tipo de volta para `expense`/`income`.
  - "Rendimentos" de uma conta da família (juros, CDB) continuam sendo receita.
  - Exceção: o repasse mensal da esposa para a parcela do lote (~R$ 1.500–1.900, categoria `Lote/financiamento`) é **receita**, porque a parcela do lote sai como despesa. Nem todo mês tem repasse; confirme com o usuário antes de marcar um Pix novo dela como receita. O repasse sai de conta própria dela (Itaú/Nubank). O Mercado Pago em nome dela é movimentado pelo usuário (recebe aluguéis das kitnets): o que sai de lá é **transferência**, nunca receita.
- **Compras de cartão importadas contam direto** como gasto (sem etapa de revisão). Pagamento de fatura (`card_payment`) nunca é gasto.
- **Nunca apague** registros: use exclusão lógica (`active = false`) ou estorno.
- Toda alteração de banco vira migration em `supabase/migrations/` com a mesma versão registrada em produção (ver `supabase/migrations/README.md`).

## Verificação

```bash
npx vitest run
npm run build
```
