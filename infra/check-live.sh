#!/usr/bin/env bash
# Run after migrating the development database and installing the API dependencies.
set -euo pipefail
cd "$(dirname "$0")/../apps/api"

export ENABLE_PROBES=false
.venv/bin/uvicorn app.main:create_app --factory --host 127.0.0.1 --port 18000 --no-access-log &
pid=$!
cleanup() {
  if kill -0 "$pid" 2>/dev/null; then
    kill "$pid"
    wait "$pid" || test "$?" = 143
  fi
}
trap cleanup EXIT

export EXPO_PUBLIC_API_URL=http://127.0.0.1:18000
curl --fail --silent --show-error --retry 8 --retry-connrefused --retry-delay 1 \
  --max-time 5 "$EXPO_PUBLIC_API_URL/health"
kill -0 "$pid"
cd ../..
node packages/api-client/tests/live.mjs
