#!/bin/sh
set -eu

# La publishable key se crea después de aplicar migraciones. El contenedor de
# bootstrap la deja en un volumen y aquí se inyecta en runtime, sin hornearla
# en la imagen ni exigir que Compose la conozca antes de arrancar.
key_file="${MEDUSA_PUBLISHABLE_KEY_FILE:-/app/data/publishable-key.txt}"

if [ -z "${MEDUSA_PUBLISHABLE_API_KEY:-}" ] && [ -s "$key_file" ]; then
  MEDUSA_PUBLISHABLE_API_KEY="$(cat "$key_file")"
  export MEDUSA_PUBLISHABLE_API_KEY
fi

exec "$@"
