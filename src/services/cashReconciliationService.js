import { leavesBankAccount } from './personalMovementClassifier.js';
import { rentPaymentsOnly } from './paymentClassifier.js';

import { addMoney, fromCents, subtractMoney, sumMoney, toCents } from './money.js';

// Valores e saldos sempre em centavos (money.js).
const money = (value) => fromCents(toCents(value));

const confirmed = (row) => ['pago', 'recebido'].includes(row.status);
const withinWindow = (date, start, end) => Boolean(date) && date > start && (!end || date <= end);

const addDelta = (deltas, accountId, value) => {
  if (!accountId) return;
  deltas.set(accountId, addMoney(deltas.get(accountId) || 0, value));
};

export const buildCashReconciliation = ({
  accounts = [],
  bankMovements = [],
  payments = [],
  expenses = [],
  personal = [],
  projects = [],
  expertReports = [],
} = {}) => {
  const deltas = new Map();

  accounts.forEach((account) => deltas.set(account.id, 0));

  const apply = (accountId, date, value) => {
    const account = accounts.find((item) => item.id === accountId);
    if (!account || !withinWindow(date, account.opening_date, account.balance_date)) return;
    addDelta(deltas, accountId, value);
  };

  expenses.filter((row) => row.status === 'pago').forEach((row) => apply(row.bank_account_id, row.date, -money(row.value)));
  rentPaymentsOnly(payments).forEach((row) => apply(row.bank_account_id, row.payment_date, money(row.net_value ?? row.paid_value)));
  personal.filter(confirmed).forEach((row) => {
    if (row.type === 'income') apply(row.bank_account_id, row.date, money(row.value));
    // `leavesBankAccount` (não `isPersonalExpense`): comprar no cartão é gasto,
    // mas NÃO tira dinheiro da conta — quem tira é o pagamento da fatura
    // ('card_payment'). Antes, cada compra no cartão era descontada do saldo
    // do banco aqui, derrubando o saldo calculado e, quando o pagamento da
    // fatura fosse lançado, descontando a mesma compra duas vezes.
    if (leavesBankAccount(row)) apply(row.bank_account_id, row.date, -money(row.value));
  });
  projects.filter((row) => row.status === 'recebido').forEach((row) => apply(row.bank_account_id, row.received_date || row.expected_payment_date, money(row.value)));
  expertReports.filter((row) => row.status === 'recebido').forEach((row) => apply(row.bank_account_id, row.received_date || row.expected_payment_date, money(row.fee_value)));

  bankMovements.forEach((row) => {
    const value = money(row.value);
    if (row.type === 'transferencia') {
      apply(row.bank_account_id, row.date, -value);
      apply(row.destination_account_id, row.date, value);
      return;
    }
    apply(row.bank_account_id, row.date, ['entrada', 'ajuste_entrada'].includes(row.type) ? value : -value);
  });

  const rows = accounts.map((account) => {
    const openingBalance = money(account.opening_balance);
    const calculatedBalance = addMoney(openingBalance, deltas.get(account.id) || 0);
    const actualBalance = money(account.actual_balance);
    return {
      ...account,
      calculatedBalance,
      actualBalance,
      difference: subtractMoney(actualBalance, calculatedBalance),
    };
  });

  return {
    accounts: rows,
    calculatedTotal: sumMoney(rows.map((row) => row.calculatedBalance)),
    actualTotal: sumMoney(rows.map((row) => row.actualBalance)),
    differenceTotal: sumMoney(rows.map((row) => row.difference)),
  };
};

// Lançamentos que JÁ contariam pro saldo calculado (mesmos filtros de
// buildCashReconciliation) mas ficam de fora porque não têm bank_account_id
// — silenciosamente, sem aparecer em lugar nenhum. Isso alimenta um aviso na
// tela de Caixa pra achar o que falta vincular em vez de a diferença ficar
// sem explicação.
export const findUnlinkedTransactions = ({ payments = [], expenses = [], personal = [] } = {}) => {
  const items = [];

  expenses
    .filter((row) => row.status === 'pago' && !row.bank_account_id)
    .forEach((row) => items.push({ id: row.id, date: row.date, description: row.description || 'Despesa', value: money(row.value), source: 'Despesas' }));

  rentPaymentsOnly(payments)
    .filter((row) => !row.bank_account_id)
    .forEach((row) => items.push({ id: row.id, date: row.payment_date, description: 'Aluguel recebido', value: money(row.net_value ?? row.paid_value), source: 'Recebimentos' }));

  personal
    .filter((row) => confirmed(row) && !row.bank_account_id && (row.type === 'income' || leavesBankAccount(row)))
    .forEach((row) => items.push({ id: row.id, date: row.date, description: row.description || (row.type === 'income' ? 'Receita pessoal' : 'Despesa pessoal'), value: money(row.value), source: 'Finanças pessoais' }));

  return items;
};

export default buildCashReconciliation;
