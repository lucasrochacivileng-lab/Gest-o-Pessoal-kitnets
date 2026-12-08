import { describe, it, expect } from 'vitest';
import { buildSummary, buildMovements, buildAccounts, buildCategories, parseMovementFilters, monthRange, currentMonth } from './museApiCore.js';

const personal = [
  { id: 'a', type: 'expense', value: 100, status: 'pago', category: 'mercado', date: '2026-11-03', description: 'Pratiko', bank_account_id: 'nu', notes: 'interno' },
  { id: 'b', type: 'card_transaction', value: 50.5, status: 'revisar', category: 'alimentacao', date: '2026-11-04', description: 'iFood', credit_card_id: 'c1' },
  { id: 'c', type: 'card_payment', value: 900, status: 'pago', category: 'pagamento_fatura', date: '2026-11-10' },
  { id: 'd', type: 'transfer', value: 3000, status: 'pago', category: 'transferencia', date: '2026-11-11' },
  { id: 'e', type: 'income', value: 7000, status: 'recebido', category: 'salário', segment: 'trabalho', date: '2026-11-30' },
  { id: 'f', type: 'expense', value: 999, status: 'pago', category: 'mercado', date: '2026-11-12', active: false },
  { id: 'g', type: 'expense', value: 20, status: 'pago', category: 'mercado', date: '2026-10-31' },
];
const payments = [{ id: 'p1', receivable_id: 'r1', paid_value: 900, payment_date: '2026-11-05', status: 'pago' }];
const accounts = [
  { id: 'nu', name: 'Nubank - Conta', type: 'conta_corrente', actual_balance: 10, balance_date: '2026-12-01' },
  { id: 'cx', name: 'Caixinha', type: 'investimento', cdi_percent: 120, actual_balance: 1000.1, balance_date: '2026-12-06' },
  { id: 'old', name: 'Antiga', type: 'investimento', actual_balance: 5, active: false },
];
const cards = [{ id: 'c1', name: 'Nubank' }];

describe('museApiCore', () => {
  it('resumo conta cartão como gasto e ignora fatura, transferência e inativos', () => {
    const r = buildSummary({ month: '2026-11', personal, payments, accounts });
    expect(r.saidas).toBe(150.5);
    expect(r.entradas).toBe(7900);
    expect(r.resultado).toBe(7749.5);
    expect(r.gastos_no_cartao).toBe(50.5);
    expect(r.maiores_categorias_de_gasto[0]).toEqual({ categoria: 'mercado', total: 100, quantidade: 1 });
    expect(r.por_area.find((s) => s.area === 'kitnets').entradas).toBe(900);
    expect(r.total_guardado_em_cofrinhos).toBe(1000.1);
  });

  it('lançamentos filtram por período e não expõem notas', () => {
    const filters = parseMovementFilters(new URLSearchParams('mes=2026-11'));
    const r = buildMovements({ personal, accounts, cards, filters });
    expect(r.total_encontrado).toBe(5);
    expect(r.lancamentos[0].id).toBe('e');
    expect(r.lancamentos.find((l) => l.id === 'a')).toMatchObject({ conta: 'Nubank - Conta', valor: 100 });
    expect(r.lancamentos.find((l) => l.id === 'b').cartao).toBe('Nubank');
    expect(JSON.stringify(r)).not.toContain('interno');
  });

  it('filtros: tipo, categoria, busca e limite máximo', () => {
    const f = parseMovementFilters(new URLSearchParams('de=2026-10-01&ate=2026-11-30&categoria=Mercado&limite=9999'));
    expect(f.limit).toBe(500);
    expect(buildMovements({ personal, filters: f }).lancamentos.map((l) => l.id)).toEqual(['a', 'g']);
    const s = parseMovementFilters(new URLSearchParams('mes=2026-11&busca=ifood&tipo=card_transaction'));
    expect(buildMovements({ personal, filters: s }).lancamentos.map((l) => l.id)).toEqual(['b']);
  });

  it('rejeita filtros inválidos', () => {
    expect(parseMovementFilters(new URLSearchParams('mes=2026-13')).error).toBe('mes_invalido');
    expect(parseMovementFilters(new URLSearchParams('de=ontem')).error).toBe('data_invalida');
    expect(parseMovementFilters(new URLSearchParams('tipo=delete')).error).toBe('tipo_invalido');
    expect(parseMovementFilters(new URLSearchParams('limite=0')).error).toBe('limite_invalido');
  });

  it('contas: só ativas, total guardado só de investimentos', () => {
    const r = buildAccounts({ accounts });
    expect(r.contas.map((c) => c.nome)).toEqual(['Caixinha', 'Nubank - Conta']);
    expect(r.total_guardado).toBe(1000.1);
  });

  it('categorias do mês', () => {
    const r = buildCategories({ month: '2026-11', personal, payments });
    expect(r.gastos.map((c) => c.categoria)).toEqual(['mercado', 'alimentacao']);
    expect(r.receitas.map((c) => c.categoria)).toContain('salário');
  });

  it('datas auxiliares', () => {
    expect(monthRange('2024-02')).toEqual({ from: '2024-02-01', to: '2024-02-29' });
    expect(currentMonth(new Date('2026-12-01T02:00:00Z'))).toBe('2026-11');
  });
});
