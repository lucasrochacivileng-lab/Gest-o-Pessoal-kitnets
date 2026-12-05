import { useNavigate } from 'react-router-dom';
import { financialService } from '../../services/financialService';
import { formatDateBR } from '../../services/dateUtils.js';

const RENT_STATUS = {
  pago: { label: 'Pago', dot: 'bg-emerald-500', chip: 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200' },
  vencido: { label: 'Vencido', dot: 'bg-red-500', chip: 'border-red-200 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200' },
  parcial: { label: 'Parcial', dot: 'bg-amber-500', chip: 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200' },
  pendente: { label: 'A vencer', dot: 'bg-slate-400', chip: 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200' },
};

const VACANT = { label: 'Vaga', dot: 'bg-orange-500', chip: 'border-orange-200 bg-orange-50 text-orange-900 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-200' };
const NO_CHARGE = { label: 'Sem cobrança no mês', dot: 'bg-slate-300', chip: 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400' };

const appearanceOf = (unit) => {
  if (unit.rentStatus) return RENT_STATUS[unit.rentStatus] || NO_CHARGE;
  return unit.occupancy === 'vaga' ? VACANT : NO_CHARGE;
};

const detailOf = (unit) => {
  if (unit.rentStatus === 'pago') return 'recebido';
  if (unit.outstanding > 0) return financialService.formatCurrency(unit.outstanding);
  if (unit.dueDate) return `vence ${formatDateBR(unit.dueDate)}`;
  return '';
};

export function OccupancyChart({ units = [], occupied = 0, vacant = 0, totalKitnets = 0 }) {
  const navigate = useNavigate();
  const others = Math.max(0, totalKitnets - occupied - vacant);
  const paid = units.filter((unit) => unit.rentStatus === 'pago').length;
  const overdue = units.filter((unit) => unit.rentStatus === 'vencido').length;
  const partial = units.filter((unit) => unit.rentStatus === 'parcial').length;
  const pending = units.filter((unit) => unit.rentStatus === 'pendente').length;
  const charged = units.filter((unit) => unit.rentStatus).length;
  const paidPct = charged > 0 ? Math.round((paid / charged) * 100) : 0;

  const open = (unit) => {
    navigate(unit.receivableId ? `/recebimentos/${unit.receivableId}` : '/kitnets');
  };

  return (
    <div className="rounded-[var(--radius-lg)] border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-3">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">Aluguéis do mês</h3>
          {charged > 0 ? (
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              {paidPct}% recebido
            </span>
          ) : null}
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">toque para abrir</span>
      </div>
      <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
        {charged > 0 ? `${paid} de ${charged} já recebidos${overdue > 0 ? ` · ${overdue} vencido(s)` : ''}.` : 'Nenhuma cobrança gerada neste mês.'}
      </p>

      {charged > 0 ? (
        <div className="mb-4 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" aria-label="Progresso dos aluguéis do mês">
          {paid > 0 ? <div className="bg-emerald-500 transition-all" style={{ width: `${(paid / charged) * 100}%` }} title={`Pagos: ${paid}`} /> : null}
          {partial > 0 ? <div className="bg-amber-400 transition-all" style={{ width: `${(partial / charged) * 100}%` }} title={`Parciais: ${partial}`} /> : null}
          {pending > 0 ? <div className="bg-slate-300 dark:bg-slate-600 transition-all" style={{ width: `${(pending / charged) * 100}%` }} title={`A vencer: ${pending}`} /> : null}
          {overdue > 0 ? <div className="bg-red-500 transition-all" style={{ width: `${(overdue / charged) * 100}%` }} title={`Vencidos: ${overdue}`} /> : null}
        </div>
      ) : null}

      {units.length ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {units.map((unit) => {
            const look = appearanceOf(unit);
            const detail = detailOf(unit);
            return (
              <button
                key={unit.id}
                type="button"
                onClick={() => open(unit)}
                className={`flex min-h-11 items-center gap-2.5 rounded-[var(--radius-lg)] border px-3 py-2.5 text-left text-sm transition hover:brightness-95 ${look.chip}`}
              >
                <span className={`h-2.5 w-2.5 flex-shrink-0 rounded-full ${look.dot}`} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{unit.name || 'Kitnet'}</span>
                  <span className="block text-xs opacity-75">
                    {look.label}{detail ? ` · ${detail}` : ''}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex h-[160px] items-center justify-center text-sm text-slate-500">
          Nenhuma kitnet cadastrada
        </div>
      )}

      <div className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
        <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />Ocupadas ({occupied})</span>
        <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-orange-500" />Vagas ({vacant})</span>
        {others > 0 ? <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-slate-400" />Outras ({others})</span> : null}
      </div>
    </div>
  );
}

export default OccupancyChart;
