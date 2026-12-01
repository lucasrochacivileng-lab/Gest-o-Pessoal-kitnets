# Caixa de Entrada Financeira

## Visão Geral
Fila de movimentos bancários capturados automaticamente — notificações do celular via MacroDroid e extrato CSV do Nubank — para o proprietário revisar, classificar e confirmar. Só após a confirmação o movimento vira lançamento (`PersonalIncome` ou `BankMovement`). Exclusiva do ADMIN.

## Responsabilidades
- Receber notificações por webhook autenticado e interpretá-las por banco 🟢
- Evitar duplicatas e ruído (propaganda) 🟢
- Sugerir categoria/segmento e conta bancária 🟢
- Detectar transferências entre contas próprias 🟢
- Importar extrato CSV do Nubank para a mesma fila 🟢
- Confirmar, ignorar e desfazer pareamento 🟢

## Regras de Negócio
- RN-35 Bancos suportados por pacote Android: Nubank, Inter, Itaú, Caixa, Mercado Pago; outros são ignorados 🟢
- Notificação não financeira não é gravada; financeira não reconhecida é gravada como `unrecognized` para revisão 🟢
- RN-36 Duplicata = mesmo `sha256(pacote|título|texto|recebido_em)` 🟢
- Tipos: `purchase`, `pix_sent`, `pix_received`, `boleto_issued`, `internal_transfer` 🟢
- Sugestão de categoria no webhook: regra do usuário (ativa, menor prioridade; **ignora** a restrição de cartão) > 9 regras embutidas próprias da Edge Function (alimentação, mercado, combustível, farmácia, assinatura, material de construção ⇒ kitnets, energia, água, internet) > `outros/pessoal` 🟢
- Conta sugerida para Pix = conta ativa com `notification_provider` do banco e `is_primary_transaction_account` 🟢
- RN-37 Pix out + Pix in de bancos diferentes, mesmo valor, ±15 min, pendentes ⇒ par `internal_transfer` (saída é a primária) 🟢
- RN-38 CSV: estorno de Pix com mesmo identificador e soma zero cancela o original; "pagamento de fatura" e saídas para emissores de cartão (IBI, Bradescard, Santander, Itaú Unibanco Holding) são puladas; Aplicação/Resgate RDB ⇒ transferência com as duas contas em branco 🟢
- CSV: dedupe por `nubank_csv:<Identificador>`; horário fixado 12:00 −03:00 🟢
- RN-39 Só ADMIN confirma/ignora 🟢
- Confirmação: Pix exige conta; transferência exige origem ≠ destino, ambas ativas 🟢
- Mapeamento na confirmação: `purchase` ⇒ `card_transaction`/`revisado`, data = vencimento da fatura do cartão escolhido (ou data da compra); `pix_received` ⇒ `income`/`recebido`; `pix_sent` ⇒ `expense`/`pago`; `boleto_issued` ⇒ `expense`/`previsto` com vencimento 🟢
- Confirmar duas vezes devolve `already_confirmed` 🟢
- Item confirmado não pode ser ignorado 🟢
- Data do lançamento usa fuso `America/Sao_Paulo` 🟢

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | Webhook `POST /functions/v1/receive-notification` | Must | 401 sem token válido; 200 com `transaction_id` |
| RF-02 | Listar pendentes (pares de transferência mostrados uma vez) e não reconhecidas | Must | — |
| RF-03 | Confirmar com categoria, segmento, conta, cartão, vencimento | Must | Cria lançamento e marca `confirmed` |
| RF-04 | Confirmar transferência interna | Must | Cria `BankMovement transferencia` |
| RF-05 | Desfazer pareamento | Should | Volta a Pix comum |
| RF-06 | Ignorar movimento ou notificação não reconhecida | Must | — |
| RF-07 | Importar CSV Nubank escolhendo a conta | Should | Resumo: total, importadas, duplicadas, ignoradas |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência no código | Confiança |
|------|--------------------|---------------------|-----------|
| Segurança | Token do webhook verificado por hash SHA-256 (segredo não fica no código) | `index.ts:5,40-44` | 🟢 |
| Segurança | Edge Function usa `service_role` (ignora RLS) | `index.ts:62-66` | 🟢 |
| Segurança | Tabela `transactions` só ADMIN | RLS | 🟢 |
| Disponibilidade | Webhook idempotente por dedupe | `index.ts:78-97` | 🟢 |
| CORS | `*` para POST/OPTIONS | `index.ts:7-11` | 🟢 |

## Critérios de Aceitação

```gherkin
Dado um POST com token inválido
Quando chega ao webhook
Então a resposta é 401 unauthorized

Dado uma notificação "Compra aprovada R$ 45,90 RESTAURANTE BOM PRATO" do Nubank
Quando chega ao webhook
Então é criada uma transação pending tipo purchase de R$ 45,90 com categoria sugerida "alimentacao"

Dado um Pix enviado de R$ 500 no Itaú às 10:00 e um Pix recebido de R$ 500 no Nubank às 10:05
Quando o segundo chega
Então os dois viram uma transferência interna pendente

Dado uma compra pendente
Quando confirmo escolhendo o cartão Nubank (fecha 3, vence 10) para compra em 15/06
Então é criado PersonalIncome card_transaction com date 2026-07-10 e purchase_date 2026-06-15

Dado um CSV do Nubank reimportado com meses sobrepostos
Quando importo
Então as linhas já existentes contam como duplicadas e não são recriadas
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| RF-01, RF-02, RF-03, RF-04, RF-06 | Must | Captura de gastos/receitas |
| RF-05, RF-07 | Should | Correção e carga retroativa |

## Rastreabilidade de Código

| Arquivo | Função / Classe | Cobertura |
|---------|-----------------|-----------|
| `supabase/functions/receive-notification/index.ts` | webhook | 🟢 |
| `supabase/functions/receive-notification/nubank-parser.ts` | parser + sugestão | 🟢 |
| `src/services/financialInboxService.js` | lista/RPCs | 🟢 |
| `src/services/bankStatementImportService.js` | CSV | 🟢 |
| `src/pages/FinancialInbox.jsx` | tela | 🟡 |
| RPCs de confirmação/ignorar/transferência | banco | 🟢 |
