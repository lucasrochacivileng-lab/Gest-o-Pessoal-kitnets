# Parte 2: comandos dos disjuntores e câmeras (proposta)

Nada disto foi feito. Hoje o app só lê, e o Home Assistant só envia.

## 1. Ligar e desligar disjuntor pelo app

### Caminho sugerido: pela nuvem da Tuya, sem passar pelo HA

A função `tuya-energy` já tem as credenciais da Tuya. Uma função nova e separada,
`disjuntor-comando`, mandaria o comando `switch` para um disjuntor. Assim o comando
funciona mesmo com o HA desligado e não exige acesso de fora ao HA.

Travas:

- só perfil ADMIN ativo (mesma conferência da `tuya-energy`);
- confirmação na tela digitando o nome da unidade (ex.: "Kitnet 05"), com motivo
  obrigatório (manutenção, emergência, unidade vazia);
- registro de cada pedido numa tabela própria (quem, quando, unidade, ação, motivo,
  resposta da Tuya), sem exclusão;
- religar não precisa do texto digitado, só da confirmação.

Atenção: é a energia do inquilino. Desligar a luz de unidade ocupada como forma de
cobrar aluguel atrasado pode ser considerado ilegal. O uso fica para manutenção,
emergência ou unidade vazia.

### Alternativa: pelo HA, sem abrir porta

O app grava o pedido numa tabela; o HA consulta a cada 30 segundos (puxa, não recebe)
e executa `switch.turn_on/off`. Funciona sem acesso de fora, mas depende do HA ligado
e da internet das kitnets, e o comando pode levar até 30 s.

## 2. Câmeras iCSee

As iCSee (protocolo XMEye) costumam ter RTSP e ONVIF. O plano:

1. No HA: go2rtc lendo o RTSP de cada câmera e Frigate gravando por detecção.
2. No app, sem acesso de fora ao HA: o HA manda uma foto de cada câmera a cada
   poucos minutos, e os clipes de eventos, para um bucket privado do Supabase Storage
   (ou para o Google Drive, como no plano de gravação em nuvem). O app mostra com
   links temporários, só para o administrador.
3. Ao vivo pelo app: só com um túnel. O add-on Tailscale já está instalado no HA, então
   o caminho mais simples é o ao vivo funcionar no celular do administrador com o
   Tailscale ligado. Abrir porta no roteador não é recomendado.

Como as câmeras filmam só a área externa, mostrar imagens no app continua restrito ao
administrador.

## O que precisa do Lucas antes de começar

- Dizer se prefere o comando pela Tuya (sugerido) ou pelo HA.
- Endereço IP, usuário e senha RTSP de cada câmera ficam com ele: ele digita no HA.
- Onde guardar gravações: Supabase Storage (cota do plano) ou Google Drive.
