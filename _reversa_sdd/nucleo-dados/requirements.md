# Núcleo de Dados

## Visão Geral
Camada que dá a todas as telas uma interface única de persistência (listar, criar, atualizar, excluir logicamente e operações financeiras), escolhendo entre Supabase (nuvem, com login) e `localStorage` (modo local/testes). Inclui autenticação, sincronização entre dispositivos, backup/restauração e utilidades de dinheiro e data.

## Responsabilidades
- Selecionar o backend e expor `repository` com a mesma interface nos dois modos 🟢
- Autenticar por e-mail/senha quando em nuvem; abrir direto no modo local 🟢
- Notificar telas interessadas quando uma entidade muda (local ou remoto) 🟢
- Exportar e restaurar a base completa com anexos 🟢
- Converter dinheiro digitado em pt-BR/en-US e calcular "hoje" no fuso local 🟢

## Regras de Negócio
- Exclusão é sempre lógica (`active=false`); listagens nunca retornam inativos 🟢
- No Supabase, DELETE físico é recusado para usuários do app 🟢
- `update` mescla o JSON existente com o payload (merge raso) 🟢
- Dado local corrompido nunca é sobrescrito: é copiado para `@kitmanager/db.corrupted-<ts>` e a operação falha 🟢
- Cota do navegador estourada gera mensagem pedindo para remover anexos 🟢
- O reset da base só existe no modo local; em nuvem lança erro 🟢
- Restaurar backup exige exportar antes (revisão atual) e falha se a base mudou 🟢
- Backup só para ADMIN; não inclui usuários, senhas, preferências nem auditoria 🟢
- Dinheiro: o **último** separador (`,` ou `.`) é decimal; texto inválido vira 0 🟢
- "Hoje" e "mês atual" são calculados no fuso do dispositivo, nunca em UTC 🟢
- Campos numéricos de formulário não aceitam negativos, exceto os marcados `allowNegative` 🟢

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | Listar todos os registros ativos de uma entidade, paginando de 500 em 500 | Must | Com 1.234 registros, retorna 1.234 sem repetição |
| RF-02 | Criar registro com UUID e `active=true` | Must | Registro aparece no `list` seguinte |
| RF-03 | Atualizar mesclando campos | Must | Campos não enviados permanecem |
| RF-04 | Excluir logicamente | Must | Sai do `list`, continua no banco |
| RF-05 | Disparar recarga das telas que observam a entidade em até ~400 ms após mudança local ou remota | Must | Segunda aba reflete o pagamento sem F5 |
| RF-06 | Login e logout com Supabase Auth | Must | Sem sessão, mostra tela de login |
| RF-07 | Exportar backup v2 (records + caixa de entrada + PDFs em base64 + revisão) | Should | Arquivo JSON baixado com `revision` |
| RF-08 | Restaurar backup com verificação de revisão e PDFs | Should | Base mudou ⇒ recusa sem alterar nada |
| RF-09 | Converter `"1.234,56"`, `"1,234.56"`, `"1234.56"` para 1234.56 | Must | Testes de `money.test.js` |
| RF-10 | Formatar datas ISO para dd/mm/aaaa só na exibição | Must | Banco mantém ISO |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência no código | Confiança |
|------|--------------------|---------------------|-----------|
| Segurança | Toda leitura/escrita em nuvem passa por RLS com usuário autenticado | `supabaseClient.js`, `records_role_access` | 🟢 |
| Segurança | Chave anon pública por design; dados protegidos por login + RLS | `supabaseClient.js:3-5` | 🟢 |
| Disponibilidade | API assíncrona local usa microtarefa (não `setTimeout`) para não travar em aba de fundo | `localClient.js:6-10` | 🟢 |
| Desempenho | Recargas agrupadas por debounce de 400 ms | `realtimeSync.js:7` | 🟢 |
| Consistência | Updates genéricos são *last write wins* | `supabaseDataClient.js:97-123` | 🟢 |

## Critérios de Aceitação

```gherkin
Dado que o Supabase está configurado e o usuário não tem sessão
Quando abre o app
Então vê a tela de login e nenhuma tela de dados

Dado o modo local com JSON corrompido em '@kitmanager/db'
Quando qualquer tela lista dados
Então o conteúdo bruto é copiado para uma chave '.corrupted-<timestamp>'
E a operação falha com a mensagem "Os dados salvos neste navegador estao corrompidos..."

Dado um backup exportado há uma hora
E um pagamento registrado depois disso
Quando o administrador tenta restaurar esse backup
Então a restauração é recusada com "A base mudou desde a cópia de segurança"
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| RF-01..RF-04 | Must | Toda tela depende |
| RF-05 | Must | Uso em celular + computador |
| RF-06 | Must | Dados pessoais e financeiros |
| RF-07, RF-08 | Should | Recuperação de desastre |
| RF-09, RF-10 | Must | Valores e datas corretos |

## Rastreabilidade de Código

| Arquivo | Função / Classe | Cobertura |
|---------|-----------------|-----------|
| `src/repository/index.js` | `repository` | 🟢 |
| `src/services/supabaseDataClient.js` | `supabaseDataClient` | 🟢 |
| `src/services/localClient.js` | `localClient` | 🟢 |
| `src/services/realtimeSync.js` | `notifyEntity`, `subscribeToEntityChanges` | 🟢 |
| `src/services/remoteBackupService.js` | `exportRemoteBackup`, `importRemoteBackup` | 🟢 |
| `src/services/money.js`, `dateUtils.js` | utilitários | 🟢 |
| `src/app/providers/AuthProvider.jsx`, `src/app/App.jsx` | auth gate | 🟢 |
| `src/components/ui/EntityPage.jsx` | CRUD genérico | 🟡 |
| `src/pages/Settings.jsx` | preferências e backup | 🟡 |
