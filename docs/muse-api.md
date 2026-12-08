# API somente leitura para assistentes (Muse / WhatsApp)

Edge Function `muse-api` no Supabase (`supabase/functions/muse-api`). Só leitura (GET); não existe rota de escrita.

Base: `https://<projeto>.supabase.co/functions/v1/muse-api`

Autenticação: cabeçalho `Authorization: Bearer <token>`. O código guarda apenas o SHA-256 do token
(`TOKEN_SHA256`). Para trocar o token: gere um novo, calcule o SHA-256, troque a constante e publique a função.
A service-role key do Supabase nunca sai da função.

| Rota | Parâmetros | Retorno |
|---|---|---|
| `/resumo` | `mes=AAAA-MM` (padrão: mês atual) | entradas, saídas, resultado, gastos no cartão, por área, maiores categorias, total em cofrinhos |
| `/lancamentos` | `mes=AAAA-MM` ou `de`/`ate` (AAAA-MM-DD); opcionais `tipo`, `categoria`, `busca`, `limite` (máx. 500) | lançamentos pessoais sem notas internas |
| `/contas` | — | contas e cofrinhos com saldo da última conferência |
| `/categorias` | `mes=AAAA-MM` | totais por categoria de gasto e de receita |

As regras são as mesmas dos painéis (`src/services/museApiCore.js` usa `buildFinancialLedger`):
compra no cartão é gasto; pagamento de fatura e transferências (inclusive família) não são.

Publicação: a função importa arquivos de `src/services`, então o deploy precisa incluir esses arquivos
(`supabase functions deploy muse-api --no-verify-jwt` resolve as importações relativas).
