// Composição do mês em TÓPICOS: em vez de uma lista corrida, agrupa os
// lançamentos do ledger para responder "onde foi o dinheiro?" em níveis.
//
//   Saídas
//   ├── Cartão de crédito
//   │   ├── Nubank            (compras e parcelas da fatura)
//   │   └── Santander ...
//   ├── Pix
//   ├── Boleto
//   ├── Débito
//   └── Outros
//   Entradas
//   ├── Aluguel
//   ├── Salário / pessoal
//   └── Projetos, Perícias ...
//
// Puro (sem IO): recebe os itens do ledger já filtrados pela tela.
import { sumMoney } from './money.js';

export const SPENDING_GROUPS = [
  { key: 'cartao', label: 'Cartão de crédito' },
  { key: 'pix', label: 'Pix' },
  { key: 'boleto', label: 'Boleto' },
  { key: 'debito', label: 'Débito' },
  { key: 'outros', label: 'Outros' },
];

const INCOME_GROUP_LABELS = {
  Aluguel: 'Aluguel',
  'Lançamento pessoal': 'Salário e receitas pessoais',
  Projeto: 'Projetos',
  Perícia: 'Perícias',
};

const byDate = (a, b) => String(a.date || '').localeCompare(String(b.date || ''))
  || String(a.description || '').localeCompare(String(b.description || ''));

const summarize = (key, label, items) => ({
  key,
  label,
  total: sumMoney(items.map((item) => item.value)),
  count: items.length,
});

const groupBy = (items, keyOf) => items.reduce((map, item) => {
  const key = keyOf(item);
  if (!map.has(key)) map.set(key, []);
  map.get(key).push(item);
  return map;
}, new Map());

const byTotalDesc = (a, b) => b.total - a.total || a.label.localeCompare(b.label);

const buildSpending = (items) => {
  const byMethod = groupBy(items, (item) => (SPENDING_GROUPS.some((group) => group.key === item.paymentMethod) ? item.paymentMethod : 'outros'));

  return SPENDING_GROUPS
    .filter((group) => byMethod.has(group.key))
    .map((group) => {
      const groupItems = byMethod.get(group.key);
      if (group.key !== 'cartao') {
        return { ...summarize(group.key, group.label, groupItems), items: [...groupItems].sort(byDate) };
      }
      // Cartão abre por banco/cartão: é assim que a fatura chega.
      const children = [...groupBy(groupItems, (item) => item.cardName || 'Cartão sem nome')]
        .map(([cardName, cardItems]) => ({ ...summarize(`cartao:${cardName}`, cardName, cardItems), items: [...cardItems].sort(byDate) }))
        .sort(byTotalDesc);
      return { ...summarize(group.key, group.label, groupItems), children };
    })
    .sort(byTotalDesc);
};

const buildIncome = (items) => [...groupBy(items, (item) => item.source || 'Outras entradas')]
  .map(([source, sourceItems]) => ({
    ...summarize(`entrada:${source}`, INCOME_GROUP_LABELS[source] || source, sourceItems),
    items: [...sourceItems].sort(byDate),
  }))
  .sort(byTotalDesc);

/**
 * @param items itens do ledger (buildFinancialLedger), já recortados pela tela
 * @returns seções [{ key: 'saida'|'entrada', label, total, count, groups }]
 *          — cada grupo tem `items` (folhas) ou `children` (subtópicos com `items`).
 */
export function buildMovementGroups(items = []) {
  const spending = items.filter((item) => item.kind === 'saida');
  const income = items.filter((item) => item.kind === 'entrada');

  return [
    spending.length ? { ...summarize('saida', 'Saídas', spending), groups: buildSpending(spending) } : null,
    income.length ? { ...summarize('entrada', 'Entradas', income), groups: buildIncome(income) } : null,
  ].filter(Boolean);
}

export default buildMovementGroups;
