# C4 — Nível 3: Componentes da SPA

> Arquiteto · 2026-12-01 · 🟢 salvo indicação

```mermaid
flowchart LR
  subgraph ui["Apresentação"]
    routes["AppRoutes + HubLayout"]
    entity["EntityPage (CRUD genérico)"]
    sidebar["Sidebar / Lançar"]
    pagesLoc["Kitnets · Locações · Documentos · Obra"]
    pagesFin["Receitas · Caixa de Entrada · Recebimentos · Despesas · Pagamentos · Extrato · Caixa · Pessoal"]
    pagesRep["Meu mês · Consolidado · Por kitnet · Categorias · Previsão · Exportar · Patrimônio · Operação"]
    pagesCfg["Cartões · Regras · Notificações · Configurações"]
  end

  subgraph domain["Domínio (services puros)"]
    contract["contractService"]
    receivable["receivableService"]
    ledger["financialLedger + classificadores"]
    reports["monthlyAnalysis · segmentConsolidation · kitnetResult · categoryReport · forecast · statement · cashReconciliation · dashboard"]
    cards["cardCycle · cardStatementImport · cardInvoice · cardBalance · classificationRule · notificationPurchaseMatch"]
    expenses["recurringExpense · duplicateCheck · paymentMethodFix · categoryCatalog"]
    income["recurringIncome · incomeInbox · extraIncome"]
    notif["notificationService · whatsappService"]
    wealth["wealthService"]
    inbox["financialInboxService · bankStatementImportService"]
    docs["rentalDocumentService"]
  end

  subgraph infra["Persistência / infraestrutura"]
    repo["repository (fachada)"]
    sbc["supabaseDataClient"]
    lc["localClient + financialMutations"]
    rts["realtimeSync / useEntitySync"]
    backup["remoteBackupService"]
    money["money · dateUtils"]
  end

  routes --> pagesLoc & pagesFin & pagesRep & pagesCfg
  pagesLoc --> contract & docs & entity
  pagesFin --> receivable & expenses & income & inbox & entity
  pagesRep --> reports & wealth
  pagesCfg --> cards & notif & backup
  reports --> ledger
  contract --> receivable
  notif --> receivable
  cards --> repo
  contract & receivable & expenses & income & notif & wealth & docs & entity --> repo
  repo --> sbc & lc
  sbc --> rts
  inbox -->|supabase direto| sbc
  domain --> money
```

| Componente | Responsabilidade | Conf. |
|------------|------------------|-------|
| `repository` | Única porta de escrita/leitura (exceto caixa de entrada e Storage, que usam o cliente Supabase direto) | 🟢 |
| `financialLedger` | Fonte única dos totais de resultado | 🟢 |
| `EntityPage` | Formulário/tabela declarativos, piso zero, duplicidade, campos condicionais | 🟢 |
| `notificationService` | Projeção de alertas a partir do cadastro | 🟢 |
| `cardStatementImportService` | Parser + projeção de parcelas + dedupe | 🟢 |
