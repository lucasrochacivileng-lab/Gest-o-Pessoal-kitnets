# Imóveis e Locações

## Visão Geral
Cadastro das kitnets, dos locatários e dos contratos de aluguel. O fluxo "Novo aluguel" cria tudo de uma vez (locatário, contrato, ocupação e carnê de cobranças); a rescisão encerra o contrato, cancela cobranças futuras e pode lançar a multa proporcional. Guarda os PDFs da locação e o diário da obra.

## Responsabilidades
- Manter kitnets (`vaga`/`ocupada`/`manutencao`) e locatários (`ativo`/`inativo`) 🟢
- Criar locação com carnê completo 🟢
- Encerrar contrato com multa proporcional opcional 🟢
- Anexar/abrir PDFs da locação (contrato, vistoria, chaves, documento do locatário) 🟢
- Registrar serviços da obra (Construction) 🟢

## Regras de Negócio
- RN-01 Uma kitnet só pode ter um contrato `ativo` 🟢 (validado no app, não no banco 🟡)
- RN-02 Término ≥ início; validação antes de gravar qualquer coisa 🟢
- RN-05 `rent_value ≥ 0`; `due_day` 1..31 (padrão 10); `fine_months ≥ 0` (padrão 3) 🟢
- RN-03 Carnê = 1 recebível por mês da vigência (máx. 120), sem duplicar 🟢
- RN-06 Multa = `fine_months × aluguel × dias_restantes / dias_totais`, 2 casas 🟢
- RN-07 Lançar multa é opcional 🟢
- RN-08 Rescisão cancela recebíveis de competência após o mês da saída **sem pagamento** 🟢
- RN-09 Kitnet volta a `vaga` e locatário a `inativo` só se não tiverem outro contrato ativo 🟢
- RN-10 Rescisão repetida devolve o resultado anterior 🟢
- Documento: só PDF; ≤ 50 MB (nuvem) ou ≤ 3 MB (local); 1 por (contrato, tipo), substituível 🟢
- Documento exige contrato salvo 🟢
- Kitnet vaga não mostra o ex-locatário como atual 🟢
- Datas de saída válidas: ISO real e ≥ início do contrato 🟢

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | CRUD de kitnets com status e aluguel sugerido | Must | Kitnet criada aparece na lista |
| RF-02 | Novo aluguel (novo locatário ou existente) | Must | Contrato ativo + kitnet ocupada + N recebíveis |
| RF-03 | Bloquear segundo contrato ativo na kitnet | Must | Mensagem "Esta kitnet já tem um contrato ativo..." |
| RF-04 | Gerar carnê faltante para contrato existente | Should | Só competências sem recebível são criadas |
| RF-05 | Definir conta bancária padrão do contrato | Should | Recebíveis futuros herdam |
| RF-06 | Simular e executar rescisão com multa opcional | Must | Ver critérios |
| RF-07 | Anexar e abrir PDFs da locação | Should | URL assinada de 10 min |
| RF-08 | Deep link `/contratos/:id` marca notificação como aberta | Could | Evento `opened` |
| RF-09 | Registrar serviços de obra por kitnet ou geral | Could | Registro na lista de Obra |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência no código | Confiança |
|------|--------------------|---------------------|-----------|
| Segurança | PDFs abertos por URL assinada temporária (10 min) | `rentalDocumentService.js:53-58` | 🟢 |
| Consistência | Rescisão em transação única com `FOR UPDATE` | RPC `terminate_rental_contract` | 🟢 |
| Capacidade | PDF local ≤ 3 MB para não estourar o `localStorage` | `rentalDocumentService.js:6-10` | 🟢 |

## Critérios de Aceitação

```gherkin
Dado a Kitnet 03 vaga
Quando cadastro um novo aluguel de 01/07/2026 a 30/06/2027, R$ 800, vencimento dia 10
Então o contrato fica ativo, a Kitnet 03 fica ocupada
E existem 12 recebíveis pendentes de 2026-07 a 2027-06 vencendo no dia 10

Dado a Kitnet 03 com contrato ativo
Quando tento cadastrar outro aluguel para ela
Então nada é gravado e vejo "Esta kitnet já tem um contrato ativo"

Dado um contrato de 01/01/2026 a 31/12/2026, aluguel R$ 1.000, 3 aluguéis de multa
Quando registro saída em 02/07/2026 marcando "lançar multa"
Então a multa é 3000 × 182 / 364 = R$ 1.500,00 lançada como recebível vencendo em 02/07/2026
E os recebíveis de 2026-08 a 2026-12 sem pagamento ficam cancelados

Dado um contrato já encerrado
Quando executo a rescisão novamente
Então recebo o mesmo resultado e nada muda
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| RF-01, RF-02, RF-03, RF-06 | Must | Núcleo do negócio de locação |
| RF-04, RF-05, RF-07 | Should | Manutenção e documentação |
| RF-08, RF-09 | Could | Conveniência |

## Rastreabilidade de Código

| Arquivo | Função / Classe | Cobertura |
|---------|-----------------|-----------|
| `src/modules/contracts/services/contractService.js` | `createRental`, `terminateContract`, `calculateBreakFine`, `listCompetences`, `generateScheduleForContract` | 🟢 |
| `src/modules/contracts/pages/index.jsx` | tela Locações | 🟡 |
| `src/modules/kitnets/pages/index.jsx` | tela Kitnets | 🟡 |
| `src/services/rentalDocumentService.js` | documentos | 🟢 |
| `src/pages/ConstructionPage.jsx`, `src/pages/Documents.jsx` | CRUD | 🟢 |
| RPC `terminate_rental_contract` | rescisão | 🟢 |
