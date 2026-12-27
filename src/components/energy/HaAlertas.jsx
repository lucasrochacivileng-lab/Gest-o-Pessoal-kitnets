import React from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown } from 'lucide-react';
import { TITULO_ALERTA } from '../../services/homeAssistantService.js';

const quando = (iso) => new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
}).format(new Date(iso));

// Banner compacto no topo da página: só aparece quando existe alerta aberto agora.
export function HaAlertasBanner({ alertas, onMarcarVistos, marcando }) {
  if (!alertas?.abertos?.length) return null;
  const { abertos, naoVistos } = alertas;
  return (
    <div className="space-y-2" aria-label="Alertas abertos do Home Assistant">
      {abertos.map((a) => (
        <div key={a.id} role="alert" className="ds-alert ds-alert-warning flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>{TITULO_ALERTA[a.tipo] || TITULO_ALERTA.outro}</strong>: {a.mensagem || a.nome}{' '}
            <span className="text-xs">(desde {quando(a.ocorrido_em)})</span>
          </span>
          {naoVistos.includes(a.id) ? (
            <button
              type="button"
              className="ds-btn ds-btn-secondary text-xs"
              disabled={marcando}
              onClick={() => onMarcarVistos([a.id])}
            >
              Marcar visto
            </button>
          ) : null}
        </div>
      ))}
    </div>
  );
}

// Histórico de alertas do Home Assistant (últimos 30 dias).
// Fica recolhido quando está tudo normal e já visto, para não poluir a tela.
export function HaAlertas({ alertas, onMarcarVistos, marcando }) {
  if (!alertas || !alertas.recentes.length) return null;
  const { abertos, recentes, naoVistos } = alertas;
  const destacar = abertos.length > 0 || naoVistos.length > 0;

  return (
    <section className="ds-card" aria-labelledby="energia-alertas">
      <details open={destacar} className="group">
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {abertos.length ? (
              <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            )}
            <h2 id="energia-alertas" className="text-sm font-semibold">
              {abertos.length
                ? `Alertas do Home Assistant (${abertos.length} ${abertos.length === 1 ? 'aberto' : 'abertos'})`
                : `Alertas do Home Assistant · tudo normal (${recentes.length} nos últimos 30 dias)`}
            </h2>
          </div>
          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
            <ChevronDown className="h-4 w-4 transition group-open:rotate-180" aria-hidden="true" />
          </span>
        </summary>

        <div className="mt-3 space-y-3">
          {naoVistos.length ? (
            <div className="flex justify-end">
              <button
                type="button"
                className="ds-btn ds-btn-secondary text-xs"
                disabled={marcando}
                onClick={() => onMarcarVistos(naoVistos)}
              >
                Marcar {naoVistos.length === 1 ? 'como visto' : `os ${naoVistos.length} como vistos`}
              </button>
            </div>
          ) : null}

          <ul className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
            {recentes.map((a) => (
              <li key={a.id} className={`flex items-start justify-between gap-3 py-2 ${a.visto_em ? 'text-slate-500' : ''}`}>
                <span>{a.mensagem || TITULO_ALERTA[a.tipo] || a.nome}</span>
                <span className="whitespace-nowrap text-xs tabular-nums">{quando(a.ocorrido_em)}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-slate-500">Últimos 30 dias. O celular também recebe o aviso na hora.</p>
        </div>
      </details>
    </section>
  );
}
