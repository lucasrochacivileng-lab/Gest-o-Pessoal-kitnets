# Imóveis e Locações, Tarefas de Implementação

## Pré-requisitos
- [ ] Núcleo de dados e módulo de recebíveis disponíveis
- [ ] Bucket `documents` no Storage

## Tarefas
- [ ] T-01, CRUD de Kitnet com status e cores
  - Origem no legado: `src/modules/kitnets/pages/index.jsx:20-180`
  - Critério de pronto: criar/editar/excluir logicamente
  - Confiança: 🟢
- [ ] T-02, `listCompetences` e `calculateBreakFine`
  - Origem no legado: `src/modules/contracts/services/contractService.js:18-63`
  - Critério de pronto: `contractService.test.js`
  - Confiança: 🟢
- [ ] T-03, `createRental` com validações antes de gravar
  - Origem no legado: `contractService.js:94-144`
  - Critério de pronto: bloqueio de 2º contrato ativo
  - Confiança: 🟢
- [ ] T-04, Rescisão (RPC + espelho local)
  - Origem no legado: migration `20260929132748:119-165`, `localClient.js:101-134`
  - Critério de pronto: teste pgTAP `financial_operations.sql`
  - Confiança: 🟢
- [ ] T-05, Documentos PDF da locação
  - Origem no legado: `src/services/rentalDocumentService.js`
  - Critério de pronto: `rentalDocumentService.test.js`
  - Confiança: 🟢
- [ ] T-06, Tela Locações (novo aluguel, carnê faltante, conta padrão, rescisão com simulação de multa, deep link)
  - Origem no legado: `src/modules/contracts/pages/index.jsx`
  - Critério de pronto: fluxo ponta a ponta manual
  - Confiança: 🟡
- [ ] T-07, Obra e Documentos avulsos (EntityPage)
  - Origem no legado: `src/pages/ConstructionPage.jsx`, `src/pages/Documents.jsx`
  - Critério de pronto: CRUD
  - Confiança: 🟢

## Tarefas de Teste
- [ ] TT-01, Novo aluguel gera 12 recebíveis
- [ ] TT-02, Rescisão com e sem multa; rescisão repetida
- [ ] TT-03, PDF > 3 MB recusado no modo local

## Ordem Sugerida
1. T-02 → T-03 → T-04 (regras)
2. T-01, T-06, T-05, T-07 (telas)

## Lacunas Pendentes (🔴)
- Como o reajuste anual deve ser aplicado (índice, arredondamento, comunicação ao locatário)
- Se a unicidade de contrato ativo deve virar constraint no banco
