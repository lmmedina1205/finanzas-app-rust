#!/bin/bash
# Compila la app en modo producción y la sirve desde este Mac.
# Uso: scripts/mac.sh red                            (iPhone en la misma Wi-Fi, por IP y sin cifrar)
#      scripts/mac.sh https://tu-mac.tu-red.ts.net   (con Tailscale, solo en 127.0.0.1)
set -euo pipefail

mode="${1:?Indica \"red\" o la dirección https que te da Tailscale}"
source_dir="$(cd "$(dirname "$0")/.." && pwd)"
target="${FINANZAS_DIR:-$HOME/finanzas-prod}"
database="${FINANZAS_DB:-$source_dir/storage/app/database.sqlite}"
port="${FINANZAS_PORT:-8787}"
host=127.0.0.1
url="$mode"

if [ "$mode" = red ]; then
    # Solo la interfaz de la red local, no todas las del equipo.
    interface="$(route -n get default | awk '/interface:/ { print $2 }')"
    host="$(ipconfig getifaddr "$interface")" || { echo "No encontré la IP de la red local." >&2; exit 1; }
    url="http://$host:$port"
fi

cd "$source_dir"
npm run build
cargo build --release

# Carpeta aparte: así producción no lee public/hot ni el servidor de desarrollo.
mkdir -p "$target/public" "$target/resources" "$target/storage"
for dir in app framework logs; do mkdir -p "$target/storage/$dir"; done
rm -rf "$target/public/build" "$target/public/icons" "$target/resources/views"
cp -R public/build public/icons public/favicon.ico public/manifest.webmanifest "$target/public/"
cp -R resources/views "$target/resources/"
cp target/release/finanzas-app "$target/finanzas-app"

grep -vE '^(APP_ENV|APP_DEBUG|APP_URL|DATABASE_URL|SERVER_HOST|SERVER_PORT)=' .env > "$target/.env"
cat >> "$target/.env" <<ENV
APP_ENV=production
APP_DEBUG=false
APP_URL=$url
DATABASE_URL=sqlite://$database?mode=rwc
SERVER_HOST=$host
SERVER_PORT=$port
ENV
chmod 600 "$target/.env"

# Copia a iCloud antes de migrar.
[ -f "$database" ] && FINANZAS_DB="$database" "$source_dir/scripts/backup.sh"

cd "$target"
./finanzas-app migrate --force
echo "Sirviendo en http://$host:$port (Ctrl+C para detener)"
[ "$mode" = red ] && echo "En el iPhone, abre en Safari: $url"
# Una copia más por cada día que siga corriendo; termina junto con la app.
app_pid=$$
(while sleep 86400 && kill -0 "$app_pid" 2>/dev/null; do FINANZAS_DB="$database" "$source_dir/scripts/backup.sh" || true; done) &

# caffeinate evita que el Mac se duerma mientras la app está corriendo.
exec caffeinate -i ./finanzas-app
