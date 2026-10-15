# Despliegue

- Código: repositorio privado https://github.com/gestitia1-app/nido (rama `main`).

- Servidor: VPS de netcup (`ssh vps`), código en `/root/nido`, configuración privada en `/root/nido/.env` (no está en git).
- Contenedor `nido` escuchando solo en `127.0.0.1:8095`; datos en el volumen de Docker `nido_nido-data`.
- nginx: `/etc/nginx/sites-available/nido.conf` (copia en `nginx-nido.conf`), certificado de Let's Encrypt renovado por certbot.

## Actualizar

Sube `main` a GitHub y al servidor a la vez:

```bash
./despliegue/subir.sh
```

## Invitar a alguien

```bash
ssh vps 'cd /root/nido && docker compose exec -T nido node scripts/invitar.js "Nombre"'
```

Añadir un dispositivo a alguien que ya existe: `node scripts/invitar.js --usuario <id>`.
