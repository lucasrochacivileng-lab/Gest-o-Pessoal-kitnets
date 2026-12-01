# Fluxo — notificacoes

## Ciclo de vida de um alerta
```mermaid
flowchart TD
  A[Verificar agora / abrir central] --> B[collectCandidates a partir dos dados atuais]
  B --> C{Já há notificação aberta com mesmo entity+id+type?}
  C -- não --> D[Cria pendente + evento created]
  C -- sim --> E[skip]
  F[syncWithRegisteredData] --> G{Candidato ainda existe?}
  G -- não --> H[resolvida + evento resolved]
  G -- sim, texto mudou --> I[Reescreve + evento refreshed]
  J[Ações do usuário] --> K{ação}
  K -- confirmar --> L[Marca alvo pago/recebido → confirmada]
  K -- adiar --> M[pendente, scheduled_for = amanhã]
  K -- ignorar --> N[ignorada]
  K -- WhatsApp --> O[abre wa.me → enviada]
  K -- e-mail --> P[envio SIMULADO → enviada]
```
