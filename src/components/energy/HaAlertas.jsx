import React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { TITULO_ALERTA } from '../../services/homeAssistantService.js';

const quando = (iso) => new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
}).format(new Date(iso));

// Alertas do Home Assistant: os abertos em destaque e os últimos eventos.
export function HaAlertas({ alertas, onMarcarVistos, marcando }) {
  if (!alertas || !alertas.recentes.length) return null;
  const { abertos, recentes, naoVistos } = alertas;
  return (
    <section className="ds-card space-y-3" aria-labelledby="energia-alertas">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="energia-alertas" className="flex items-center gap-2 text-base font-semibold">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" /> Alertas
        </h2>
        {naoVistos.length ? (
          <button type="button" className="ds-btn ds-btn-secondary text-xs" disabled={marcando} onClick={() => onMarcarVistos(naoVistos)}>
            Marcar {naoVistos.length === 1 ? 'como visto' : `os ${naoVistos.length} como vistos`}
          </button>
        ) : null}
      </div>
      {abertos.length ? (
        <ul className="space-y-2">
          {abertos.map((a) => (
            <li key={a.id} role="alert" className="ds-alert ds-alert-warning">
              <strong>{TITULO_ALERTA[a.tipo] || TITULO_ALERTA.outro}</strong>: {a.mensagem || a.nome} <span className="text-xs">(desde {quando(a.ocorrido_em)})</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="flex items-center gap-2 text-sm text-slate-600"><CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" /> Nenhum alerta aberto agora.</p>
      )}
      <ul className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
        {recentes.map((a) => (
          <li key={a.id} className={`flex items-start justify-between gap-3 py-2 ${a.visto_em ? 'text-slate-500' : ''}`}>
            <span>{a.mensagem || TITULO_ALERTA[a.tipo] || a.nome}</span>
            <span className="whitespace-nowrap text-xs tabular-nums">{quando(a.ocorrido_em)}</span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-slate-500">Últimos 30 dias. O celular também recebe o aviso na hora.</p>
    </section>
  );
}
