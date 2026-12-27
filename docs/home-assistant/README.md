# Home Assistant das kitnets e o app

O Home Assistant (HA) que roda no notebook das kitnets manda para o app, pela
função `home-assistant` do Supabase:

- a cada 5 minutos: geração solar (inversor SAJ), consumo somado dos 11 disjuntores,
  rede calculada (importada e exportada) e temperatura da CPU do servidor;
- na hora em que acontece: alertas de CPU quente, disjuntor sem comunicação e tensão
  fora de 200 a 240 V, e a volta ao normal de cada um.

Os disjuntores continuam sendo lidos direto da nuvem da Tuya pela função `tuya-energy`.
O HA só envia. Ele não abre porta, não tem acesso de fora e não recebe comando.

## Onde fica cada parte

| Parte | Onde |
|---|---|
| Tabelas `ha_samples`, `ha_alerts` e a view `ha_daily` | `supabase/migrations/20261227193524_home_assistant.sql` |
| Função que recebe os dados | `supabase/functions/home-assistant/` (publicada com verify_jwt desligado) |
| Pacote do HA (envio e alertas) | cópia em `docs/home-assistant/residencial_rocha_app.yaml`; no HA fica em `/homeassistant/packages/` |
| Tela | Imóveis > Energia: quadros "Alertas" e "Solar e rede" |

## Chave

O HA manda o cabeçalho `x-ha-key`. A chave foi gerada no próprio HA e fica só no
`secrets.yaml` dele (`residencial_rocha_app_key`). No Supabase fica apenas o hash
sha256 dela, no Vault, com o nome `ha_ingest_key_sha256`.

Para trocar a chave: gere outra no HA, troque a linha no `secrets.yaml`, reinicie o HA
e atualize o hash no Vault
(`select vault.update_secret(id, '<novo hash>') from vault.secrets where name = 'ha_ingest_key_sha256'`).

## Parte 2 (proposta, nada feito)

Ver `docs/home-assistant/parte-2-comandos-e-cameras.md`.
