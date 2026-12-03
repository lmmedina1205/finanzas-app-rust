#!/bin/bash
# Copia la base de datos a iCloud Drive y conserva las últimas 30.
# Uso: scripts/backup.sh
# mac.sh la ejecuta al arrancar y cada 24 horas mientras está corriendo.
set -euo pipefail

source_dir="$(cd "$(dirname "$0")/.." && pwd)"
database="${FINANZAS_DB:-$source_dir/storage/app/database.sqlite}"
target="${FINANZAS_BACKUPS:-$HOME/Library/Mobile Documents/com~apple~CloudDocs/Respaldos Finanzas}"

mkdir -p "$target"
file="$target/finanzas-$(date +%Y%m%d-%H%M%S).sqlite"
sqlite3 "$database" ".backup '$file'"
[ "$(sqlite3 "$file" 'pragma integrity_check')" = ok ] || { echo "La copia quedó dañada: $file" >&2; exit 1; }
# Los nombres llevan la fecha, así que el orden alfabético es el cronológico.
ls "$target"/finanzas-*.sqlite | sort -r | tail -n +31 | while read -r old; do rm -- "$old"; done
echo "$(date '+%F %T') copia creada: $file"
