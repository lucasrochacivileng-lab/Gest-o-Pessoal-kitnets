# Especificações extraídas pelo Reversa — KitManager Pro (Residencial Rocha)

> Engenharia reversa executada em 2026-12-01 com o framework [Reversa](https://github.com/sandeco/reversa) (modo autônomo, nível **completo**, specs **por módulo**).
> Nenhum arquivo do app foi alterado: tudo está em `_reversa_sdd/` e `.reversa/`.
> Escala usada em todas as afirmações: 🟢 CONFIRMADO no código · 🟡 INFERIDO · 🔴 LACUNA (precisa de você).

## Por onde começar

1. **`questions.md`** — 10 perguntas que só você pode responder (2 são prioritárias).
2. **`confidence-report.md`** — confiança geral e recomendações.
3. **`domain.md`** — glossário e as 57 regras de negócio do sistema.
4. **`architecture.md`** — visão geral, integrações e 15 dívidas técnicas.

## Specs por módulo (contratos operacionais para agentes de IA)

| Módulo | O que cobre |
|--------|-------------|
| [`nucleo-dados/`](nucleo-dados/) | Repositório Supabase × localStorage, login, sincronização, backup, dinheiro e datas |
| [`imoveis-locacoes/`](imoveis-locacoes/) | Kitnets, locatários, Novo aluguel, rescisão com multa, PDFs, obra |
| [`recebiveis-pagamentos/`](recebiveis-pagamentos/) | Carnê, status, baixa idempotente com recibo, correção/estorno (+ `contracts.md` das RPCs) |
| [`despesas/`](despesas/) | Despesas por segmento, recorrentes, duplicidade, entrada guiada |
| [`cartoes/`](cartoes/) | Ciclo da fatura, importação com parcelas/estornos/dedupe, regras de classificação |
| [`caixa-entrada-financeira/`](caixa-entrada-financeira/) | Webhook MacroDroid, CSV Nubank, transferências internas, confirmação (+ `contracts.md`) |
| [`receitas-financas-pessoais/`](receitas-financas-pessoais/) | Salário, perícias, projetos, receitas do mês |
| [`relatorios-indicadores/`](relatorios-indicadores/) | Ledger único, Meu mês, consolidado, por kitnet, categorias, previsão, extrato, caixa, dashboard |
| [`notificacoes/`](notificacoes/) | Pendências derivadas do cadastro, WhatsApp |
| [`patrimonio/`](patrimonio/) | Bens, dívidas e posições imutáveis |

Cada pasta tem `requirements.md` (o quê), `design.md` (como) e `tasks.md` (passos para reimplementar, com arquivo de origem).

## Demais artefatos

| Artefato | Conteúdo |
|----------|----------|
| `inventory.md`, `dependencies.md` | Mapa do projeto (Scout) |
| `code-analysis.md`, `data-dictionary.md`, `flowcharts/` | Análise técnica por módulo (Arqueólogo) |
| `domain.md`, `state-machines.md`, `permissions.md`, `adrs/` | Regras, estados, papéis e 10 decisões retroativas (Detetive) |
| `architecture.md`, `c4-*.md`, `erd-complete.md` | Arquitetura (Arquiteto) |
| `database/` | Tabelas, triggers, RPCs e RLS do Supabase (Data Master) |
| `openapi/supabase-api.yaml` | RPCs e Edge Function em OpenAPI 3 |
| `user-stories/` | 14 histórias de usuário |
| `traceability/` | Matriz código×spec (99% dos arquivos) e matriz de impacto entre módulos |
| `confidence-report.md`, `questions.md`, `gaps.md` | Revisão final |

## Próximos passos sugeridos

- Responder `questions.md` e pedir para o Revisor processar as respostas.
- Usar `/reversa-forward` (ou pedir diretamente a um agente) para corrigir as lacunas P1 a partir destas specs.
