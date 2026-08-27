set -euo pipefail

proxy_instance="proxy-integration-$$"
proxy_test_password="Integration-${proxy_instance}-Aa!"
proxy_jwt_secret="integration-only-jwt-secret-${proxy_instance}-at-least-32-characters"
proxy_node_options="--require=$PWD/scripts/node-network-loopback.cjs"
proxy_npm_cache="/tmp/${proxy_instance}-npm-cache"
proxy_xdg_data="/tmp/${proxy_instance}-data"
proxy_xdg_config="/tmp/${proxy_instance}-config"
proxy_xdg_cache="/tmp/${proxy_instance}-cache"
printf -v proxy_test_pin '%04d' "$((1000 + $$ % 9000))"

# Prisma carga la configuración antes de iniciar la base efímera.
export DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5432/postgres?schema=public"
export npm_config_cache="$proxy_npm_cache"
export XDG_DATA_HOME="$proxy_xdg_data"
export XDG_CONFIG_HOME="$proxy_xdg_config"
export XDG_CACHE_HOME="$proxy_xdg_cache"

cleanup_proxy_database() {
  NODE_OPTIONS="$proxy_node_options" CHECKPOINT_DISABLE=1 PRISMA_HIDE_UPDATE_MESSAGE=1 ./node_modules/.bin/prisma dev rm "$proxy_instance" --force >/dev/null 2>&1 || true
}
trap cleanup_proxy_database EXIT

proxy_dev_output="$(NODE_OPTIONS="$proxy_node_options" CHECKPOINT_DISABLE=1 PRISMA_HIDE_UPDATE_MESSAGE=1 ./node_modules/.bin/prisma dev --detach --name "$proxy_instance")"
printf '%s\n' "$proxy_dev_output"
proxy_database_url="$(printf '%s\n' "$proxy_dev_output" | rg -o 'postgres://[^[:space:]"]+' | head -1)"
if [[ -z "$proxy_database_url" ]]; then
  echo "No se pudo obtener la conexión de Prisma Dev." >&2
  exit 1
fi
proxy_database_url="${proxy_database_url/localhost/127.0.0.1}"
proxy_database_url="${proxy_database_url}&pgbouncer=true&connection_limit=1"

export NODE_ENV=test
export DATABASE_URL="$proxy_database_url"
export FRONTEND_ORIGIN="http://localhost:5173"
export JWT_SECRET="$proxy_jwt_secret"
export ADMIN_SEED_EMAIL="admin@proxy.com"
export ADMIN_SEED_PASSWORD="$proxy_test_password"
export ADMIN_CONFIRMATION_PIN="$proxy_test_pin"
export TEST_ADMIN_PASSWORD="$proxy_test_password"
export TEST_ADMIN_PIN="$proxy_test_pin"

CHECKPOINT_DISABLE=1 PRISMA_HIDE_UPDATE_MESSAGE=1 ./node_modules/.bin/prisma migrate deploy
CHECKPOINT_DISABLE=1 PRISMA_HIDE_UPDATE_MESSAGE=1 ./node_modules/.bin/prisma db seed
./node_modules/.bin/vitest run --config vitest.integration.config.ts
