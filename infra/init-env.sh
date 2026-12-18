#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ -e .env || -L .env ]]; then
  echo "Keeping the existing .env file."
  exit 0
fi

umask 077
set -o noclobber
password=$(openssl rand -hex 32)
while IFS= read -r line; do
  if [[ "$line" == POSTGRES_PASSWORD= ]]; then
    printf 'POSTGRES_PASSWORD=%s\n' "$password"
  else
    printf '%s\n' "$line"
  fi
done < .env.example > .env
echo "Created a private .env for local development."
