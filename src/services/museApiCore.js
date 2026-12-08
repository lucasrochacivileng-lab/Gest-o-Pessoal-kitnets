// Núcleo da API somente leitura usada por assistentes externos (ex.: Muse no
// WhatsApp). Funções puras: a Edge Function `muse-api` busca os registros e
// chama estas funções. Mantém as mesmas regras dos painéis do app porque usa
// o mesmo livro-razão (buildFinancialLedger): cartão confirmado é gasto,
// fatura e transferências não são.
import { buildFinancialLedger, selectLedger, ledgerTotals } from './financialLedger.js';
import { movementDate } from './financialClassification.js';
import { fromCents, toCents, sumMoney } from './money.js';

export const MAX_LIMIT = 500;
const DEFAULT_LIMIT = 100;
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TYPES = new Set(['expense', 'income', 'transfer', 'card_transaction', 'card_payment']);

export const isValidMonth = (value) => MONTH_RE.test(String(value || ''));
export const isValidDate = (value) => DATE_RE.test(String(value || ''));

export const currentMonth = (now = new Date()) => {
  // Mês corrente no fuso de Brasília (UTC-3, sem horário de verão).
  const local = new Date(now.getTime() - 3 * 60 * 60 * 1000);
  return local.toISOString().slice(0, 7);
};

export const monthRange = (month) => {
  const [year, mon] = month.split('-').map(Number);
  const last = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  return { from: `${month}-01`, to: `${month}-${String(last).padStart(2, '0')}` };
};

const accountNameMap = (accounts = []) => new Map(accounts.map((row) => [row.id, row.name]));
const cardNameMap = (cards = []) => new Map(cards.map((row) => [row.id, row.name || row.nickname || '']));

const topBy = (items, key, limit = 10) => {
  const groups = new Map();
  items.forEach((row) => {
    const name = row[key] || 'sem_categoria';
    const current = groups.get(name) || { categoria: name, total: 0, quantidade: 0 };
    current.total = fromCents(toCents(current.total) + toCents(row.value));
    current.quantidade += 1;
    groups.set(name, current);
  });
  return [...groups.values()].sort((a, b) => b.total - a.total).slice(0, limit);
};

/** Saldos das contas e cofrinhos, como registrados na última conferência. */
export function buildAccounts({ accounts = [] } = {}) {
  const rows = accounts.filter((row) => row.active !== false).map((row) => ({
    id: row.id,
    nome: row.name,
    instituicao: row.institution || '',
    tipo: row.type || '',
    cdi_percentual: row.cdi_percent ?? null,
    saldo: row.actual_balance == null ? null : fromCents(toCents(row.actual_balance)),
    saldo_em: row.balance_date || null,
  })).sort((a, b) => a.nome.localeCompare(b.nome));
  const invest = rows.filter((row) => row.tipo === 'investimento' && row.saldo != null);
  return {
    contas: rows,
    total_guardado: sumMoney(invest.map((row) => row.saldo)),
    observacao: 'Saldos informados na última conferência (campo saldo_em). Cofrinhos em valor bruto; IR é descontado só no resgate.',
  };
}

/** Resumo do mês: entradas, saídas e resultado, por área e categoria. */
export function buildSummary({ month, payments = [], expenses = [], personal = [], projects = [], expertReports = [], accounts = [] }) {
  const ledger = selectLedger(buildFinancialLedger({ payments, expenses, personal, projects, expertReports }), { month });
  const totals = ledgerTotals(ledger);
  const segments = ['kitnets', 'projetos', 'pericias', 'trabalho', 'pessoal'].map((segment) => {
    const t = ledgerTotals(ledger.filter((row) => row.segment === segment));
    return { area: segment, entradas: t.income, saidas: t.expense, resultado: t.result };
  }).filter((row) => row.entradas || row.saidas);
  const out = ledger.filter((row) => row.kind === 'saida');
  return {
    mes: month,
    entradas: totals.income,
    saidas: totals.expense,
    resultado: totals.result,
    gastos_no_cartao: sumMoney(out.filter((row) => row.card).map((row) => row.value)),
    por_area: segments,
    maiores_categorias_de_gasto: topBy(out, 'category'),
    total_guardado_em_cofrinhos: buildAccounts({ accounts }).total_guardado,
    regras: 'Compras no cartão contam como gasto na data da compra; pagamento de fatura e transferências entre contas próprias/família não contam.',
  };
}

/** Valida e normaliza os filtros de /lancamentos. Devolve { error } se inválidos. */
export function parseMovementFilters(params) {
  const get = (key) => (params.get(key) || '').trim();
  const month = get('mes');
  let from = get('de');
  let to = get('ate');
  if (month) {
    if (!isValidMonth(month)) return { error: 'mes_invalido' };
    ({ from, to } = monthRange(month));
  }
  if (!from && !to) ({ from, to } = monthRange(currentMonth()));
  if ((from && !isValidDate(from)) || (to && !isValidDate(to))) return { error: 'data_invalida' };
  const type = get('tipo');
  if (type && !TYPES.has(type)) return { error: 'tipo_invalido' };
  const rawLimit = Number(get('limite') || DEFAULT_LIMIT);
  if (!Number.isInteger(rawLimit) || rawLimit < 1) return { error: 'limite_invalido' };
  return {
    from: from || '0000-01-01',
    to: to || '9999-12-31',
    type,
    category: get('categoria').toLowerCase(),
    search: get('busca').toLowerCase(),
    limit: Math.min(rawLimit, MAX_LIMIT),
  };
}

/** Lançamentos pessoais (conta, cartão, Pix) filtrados, sem notas internas. */
export function buildMovements({ personal = [], accounts = [], cards = [], filters }) {
  const accountNames = accountNameMap(accounts);
  const cardNames = cardNameMap(cards);
  const rows = personal
    .filter((row) => row.active !== false)
    .map((row) => ({ row, date: movementDate(row) }))
    .filter(({ row, date }) => date >= filters.from && date <= filters.to
      && (!filters.type || row.type === filters.type)
      && (!filters.category || String(row.category || '').toLowerCase() === filters.category)
      && (!filters.search || String(row.description || '').toLowerCase().includes(filters.search)))
    .sort((a, b) => b.date.localeCompare(a.date));
  return {
    de: filters.from,
    ate: filters.to,
    total_encontrado: rows.length,
    retornados: Math.min(rows.length, filters.limit),
    lancamentos: rows.slice(0, filters.limit).map(({ row, date }) => ({
      id: row.id,
      data: date,
      tipo: row.type,
      valor: fromCents(toCents(row.value)),
      categoria: row.category || 'sem_categoria',
      area: row.segment || row.context || 'pessoal',
      status: row.status || '',
      descricao: row.description || '',
      conta: accountNames.get(row.bank_account_id) || null,
      cartao: cardNames.get(row.credit_card_id) || row.card_name || null,
    })),
  };
}

/** Categorias usadas no período, com total gasto e recebido. */
export function buildCategories({ month, payments = [], expenses = [], personal = [], projects = [], expertReports = [] }) {
  const ledger = selectLedger(buildFinancialLedger({ payments, expenses, personal, projects, expertReports }), { month });
  return {
    mes: month,
    gastos: topBy(ledger.filter((row) => row.kind === 'saida'), 'category', 100),
    receitas: topBy(ledger.filter((row) => row.kind === 'entrada'), 'category', 100),
  };
}
