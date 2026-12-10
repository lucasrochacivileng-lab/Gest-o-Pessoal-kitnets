import { describe, expect, it } from 'vitest';
import { buildFinancialLedger, expenseCost, ledgerTotals } from './financialLedger.js';

describe('parcela de empréstimo no resultado', () => {
  it('conta só juros e taxas; a amortização do valor recebido não é custo', () => {
    expect(expenseCost({ value: 1273.42, amortization_value: 972.22 })).toBe(301.2);
    expect(expenseCost({ value: 90 })).toBe(90);
    expect(expenseCost({ value: 100, amortization_value: 150 })).toBe(0);
  });

  it('o ledger usa o custo, sem mexer no valor cheio da despesa', () => {
    const expense = { id: 'm1', status: 'pago', date: '2026-05-10', description: 'Mútua parcela 01/36', value: 1273.42, amortization_value: 972.22 };
    const items = buildFinancialLedger({ expenses: [expense] });
    expect(ledgerTotals(items).expense).toBe(301.2);
    expect(expense.value).toBe(1273.42);
  });
});
