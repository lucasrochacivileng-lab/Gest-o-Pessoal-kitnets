import { describe, expect, it } from 'vitest';
import { buildMovementGroups } from './movementGroupsService.js';
import { buildFinancialLedger, spendingMethod } from './financialLedger.js';

describe('composição do mês em tópicos', () => {
  const ledger = buildFinancialLedger({
    payments: [{ id: 'p1', receivable_id: 'r1', payment_date: '2026-10-05', net_value: 800 }],
    personal: [
      { id: 'n1', type: 'card_transaction', status: 'pago', card_name: 'Nubank', date: '2026-10-13', description: 'Atacadao', value: 100.1 },
      { id: 'n2', type: 'card_transaction', status: 'revisar', card_name: 'Nubank', date: '2026-10-13', description: 'Farmacia', value: 50.2 },
      { id: 's1', type: 'card_transaction', status: 'pago', card_name: 'Santander', date: '2026-10-10', description: 'Solar 8/18', value: 1151.23 },
      { id: 'x1', type: 'expense', status: 'pago', date: '2026-10-15', description: 'Pix enviado - Fulano', value: 120 },
      { id: 'x2', type: 'expense', status: 'pago', date: '2026-10-14', description: 'Compra no debito - Banca de Frutas', value: 10 },
      { id: 't1', type: 'transfer', status: 'pago', date: '2026-10-16', description: 'Pix enviado - Familia', value: 9000 },
      { id: 'i1', type: 'income', status: 'recebido', date: '2026-10-30', description: 'Salário', value: 9000, segment: 'trabalho' },
    ],
    expenses: [{ id: 'e1', status: 'pago', date: '2026-10-09', description: 'Conta de água', payment_method: 'boleto', value: 90 }],
  });

  it('agrupa saídas por forma de pagamento, com o cartão aberto por banco', () => {
    const [saidas, entradas] = buildMovementGroups(ledger);

    expect(saidas).toMatchObject({ key: 'saida', total: 1521.53, count: 6 });
    const cartao = saidas.groups.find((group) => group.key === 'cartao');
    expect(cartao.total).toBe(1301.53);
    expect(cartao.children.map((child) => [child.label, child.total])).toEqual([['Santander', 1151.23], ['Nubank', 150.3]]);
    expect(saidas.groups.find((group) => group.key === 'pix').items.map((item) => item.sourceId)).toEqual(['x1']);
    expect(saidas.groups.find((group) => group.key === 'boleto').total).toBe(90);
    expect(saidas.groups.find((group) => group.key === 'debito').total).toBe(10);
    // Transferência nunca aparece como saída.
    expect(saidas.groups.flatMap((group) => group.items || group.children.flatMap((child) => child.items)).some((item) => item.sourceId === 't1')).toBe(false);

    expect(entradas.groups.map((group) => [group.label, group.total])).toEqual([['Salário e receitas pessoais', 9000], ['Aluguel', 800]]);
  });

  it('reconhece débito e Pix pela descrição do extrato', () => {
    expect(spendingMethod({ description: 'Compra no debito - Loja' })).toBe('debito');
    expect(spendingMethod({ description: 'Compra no débito - Loja', payment_method: 'pix' })).toBe('debito');
    expect(spendingMethod({ description: 'Transferência enviada pelo Pix - Fulano' })).toBe('pix');
    expect(spendingMethod({ payment_method: 'Cartão de débito' })).toBe('debito');
    expect(buildMovementGroups([])).toEqual([]);
  });
});
