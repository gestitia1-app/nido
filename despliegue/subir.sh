#!/usr/bin/env bash
# Sube la versión guardada en git (HEAD) a GitHub (main) y al VPS, y reconstruye el contenedor.
# Uso: ./despliegue/subir.sh
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -n "$(git status --porcelain)" ]; then
	echo "Hay cambios sin guardar en git. Haz commit antes de subir." >&2
	exit 1
fi

echo "Subiendo $(git rev-parse --short HEAD) a GitHub…"
git push --quiet origin main

echo "Subiendo $(git rev-parse --short HEAD) a vps:/root/nido…"
git archive --format=tar HEAD | ssh vps 'tar -x -C /root/nido'
ssh vps 'cd /root/nido && docker compose up -d --build 2>&1 | tail -3 && sleep 3 && curl -fsS -o /dev/null -w "Nido responde: %{http_code}\n" http://127.0.0.1:8095/entrar'
