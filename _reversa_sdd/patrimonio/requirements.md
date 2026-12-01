# Patrimônio

## Visão Geral
Registro de bens, investimentos, saldos e dívidas com posições datadas (valor e percentual de participação) para acompanhar o patrimônio líquido mês a mês. Exclusivo do ADMIN e com histórico imutável.

## Responsabilidades
- Cadastrar bens/dívidas 🟢
- Registrar posições (avaliações) com fonte e motivo 🟢
- Calcular patrimônio em uma data e histórico de 12 meses 🟢

## Regras de Negócio
- Tipos: `imovel`, `investimento`, `conta`, `bem`, `divida` 🟢
- Bem: nome obrigatório; início ISO ≤ hoje; tipo, início e ativo imutáveis após criado 🟢
- Posição: data entre início do bem e hoje; valor 0..1.000.000.000.000; participação (0, 100]; fonte e motivo obrigatórios 🟢
- RN-55 Posição é imutável — correção = nova posição 🟢
- Valor considerado = valor × participação / 100 (centavos) 🟢
- Na data D, usa a última posição ≤ D (desempate por `recorded_at` e id) 🟢
- Posição de mês anterior é sinalizada como "carregada" 🟢
- RN-56 Patrimônio líquido = ativos − dívidas, **só** se todos os bens têm posição válida; senão "Não apurado" 🟢
- Meses futuros não têm patrimônio 🟢
- RN-57 Só ADMIN 🟢

## Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de Aceite |
|----|-----------|-----------|-------------------|
| RF-01 | Cadastrar bem/dívida | Must | Validações acima |
| RF-02 | Registrar posição | Must | Banco recusa edição posterior |
| RF-03 | Patrimônio no fim do mês selecionado | Must | — |
| RF-04 | Histórico de 12 meses | Should | — |

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência no código | Confiança |
|------|--------------------|---------------------|-----------|
| Segurança | Policy restritiva só ADMIN | migration `20260929132757:1-5` | 🟢 |
| Integridade | Validação duplicada no cliente e em trigger | `wealthService.js`, `validate_wealth_record` | 🟢 |

## Critérios de Aceitação

```gherkin
Dado um apartamento com posição de R$ 500.000 e 50% de participação em 31/05
E um financiamento com posição de R$ 120.000 e 100% em 31/05
Quando consulto o patrimônio em 30/06
Então ativos = R$ 250.000, dívidas = R$ 120.000, líquido = R$ 130.000, ambas "carregadas"

Dado um bem sem nenhuma posição
Quando consulto o patrimônio
Então o líquido é "Não apurado"

Dado uma posição gravada
Quando tento editá-la
Então o banco recusa: "Registre uma nova posição para corrigir"
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|-----------|--------|---------------|
| RF-01..RF-03 | Must | Objetivo do módulo |
| RF-04 | Should | Tendência |

## Rastreabilidade de Código

| Arquivo | Função / Classe | Cobertura |
|---------|-----------------|-----------|
| `src/services/wealthService.js` | validações e cálculo | 🟢 |
| `src/pages/Wealth.jsx` | tela | 🟢 |
| migration `20260929132757_wealth_positions_security.sql` | policy + trigger | 🟢 |
| `supabase/tests/wealth_positions.sql` | pgTAP | 🟢 |
