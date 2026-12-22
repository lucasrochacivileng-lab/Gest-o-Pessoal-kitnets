import React from 'react';
import { Activity, Droplets, Moon, Power, WifiOff, Zap } from 'lucide-react';
import { bombaLigada } from '../../services/energyService.js';

const SITUACAO = {
  em_uso: { label: 'Em uso', icon: Activity, className: 'bg-emerald-50 text-emerald-800' },
  pouco_uso: { label: 'Pouco uso', icon: Moon, className: 'bg-slate-100 text-slate-700' },
  desligada: { label: 'Quase desligada', icon: Power, className: 'bg-amber-50 text-amber-900' },
  bomba_ligada: { label: 'Bomba ligada', icon: Droplets, className: 'bg-blue-50 text-blue-800' },
  bomba_parada: { label: 'Bomba parada', icon: Droplets, className: 'bg-slate-100 text-slate-700' },
  sem_leitura: { label: 'Sem leitura', icon: WifiOff, className: 'bg-red-50 text-red-800' },
};

const num = (value, digits = 0) => Number(value).toLocaleString('pt-BR', { maximumFractionDigits: digits });
const existe = (value) => value !== undefined && value !== null;

export function SituacaoBadge({ status }) {
  const s = SITUACAO[status];
  if (!s) return null;
  const Icon = s.icon;
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${s.className}`}>
      <Icon className="h-3 w-3" aria-hidden="true" /> {s.label}
    </span>
  );
}

// Quadro "Agora": potência ao vivo e situação de cada kitnet, no topo da tela.
export function LiveNow({ unidades, situacao, live, aoVivo }) {
  const aoVivoPorId = new Map((live?.dispositivos || []).map((d) => [d.id, d]));
  // Offline: a Tuya devolve o último valor conhecido, que não vale como leitura de agora.
  const potencias = unidades.map((u) => aoVivoPorId.get(u.device_id))
    .filter((d) => d && d.online !== false).map((d) => d.potencia_w).filter(existe);
  const total = potencias.reduce((s, v) => s + Number(v), 0);
  let aviso = 'Lendo os disjuntores...';
  if (!aoVivo) aviso = 'Atualização automática pausada. Toque em Ler agora para retomar.';
  else if (live) aviso = `Atualiza a cada 30 segundos. Última leitura às ${new Date(live.lido_em).toLocaleTimeString('pt-BR')}.`;

  return (
    <section className="ds-card space-y-3" aria-labelledby="energia-agora">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="energia-agora" className="flex items-center gap-2 text-base font-semibold"><Zap className="h-4 w-4" aria-hidden="true" /> Agora</h2>
          <p className="mt-1 text-2xl font-semibold">{potencias.length ? `${num(total)} W` : '—'} <span className="text-sm font-normal text-slate-500">no total</span></p>
        </div>
        <p className="text-xs text-slate-500">{aviso}</p>
      </div>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {unidades.map((u) => {
          const d = aoVivoPorId.get(u.device_id);
          const detalhe = d && d.online !== false ? [existe(d.tensao_v) && `${num(d.tensao_v)} V`, existe(d.corrente_a) && `${num(d.corrente_a, 2)} A`].filter(Boolean).join(' · ') : '';
          // A bomba do poço está no disjuntor da área comum.
          const bomba = u.tipo === 'area_comum' && d && d.online !== false && existe(d.potencia_w)
            ? (bombaLigada(d.potencia_w) ? 'bomba_ligada' : 'bomba_parada') : null;
          return (
            <li key={u.device_id} className="min-w-0 rounded-lg border border-slate-200 p-3">
              <p className="truncate text-sm text-slate-600">{u.nome}</p>
              <p className="text-lg font-semibold">{d?.online === false ? 'Offline' : existe(d?.potencia_w) ? `${num(d.potencia_w)} W` : '—'}</p>
              <p className="mb-2 min-h-4 text-xs text-slate-500">{detalhe}</p>
              <SituacaoBadge status={bomba || situacao.get(u.device_id)?.status} />
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-slate-500">
        A situação é uma estimativa pelos últimos 3 dias completos. Pouco uso: nenhum pico forte, como o do chuveiro, então a kitnet pode estar vazia. Quase desligada: nem o consumo de uma geladeira.
      </p>
    </section>
  );
}
