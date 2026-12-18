import { buildSegmentConsolidation } from './segmentConsolidationService.js';
import { buildCategoryReport } from './categoryReportService.js';
import { dashboardRepository } from '../repository/dashboardRepository';
import { getReceivableStatus } from '../modules/receivables/services/receivableService.js';
import { RECEIVABLE_STATUS } from '../modules/receivables/types/receivable.types.js';
import { todayLocalISO } from './dateUtils.js';
import { subtractMoney, sumMoney } from './money.js';
import { readContractAlertDays } from '../modules/notifications/services/notificationService.js';

const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const outstandingValue = (receivable) => Math.max(subtractMoney(receivable.expected_value, receivable.paid_value), 0);
const UPCOMING_ACTION_DAYS = 3;
const KITNET_SEGMENT = 'kitnets';

// "Precisa de você": recebíveis vencidos ou vencendo nos próximos dias,
// enriquecidos com locatário/kitnet para permitir cobrar direto do dashboard.
const buildActionItems = (receivables, contracts, kitnets, tenants, today) => {
  const limit = new Date(new Date(`${today}T00:00:00`).getTime() + UPCOMING_ACTION_DAYS * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  return receivables
    // Pago e "vago / perdoado" (cancelado) não têm nada a cobrar.
    .filter((receivable) => (
      ![RECEIVABLE_STATUS.PAID, RECEIVABLE_STATUS.CANCELLED].includes(receivable.status)
      && outstandingValue(receivable) > 0
      && receivable.due_date
      && receivable.due_date <= limit
    ))
    .map((receivable) => {
      const contract = contracts.find((row) => row.id === receivable.contract_id) || null;
      const kitnet = kitnets.find((row) => row.id === (receivable.kitnet_id || contract?.kitnet_id)) || null;
      const tenant = tenants.find((row) => row.id === (receivable.tenant_id || contract?.tenant_id)) || null;
      const daysLate = Math.floor((new Date(`${today}T00:00:00`).getTime() - new Date(`${receivable.due_date}T00:00:00`).getTime()) / (24 * 60 * 60 * 1000));

      return {
        id: receivable.id,
        competence: receivable.competence,
        dueDate: receivable.due_date,
        daysLate,
        isFine: receivable.type === 'multa_quebra',
        outstanding: outstandingValue(receivable),
        kitnetName: kitnet?.name || '',
        tenantName: tenant?.name || '',
        tenantPhone: tenant?.whatsapp || tenant?.phone || '',
      };
    })
    .sort((a, b) => b.daysLate - a.daysLate);
};

export const dashboardService = {
  async getDashboardData() {
    const [kitnets, receivables, payments, expenses, contracts, tenants, projects, expertReports, personal] = await Promise.all([
      dashboardRepository.getKitnets(),
      dashboardRepository.getReceivables(),
      dashboardRepository.getPayments(),
      dashboardRepository.getExpenses(),
      dashboardRepository.getContracts(),
      dashboardRepository.getTenants(),
      dashboardRepository.getProjects(),
      dashboardRepository.getExpertReports(),
      dashboardRepository.getPersonal(),
    ]);

    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const today = todayLocalISO(now);

    const sources = { payments, expenses, personal, projects, expertReports };
    // Esta tela é a "Operação das locações" (menu Imóveis): cartões e gráficos
    // mostram só o segmento kitnets. O total de todas as frentes (salário,
    // perícias, projetos, pessoal) fica em Relatórios > Meu mês / Consolidado.
    const kitnetTotals = (monthKey) => buildSegmentConsolidation({ ...sources, monthKey }).segments
      .find((segment) => segment.key === KITNET_SEGMENT) || { income: 0, expense: 0, result: 0 };
    const total = kitnetTotals(currentMonth);
    const revenue = total.income;
    const expenseTotal = total.expense;

    // Mesma regra de status usada em Recebimentos (getReceivableStatus): um
    // recebível "parcial" com vencimento já passado também é vencido — o
    // filtro anterior só pegava 'vencido'/'pendente', subestimando o valor
    // em atraso sempre que havia pagamento parcial feito fora do prazo.
    const overdue = receivables.filter((receivable) => getReceivableStatus(receivable, today) === RECEIVABLE_STATUS.OVERDUE);
    const currentMonthReceivables = receivables.filter((receivable) => (
      receivable.competence === currentMonth
      || (!receivable.competence && receivable.due_date?.startsWith(currentMonth))
    ));
    const upcoming = currentMonthReceivables.filter((receivable) => (
      getReceivableStatus(receivable, today) === RECEIVABLE_STATUS.PENDING
      && receivable.due_date
      && receivable.due_date >= today
    ));
    const receitaPrevista = sumMoney(currentMonthReceivables
      .filter((receivable) => ['pendente', 'vencido', 'parcial'].includes(receivable.status))
      .map(outstandingValue));

    const occupied = kitnets.filter((kitnet) => kitnet.status === 'ocupada').length;
    const vacant = kitnets.filter((kitnet) => kitnet.status === 'vaga').length;

    const alertDaysFromNow = new Date(now);
    alertDaysFromNow.setDate(alertDaysFromNow.getDate() + readContractAlertDays());
    const alertDaysStr = todayLocalISO(alertDaysFromNow);
    const expiringContracts = contracts.filter((contract) => contract.status === 'ativo' && contract.end_date && contract.end_date <= alertDaysStr && contract.end_date >= today);

    const monthlyData = [];
    for (let index = 5; index >= 0; index -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - index, 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const totals = kitnetTotals(key);
      monthlyData.push({ month: MONTH_NAMES[date.getMonth()], monthKey: key,
        receitas: totals.income, despesas: totals.expense, lucro: totals.result });
    }
    const categoryData = buildCategoryReport({ expenses, personal, month: currentMonth, segment: KITNET_SEGMENT }).rows
      .map(row=>({name:row.label,category:row.category,value:row.total}));

    return {
      revenue,
      expenseTotal,
      profit: subtractMoney(revenue, expenseTotal),
      overdue: overdue.length,
      overdueValue: sumMoney(overdue.map(outstandingValue)),
      receitaPrevista,
      upcoming: upcoming.length,
      occupied,
      vacant,
      totalKitnets: kitnets.length,
      // Mês que os cartões e o gráfico de categorias representam — vai junto no
      // link para a tela de destino abrir no mesmo mês que está sendo olhado.
      currentMonth,
      // Como está o aluguel de CADA unidade neste mês. Substitui o donut de
      // "ocupadas x vagas", que só repetia os cartões de cima. A pergunta real
      // do dia a dia é "quem já me pagou?", e a resposta aqui é por unidade,
      // clicável, e cobre também as vagas (que não têm aluguel a receber).
      unitStatus: kitnets
        .map((kitnet) => {
          const receivable = currentMonthReceivables.find((row) => row.kitnet_id === kitnet.id);
          const rentStatus = receivable ? getReceivableStatus(receivable, today) : '';

          return {
            id: kitnet.id,
            name: kitnet.name,
            occupancy: kitnet.status,
            // '' quando a unidade está vaga ou sem recebível gerado no mês.
            rentStatus,
            outstanding: receivable ? outstandingValue(receivable) : 0,
            dueDate: receivable?.due_date || '',
            receivableId: receivable?.id || '',
          };
        })
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR', { numeric: true })),
      expiringContracts: expiringContracts.length,
      monthlyData,
      categoryData,
      actionItems: buildActionItems(receivables, contracts, kitnets, tenants, today),
    };
  },
};
