#!/usr/bin/env bash
# Guarda el token del bot de Telegram en el servidor sin que aparezca en pantalla ni en el historial.
# Uso: ./despliegue/token-telegram.sh
set -euo pipefail
read -r -s -p "Pega el token que te dio @BotFather y pulsa Intro: " TOKEN
echo
if ! [[ "$TOKEN" =~ ^[0-9]+:[A-Za-z0-9_-]{30,}$ ]]; then
	echo "Eso no parece un token de bot (es algo como 123456789:AAE…)." >&2
	exit 1
fi
printf '%s' "$TOKEN" | ssh vps 'T=$(cat); cd /root/nido && sed -i "s|^TELEGRAM_BOT_TOKEN=.*|TELEGRAM_BOT_TOKEN=$T|" .env && docker compose up -d --force-recreate >/dev/null 2>&1 && echo "Token guardado y Nido reiniciado."'
unset TOKEN
