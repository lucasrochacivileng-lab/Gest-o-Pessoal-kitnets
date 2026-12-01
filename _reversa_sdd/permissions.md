# Permissões — KitManager Pro

> Gerado pelo **Detetive** em 2026-12-01. Escala: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 LACUNA

## Papéis

| Papel | Origem | Como é atribuído | Conf. |
|-------|--------|------------------|-------|
| `anon` (visitante) | Supabase | sem login | 🟢 |
| `ADMIN` | enum `app_role` em `profiles.role` | RPC `admin_update_profile_access` (só ADMIN) | 🟢 |
| `KITNET_MANAGER` | idem (padrão de novos perfis) | idem | 🟢 |
| Perfil inativo | `profiles.active=false` (padrão!) ou `deleted_at` | `current_app_role()` devolve NULL ⇒ nenhum acesso | 🟢 |
| `service_role` | Edge Function | chave de serviço do Supabase | 🟢 |
| Modo local | sem Supabase | usuário fictício `local-user`, acesso total | 🟢 |

Novo usuário do Auth não ganha perfil automaticamente nem fica ativo — precisa de um ADMIN 🟡 (não há trigger `on auth.users insert` versionado).

## Matriz de acesso a dados

| Recurso | anon | KITNET_MANAGER | ADMIN | Evidência |
|---------|:----:|:--------------:|:-----:|-----------|
| `records` Kitnet, Tenant, Contract, Receivable, Payment, Expense, Document, Construction, Notification, NotificationEvent, BankAccount, BankMovement, ClassificationRule, ImportBatch | ✗ | CRUD (sem DELETE físico) | CRUD (sem DELETE físico) | policy `records_role_access`, trigger `protect_record_deletion` 🟢 |
| `records` PersonalIncome, CreditCard, Loan, ExpertReport, ComplementaryProject, Import | ✗ | ✗ | CRUD | `records_role_access` 🟢 |
| `records` WealthAsset, WealthValuation | ✗ | ✗ | CRUD (posição imutável) | policy restritiva `records_wealth_admin_only` 🟢 |
| `profiles` | ✗ | ler o próprio; editar `name`, `avatar_url` | ler todos; mudar papel/ativo via RPC | grants de coluna 🟢 |
| `notifications` (tabela) | ✗ | alertas com `target_entity <> 'financial_inbox'` | tudo | policy `notifications kitnet access` 🟢 |
| `transactions` | ✗ | ✗ | ler/atualizar; inserir via CSV | policy `transactions_admin_access` 🟢 |
| `audit_log` | ✗ | ✗ | só leitura | policy `audit_log_admin_read` 🟢 |
| Storage bucket `documents` | ✗ | 🔴 | 🔴 | policies de Storage **não versionadas** nas migrations |

## Matriz de operações (RPC)

| Operação | anon | KITNET_MANAGER | ADMIN | Evidência |
|----------|:----:|:--------------:|:-----:|-----------|
| `register_receivable_payment` | ✗ | ✓ | ✓ | `security invoker` + RLS 🟢 |
| `amend_receivable_payment` | ✗ | ✓ | ✓ | idem 🟢 |
| `terminate_rental_contract` | ✗ | ✓ | ✓ | idem 🟢 |
| `export_application_backup` / `restore_application_backup` | ✗ | ✗ | ✓ | checagem `is_admin()` 🟢 |
| `confirm_financial_inbox_transaction`, `confirm_internal_transfer`, `unpair_internal_transfer`, `ignore_financial_inbox_transaction` | ✗ | ✗ | ✓ | checagem `is_admin()` 🟢 |
| `admin_update_profile_access` | ✗ | ✗ | ✓ | 🟢 |
| `card_invoice_due_date`, `credit_card_display_name` | ✗ | ✓ (retorna NULL sem acesso ao cartão) | ✓ | 🟡 |
| Edge `receive-notification` | token Bearer (hash SHA-256 fixo no código) | — | — | 🟢 |

## Observações e riscos

| # | Observação | Conf. |
|---|------------|-------|
| P-01 | O front-end **não esconde** telas por papel: um KITNET_MANAGER veria telas financeiras vazias/erros (RLS filtra os dados). A Sidebar mostra sempre "Administrador" | 🟢 |
| P-02 | `Expense` e `BankAccount` ficam visíveis ao KITNET_MANAGER, inclusive despesas pessoais/perícias registradas como `Expense` com outro segmento | 🟢 (fato) / 🔴 (intencional?) |
| P-03 | `ImportBatch` não está na lista de exclusão (a lista cita `Import`) | 🟢 |
| P-04 | Policies do bucket `documents` não estão no repositório | 🔴 |
| P-05 | Rotação do token do webhook exige alterar o hash no código e redeploy da função | 🟢 |
| P-06 | A chave anon/publishable está embutida no bundle e no workflow — pública por design; a proteção real é login + RLS | 🟢 |
