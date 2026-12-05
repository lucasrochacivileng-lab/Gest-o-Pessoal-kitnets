import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { financialService } from '../../services/financialService';
import { formatDateBR } from '../../services/dateUtils.js';
import { categoryLabel, normalizeCategory } from '../../services/categoryReportService.js';
import { buildMovementGroups } from '../../services/movementGroupsService.js';

const money = financialService.formatCurrency;

// Cabeçalho de um tópico: seta que gira ao abrir, nome, quantidade e total.
function TopicSummary({ label, count, total, tone, level }) {
  return (
    <summary className={`flex cursor-pointer list-none items-center gap-2 rounded-lg px-2 py-2.5 hover:bg-slate-50 [&::-webkit-details-marker]:hidden ${level === 0 ? 'text-base font-semibold' : 'text-sm font-medium'}`}>
      <ChevronRight className="h-4 w-4 flex-shrink-0 text-slate-400 transition-transform" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate text-slate-900">{label}</span>
      <span className="text-xs font-normal text-slate-500">{count} lanç.</span>
      <span className={`whitespace-nowrap tabular-nums ${tone}`}>{money(total)}</span>
    </summary>
  );
}

function ItemList({ items, month, segment, tone }) {
  return (
    <ul className="ml-6 divide-y divide-slate-100 border-l border-slate-200 pl-3">
      {items.map((item, index) => (
        <li key={`${item.id}-${index}`} className="flex items-start gap-3 py-2 text-sm">
          <span className="w-20 flex-shrink-0 whitespace-nowrap text-slate-500">{formatDateBR(item.date)}</span>
          <span className="min-w-0 flex-1">
            <Link className="font-medium text-blue-700 underline" to={`${item.href}?month=${month}&segment=${segment}&record=${encodeURIComponent(item.sourceId || '')}`}>
              {item.description}
            </Link>
            <span className="block text-xs text-slate-500">{categoryLabel(normalizeCategory(item))}</span>
          </span>
          <span className={`whitespace-nowrap tabular-nums ${tone}`}>{money(item.value)}</span>
        </li>
      ))}
    </ul>
  );
}

export default function GroupedMovementDetails({ items, month, segment = '' }) {
  const sections = buildMovementGroups(items);

  if (!sections.length) return <p className="p-4 text-slate-500">Nenhum lançamento neste recorte.</p>;

  return (
    <div className="mt-3 space-y-2">
      <p className="text-sm text-slate-500">Toque em um tópico para abrir. Saídas por forma de pagamento (cartão separado por banco); entradas por origem.</p>
      {sections.map((section) => {
        const tone = section.key === 'saida' ? 'text-red-700' : 'text-emerald-700';
        return (
          <details key={section.key} open className="rounded-[var(--radius-lg)] border border-slate-200 p-1 [&[open]>summary>svg]:rotate-90">
            <TopicSummary label={section.label} count={section.count} total={section.total} tone={`font-bold ${tone}`} level={0} />
            <div className="space-y-1 pb-2 pl-3">
              {section.groups.map((group) => (
                <details key={group.key} className="[&[open]>summary>svg]:rotate-90">
                  <TopicSummary label={group.label} count={group.count} total={group.total} tone={`font-semibold ${tone}`} level={1} />
                  {group.children ? (
                    <div className="ml-4 space-y-1">
                      {group.children.map((child) => (
                        <details key={child.key} className="[&[open]>summary>svg]:rotate-90">
                          <TopicSummary label={child.label} count={child.count} total={child.total} tone={tone} level={2} />
                          <ItemList items={child.items} month={month} segment={segment} tone={tone} />
                        </details>
                      ))}
                    </div>
                  ) : (
                    <ItemList items={group.items} month={month} segment={segment} tone={tone} />
                  )}
                </details>
              ))}
            </div>
          </details>
        );
      })}
    </div>
  );
}
