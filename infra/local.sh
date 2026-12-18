#!/usr/bin/env bash
# Shortcuts for the Zorin OS 18 development laptop.
set -eo pipefail
cd "$(dirname "$0")/.."

if [[ $EUID == 0 ]]; then
  echo "Run this script as your regular user. Only Docker may need sudo." >&2
  exit 1
fi
case ${1:-} in
  setup|login|phone) ;;
  *) echo "Usage: bash infra/local.sh setup | login | phone [computer IPv4 address]" >&2; exit 2 ;;
esac

export PATH="$HOME/.local/bin:$PATH"
if [[ $(node --version 2>/dev/null) != v24.* && -s "$HOME/.nvm/nvm.sh" ]]; then
  # shellcheck source=/dev/null
  source "$HOME/.nvm/nvm.sh" --no-use
  nvm use 24
fi
set -u
if [[ $(node --version) != v24.* ]]; then
  echo "Install Node 24 first." >&2
  exit 1
fi

if [[ $1 == login ]]; then
  pnpm --filter @yomora/mobile exec expo login --browser
  echo "Use the following Expo account in Expo Go on your iPhone."
  pnpm --filter @yomora/mobile exec expo whoami
  exit 0
fi

install_docker_packages() {
  # Use only the base distribution list for these commands. Preserve the
  # cached indexes for all other repositories during the partial refresh.
  local sources=/etc/apt/sources.list
  if [[ -r /etc/apt/sources.list.d/ubuntu.sources ]]; then
    sources=/etc/apt/sources.list.d/ubuntu.sources
  fi
  local apt=(sudo apt-get -o "Dir::Etc::sourcelist=$sources" -o Dir::Etc::sourceparts=-)
  echo "Installing Docker packages from $sources"
  "${apt[@]}" update --no-list-cleanup --error-on=any
  "${apt[@]}" install --no-remove "$@"
}

install_tools() {
  if ! command -v uv >/dev/null; then
    echo "Installing uv for this user."
    curl -fsSL https://astral.sh/uv/0.14.0/install.sh | UV_UNMANAGED_INSTALL="$HOME/.local/bin" sh
  fi
  if ! command -v pnpm >/dev/null; then
    corepack enable pnpm
  fi
  if ! command -v docker >/dev/null; then
    install_docker_packages docker.io docker-compose-v2
  elif ! docker compose version >/dev/null 2>&1; then
    install_docker_packages docker-compose-v2
  fi
}

start_local_docker() {
  if systemctl is-active --quiet docker.service; then
    return
  fi
  # Repeated startup failures can block both the daemon and socket activation.
  if systemctl is-failed --quiet docker.service docker.socket; then
    sudo systemctl reset-failed docker.service docker.socket
  fi
  if ! sudo systemctl start docker.service; then
    echo "Docker could not start. Recent Docker messages follow." >&2
    journalctl -b -u docker.service -u docker.socket -n 20 --no-pager -o cat >&2
    return 1
  fi
}

# Keep migrations on this project's local Compose database.
unset TORTOISE_ORM POSTGRES_HOST POSTGRES_USER POSTGRES_DB POSTGRES_PASSWORD POSTGRES_PORT
export ENABLE_PROBES=false
if [[ $1 == setup ]]; then
  install_tools
  bash infra/init-env.sh
  (cd apps/api && uv sync --locked --python 3.12)
  pnpm install --frozen-lockfile
elif [[ ! -x apps/api/.venv/bin/uvicorn || ! -x apps/mobile/node_modules/.bin/expo ]]; then
  echo "Run bash infra/local.sh setup first." >&2
  exit 1
fi

start_local_docker
docker_cli=(docker --host unix:///var/run/docker.sock)
if ! "${docker_cli[@]}" info >/dev/null 2>&1; then
  docker_cli=(sudo "${docker_cli[@]}")
fi
compose=("${docker_cli[@]}" compose -f compose.yaml --env-file .env)

if [[ $1 == setup ]]; then
  "${compose[@]}" --profile test up -d --wait db test-db
  (
    cd apps/api
    uv run --locked ruff check .
    uv run --locked ruff format --check .
    uv run --locked pytest
    uv run --locked python - <<'PY'
from app.core.settings import Settings

db = Settings()
if (db.postgres_host, db.postgres_db, db.postgres_user) != ("127.0.0.1", "yomora", "yomora"):
    raise SystemExit("Custom database detected. Follow the manual migration steps in README.md.")
PY
    uv run --locked tortoise sqlmigrate models 0001_initial
    uv run --locked tortoise migrate
  )
  bash infra/check-live.sh
  pnpm lint
  pnpm format:check
  pnpm typecheck
  pnpm test
  pnpm --filter @yomora/mobile exec expo install --check
  bash infra/check-expo.sh
  pnpm --filter @yomora/mobile bundle
  echo "Setup and tests passed. Run bash infra/local.sh phone on trusted Wi-Fi."
  exit 0
fi

address=${2:-}
if [[ -z $address ]]; then
  wifi=$(LC_ALL=C nmcli -t -f DEVICE,TYPE,STATE device status | awk -F: '$2=="wifi" && $3=="connected" {print $1; exit}')
  if [[ -n $wifi ]]; then
    address=$(ip -o -4 addr show dev "$wifi" scope global | awk 'NR==1 {split($4,a,"/"); print a[1]}')
  fi
fi
if [[ ! $address =~ ^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)[0-9.]+$ ]] ||
   ! ip -o -4 addr show scope global | awk '{split($4,a,"/"); print a[1]}' | grep -Fxq "$address"; then
  echo "Use your computer's private Wi-Fi IP, for example bash infra/local.sh phone 192.168.1.42" >&2
  exit 1
fi
"${compose[@]}" up -d --wait db
export EXPO_PUBLIC_API_URL="http://$address:8000"
export REACT_NATIVE_PACKAGER_HOSTNAME="$address"
(
  cd apps/api
  exec .venv/bin/uvicorn app.main:create_app --factory --host "$address" --port 8000 --no-access-log
) &
api_pid=$!
stop_api() {
  if kill -0 "$api_pid" 2>/dev/null; then
    kill "$api_pid"
    wait "$api_pid" || test "$?" = 143
  fi
}
trap stop_api EXIT
export NO_PROXY="$address,${NO_PROXY:-}"
curl -fsS --retry 8 --retry-connrefused --retry-delay 1 --max-time 6 "$EXPO_PUBLIC_API_URL/health" >/dev/null
kill -0 "$api_pid"
node packages/api-client/tests/live.mjs
echo "In iPhone Safari open $EXPO_PUBLIC_API_URL/ready"
echo "iPhone requires the same Expo account on both devices. For first sign-in, stop with Ctrl+C and run bash infra/local.sh login."
echo "Scan the Expo QR code with Camera. Stop both servers with Ctrl+C."
pnpm --filter @yomora/mobile exec expo start --go --lan
