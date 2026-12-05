import { describe, expect, it } from 'vitest';
import {
  calculateOutstandingValue,
  calculatePaymentNetValue,
  getReceivableStatus,
  receivableService,
} from './receivableService.js';
import { RECEIVABLE_FILTERS, RECEIVABLE_STATUS } from '../types/receivable.types.js';
import { repository } from '../../../repository/index.js';

describe('receivableService', () => {
  it('marks pending receivables as overdue when due date has passed', () => {
    const status = getReceivableStatus(
      { status: RECEIVABLE_STATUS.PENDING, due_date: '2026-07-01' },
      '2026-07-07',
    );

    expect(status).toBe(RECEIVABLE_STATUS.OVERDUE);
  });

  it('mantem o recebivel cancelado fora de vencido mesmo com a data passada', () => {
    // Mes vago/perdoado nao pode virar atraso so porque o vencimento passou.
    const status = getReceivableStatus(
      { status: RECEIVABLE_STATUS.CANCELLED, due_date: '2026-07-01' },
      '2026-09-21',
    );

    expect(status).toBe(RECEIVABLE_STATUS.CANCELLED);
  });

  it('normaliza status desconhecido para pendente, sem virar cancelado', () => {
    // Dados antigos gravaram 'previsto'/'nao alugada'; devem cair em pendente.
    expect(getReceivableStatus({ status: 'previsto', due_date: '2026-12-01' }, '2026-09-21'))
      .toBe(RECEIVABLE_STATUS.PENDING);
  });

  it('calculates net payment with discounts, fines and interest', () => {
    expect(calculatePaymentNetValue({ paid_value: 800, discount: 50, fine: 20, interest: 10 })).toBe(780);
  });

  it('calculates outstanding value using the amount already paid', () => {
    expect(calculateOutstandingValue({ expected_value: 800, paid_value: 300 })).toBe(500);
    expect(calculateOutstandingValue({ expected_value: 800, paid_value: 900 })).toBe(0);
  });

  it('filters receivables by contextual search text', () => {
    const receivables = [
      {
        id: 'r1',
        status: RECEIVABLE_STATUS.PENDING,
        due_date: '2026-07-10',
        competence: '2026-07',
        kitnet: { id: 'k1', name: 'Kitnet 01' },
        tenant: { id: 't1', name: 'Maria Souza' },
      },
    ];

    const result = receivableService.filterReceivables(receivables, {
      statusFilter: RECEIVABLE_FILTERS.ALL,
      search: 'maria',
    });

    expect(result).toHaveLength(1);
  });

  it('filtro "Este mes" usa o mes selecionado nos chips, nao sempre o mes-calendario real', () => {
    // Regressao: a tela sempre manda competenceFilter junto (preso ao mes dos
    // chips). Ver maio e clicar "Este mes" nao pode comparar contra o mes
    // real do sistema e sempre voltar vazio.
    const receivables = [
      { id: 'r-mai', status: RECEIVABLE_STATUS.PENDING, due_date: '2026-05-10', competence: '2026-05' },
    ];

    const result = receivableService.filterReceivables(receivables, {
      statusFilter: RECEIVABLE_FILTERS.THIS_MONTH,
      competenceFilter: '2026-05',
    });

    expect(result).toHaveLength(1);
  });

  it('keeps payment history attached to each receivable when filtering', () => {
    const receivables = [
      {
        id: 'r1',
        status: RECEIVABLE_STATUS.PARTIAL,
        due_date: '2026-07-20',
        competence: '2026-07',
        payments: [
          { id: 'p1', receivable_id: 'r1', paid_value: 300, payment_date: '2026-07-07' },
        ],
      },
    ];

    const result = receivableService.filterReceivables(receivables, {
      statusFilter: RECEIVABLE_FILTERS.PARTIAL,
      asOfDate: '2026-07-15',
    });

    expect(result[0].payments).toHaveLength(1);
  });

  it('marks partial receivables as overdue after due date', () => {
    const status = getReceivableStatus(
      { status: RECEIVABLE_STATUS.PARTIAL, due_date: '2026-07-01' },
      '2026-07-07',
    );

    expect(status).toBe(RECEIVABLE_STATUS.OVERDUE);
  });

  it('getSummary usa net_value no recebido do mes e nao infla um R$ 0,00 perdoado', () => {
    const currentMonth = new Date().toISOString().slice(0, 7);
    const summary = receivableService.getSummary([
      // Pago líquido de R$ 780 (com desconto): deve contar 780, não o esperado.
      { status: RECEIVABLE_STATUS.PAID, competence: currentMonth, expected_value: 800, paid_value: 800, net_value: 780 },
      // Mês perdoado (R$ 0,00 de propósito, status pago): não pode virar 800.
      { status: RECEIVABLE_STATUS.PAID, competence: currentMonth, expected_value: 800, paid_value: 0 },
    ]);

    expect(summary.receivedThisMonthValue).toBe(780);
  });

  it('getSummary com options.month nao pode esconder atrasados de outras competencias', () => {
    // Regressao: a tela de Recebimentos sempre passa um competenceFilter (o mes
    // selecionado nos chips). Um aluguel de maio ainda em atraso em julho tem
    // competence '2026-05', diferente do mes selecionado '2026-07' — o card
    // "Em atraso" deve continuar somando esse valor, nao zera-lo so porque o
    // usuario esta olhando o mes corrente.
    const summary = receivableService.getSummary([
      { status: RECEIVABLE_STATUS.OVERDUE, competence: '2026-05', expected_value: 800, paid_value: 0 },
      { status: RECEIVABLE_STATUS.PENDING, competence: '2026-07', due_date: '2026-07-10', expected_value: 800, paid_value: 0 },
    ], { month: '2026-07' });

    expect(summary.overdueValue).toBe(800);
  });

  it('copia kitnet_id/tenant_id/competence do recebivel para o Pagamento', async () => {
    // Regressao: a tela de Pagamentos le kitnet_id/tenant_id/competence
    // direto da linha do Payment (nao percorre receivable_id -> Receivable).
    // Sem essa copia, todo aluguel confirmado por "Receber" aparecia com
    // "—" em Kitnet/Locatario/Competencia mesmo tendo um recebivel vinculado.
    const receivable = await repository.create('Receivable', {
      competence: '2026-08',
      contract_id: 'c-teste',
      kitnet_id: 'k-teste',
      tenant_id: 't-teste',
      expected_value: 800,
      due_date: '2026-08-10',
      status: 'pendente',
      paid_value: 0,
      active: true,
    });

    const result = await receivableService.registerPayment(receivable, {
      paid_value: 800,
      contract_id: 'c-forjado',
      kitnet_id: 'k-forjada',
      tenant_id: 't-forjado',
      competence: '1900-01',
    });

    expect(result.payment.contract_id).toBe('c-teste');
    expect(result.payment.kitnet_id).toBe('k-teste');
    expect(result.payment.tenant_id).toBe('t-teste');
    expect(result.payment.competence).toBe('2026-08');
  });

  it('registra um pagamento de R$ 0,00 intencional em vez de lançar o valor cheio', async () => {
    const receivable = await repository.create('Receivable', {
      competence: '2026-07',
      expected_value: 800,
      due_date: '2026-07-10',
      status: 'pendente',
      paid_value: 0,
      active: true,
    });

    const result = await receivableService.registerPayment(receivable, { paid_value: 0 });

    expect(result.receivable.paid_value).toBe(0);
    expect(result.status).toBe(RECEIVABLE_STATUS.PARTIAL);
  });

  it('usa o valor esperado quando paid_value realmente não foi informado', async () => {
    const receivable = await repository.create('Receivable', {
      competence: '2026-07',
      expected_value: 800,
      due_date: '2026-07-10',
      status: 'pendente',
      paid_value: 0,
      active: true,
    });

    const result = await receivableService.registerPayment(receivable, {});

    expect(result.receivable.paid_value).toBe(800);
    expect(result.status).toBe(RECEIVABLE_STATUS.PAID);
  });

  it('usa a conta padrão do contrato quando o recebível antigo não possui conta', async () => {
    const contract = await repository.create('Contract', {
      kitnet_id: 'k-conta',
      tenant_id: 't-conta',
      bank_account_id: 'conta-inter',
      status: 'ativo',
      active: true,
    });
    const receivable = await repository.create('Receivable', {
      contract_id: contract.id,
      competence: '2026-09',
      expected_value: 950,
      due_date: '2026-09-10',
      status: 'pendente',
      paid_value: 0,
      active: true,
    });

    const result = await receivableService.registerPayment(receivable, { paid_value: 950 });

    expect(result.payment.bank_account_id).toBe('conta-inter');
  });

  it('grava o rótulo da conta pelo id resolvido, ignorando texto antigo do recebível', async () => {
    const conta = await repository.create('BankAccount', {
      name: 'Banco Inter - Lucas',
      active: true,
    });
    const contract = await repository.create('Contract', {
      kitnet_id: 'k-rotulo',
      tenant_id: 't-rotulo',
      bank_account_id: conta.id,
      status: 'ativo',
      active: true,
    });
    // O recebível carrega um rótulo velho, de quando o aluguel caía em outra
    // conta. Ele não pode vencer o nome da conta que o id aponta.
    const receivable = await repository.create('Receivable', {
      contract_id: contract.id,
      competence: '2026-09',
      expected_value: 950,
      due_date: '2026-09-10',
      status: 'pendente',
      destination_account: 'Mercado Pago',
      paid_value: 0,
      active: true,
    });

    const result = await receivableService.registerPayment(receivable, { paid_value: 950 });

    expect(result.payment.bank_account_id).toBe(conta.id);
    expect(result.payment.destination_account).toBe('Banco Inter - Lucas');
  });

  it('quita somente o saldo restante quando paid_value e omitido apos pagamento parcial', async () => {
    const receivable = await repository.create('Receivable', {
      competence: '2026-07',
      expected_value: 800,
      paid_value: 300,
      status: RECEIVABLE_STATUS.PARTIAL,
      active: true,
    });

    const result = await receivableService.registerPayment(receivable, {});

    expect(result.payment.paid_value).toBe(500);
    expect(result.receivable.paid_value).toBe(800);
    expect(result.status).toBe(RECEIVABLE_STATUS.PAID);
  });

  it('bloqueia pagamento acima do saldo restante antes de persistir', async () => {
    const receivable = {
      id: 'recebivel-excedente',
      expected_value: 800,
      paid_value: 300,
      status: RECEIVABLE_STATUS.PARTIAL,
    };

    await expect(receivableService.registerPayment(receivable, { paid_value: 501 }))
      .rejects.toThrow('O valor pago nao pode ser maior que o saldo restante.');
  });

  it('rejeita valores negativos em vez de transforma-los silenciosamente em zero', async () => {
    const receivable = {
      id: 'recebivel-negativo',
      expected_value: 800,
      paid_value: 0,
      status: RECEIVABLE_STATUS.PENDING,
    };

    await expect(receivableService.registerPayment(receivable, { paid_value: -1 }))
      .rejects.toThrow(/nao podem ser negativos/i);
  });

  it('rejeita desconto que tornaria o valor liquido negativo', async () => {
    const receivable = {
      id: 'recebivel-liquido-negativo',
      expected_value: 800,
      paid_value: 0,
      status: RECEIVABLE_STATUS.PENDING,
    };

    await expect(receivableService.registerPayment(receivable, { paid_value: 10, discount: 11 }))
      .rejects.toThrow(/valor liquido.*negativo/i);
  });

  it('marca mês sem pagamento como vago/perdoado e reabre a cobrança', async () => {
    const receivable = await repository.create('Receivable', {
      competence: '2026-04', due_date: '2026-04-10', expected_value: 800, paid_value: 0, status: 'pendente', active: true,
    });

    const cancelled = await receivableService.cancelMonth(receivable, { reason: 'perdoado' });
    expect(cancelled).toMatchObject({ status: RECEIVABLE_STATUS.CANCELLED, cancel_reason: 'perdoado' });
    expect(getReceivableStatus(cancelled, '2026-09-01')).toBe(RECEIVABLE_STATUS.CANCELLED);

    const reopened = await receivableService.reopenMonth(cancelled);
    expect(reopened).toMatchObject({ status: RECEIVABLE_STATUS.PENDING, cancel_reason: '' });
  });

  it('não marca como vago um mês que já tem pagamento', async () => {
    const receivable = await repository.create('Receivable', {
      competence: '2026-03', due_date: '2026-03-10', expected_value: 800, paid_value: 300, status: 'parcial', active: true,
    });

    await expect(receivableService.cancelMonth(receivable, { reason: 'vaga' })).rejects.toThrow(/estorne o pagamento/i);
  });

  it('soma os cards de resumo em centavos, sem resíduo de ponto flutuante', () => {
    const today = '2026-07-10';
    const rows = [0.1, 0.2].map((value, index) => ({
      id: `c${index}`, status: RECEIVABLE_STATUS.PAID, competence: today.slice(0, 7), net_value: value,
    }));

    expect(receivableService.getSummary(rows, { month: '2026-07' }).receivedThisMonthValue).toBe(0.3);
  });
});
