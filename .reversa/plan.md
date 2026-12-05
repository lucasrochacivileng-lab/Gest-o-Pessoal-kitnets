# Plano de Exploração — KitManager Pro (Residencial Rocha)

> Criado pelo Reversa em 2026-12-01 — execução em **modo autônomo** (`doc_level = completo`, `answer_mode = file`, specs por módulo).
> Marque cada tarefa com ✅ quando concluída.

---

## Fase 1: Reconhecimento 🔍

- [x] ✅ **Scout** — Mapeamento de estrutura de pastas e tecnologias
- [x] ✅ **Scout** — Análise de dependências e gerenciadores de pacotes
- [x] ✅ **Scout** — Identificação de entry points, CI/CD e configurações

## Decisão de organização das specs 🗂️

- [x] ✅ `granularity = module` (sugestão do Scout aceita automaticamente) — persistido em `.reversa/config.toml`

## Fase 2: Escavação 🏗️

- [x] ✅ **Arqueólogo** — Análise do módulo `nucleo-dados`
- [x] ✅ **Arqueólogo** — Análise do módulo `imoveis-locacoes`
- [x] ✅ **Arqueólogo** — Análise do módulo `recebiveis-pagamentos`
- [x] ✅ **Arqueólogo** — Análise do módulo `despesas`
- [x] ✅ **Arqueólogo** — Análise do módulo `cartoes`
- [x] ✅ **Arqueólogo** — Análise do módulo `caixa-entrada-financeira`
- [x] ✅ **Arqueólogo** — Análise do módulo `receitas-financas-pessoais`
- [x] ✅ **Arqueólogo** — Análise do módulo `relatorios-indicadores`
- [x] ✅ **Arqueólogo** — Análise do módulo `notificacoes`
- [x] ✅ **Arqueólogo** — Análise do módulo `patrimonio`

## Fase 3: Interpretação 🧠

- [x] ✅ **Detetive** — Arqueologia Git e ADRs retroativos
- [x] ✅ **Detetive** — Regras de negócio implícitas e máquinas de estado
- [x] ✅ **Detetive** — Matriz de permissões (RBAC/ACL)
- [x] ✅ **Arquiteto** — Diagramas C4 (Contexto, Containers, Componentes)
- [x] ✅ **Arquiteto** — ERD completo e integrações externas
- [x] ✅ **Arquiteto** — Spec Impact Matrix

## Fase 4: Geração 📝

- [x] ✅ **Redator** — Specs SDD por módulo (requirements/design/tasks)
- [x] ✅ **Redator** — OpenAPI (RPCs Supabase + Edge Function)
- [x] ✅ **Redator** — User Stories
- [x] ✅ **Redator** — Code/Spec Matrix

## Fase 5: Revisão ✅

- [x] ✅ **Revisor** — Revisão cruzada de specs (sem Codex disponível)
- [x] ✅ **Revisor** — Lacunas registradas em `questions.md` (answer_mode = file)
- [x] ✅ **Revisor** — Relatório de confiança final

---

## Agentes Independentes

- [x] ✅ **Data Master** — Análise completa do banco de dados (`_reversa_sdd/database/`)
- [ ] **Visor** — Análise de interface via screenshots (não executado: sem screenshots fornecidas)
- [ ] **Design System** — Extração de tokens de design (não incluído neste plano)

---

## Próximo passo

- Responder `_reversa_sdd/questions.md` e rodar `/reversa` para o Revisor processar as respostas.
- `/reversa-forward` para evoluir o sistema feature a feature a partir destas specs.
