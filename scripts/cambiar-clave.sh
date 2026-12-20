#!/bin/bash
# Pone una clave nueva sin que quede escrita en ningún lado. Uso: scripts/cambiar-clave.sh
set -euo pipefail

source_dir="$(cd "$(dirname "$0")/.." && pwd)"
database="${FINANZAS_DB:-$source_dir/storage/app/database.sqlite}"

echo "Escribe la clave nueva (mínimo 8 caracteres). No se ve mientras la escribes."
hash="$(htpasswd -nBC 12 usuario | cut -d: -f2)"
[ -n "$hash" ] || { echo "No se cambió la clave." >&2; exit 1; }

# Cambiar la clave también cierra las sesiones abiertas.
sqlite3 "$database" "update users set password = '$hash'; delete from sessions;"
echo "Clave cambiada para: $(sqlite3 "$database" 'select email from users')"
