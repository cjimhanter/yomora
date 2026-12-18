#!/usr/bin/env bash
# Ask Metro for the same development bundles that Expo Go requests.
set -euo pipefail
cd "$(dirname "$0")/../apps/mobile"

# Expo treats --offline as a host mode, so it conflicts with --localhost.
export CI=1 EXPO_OFFLINE=1
node_modules/.bin/expo start --go --localhost --port 18081 &
pid=$!
cleanup() {
  if kill -0 "$pid" 2>/dev/null; then
    kill "$pid"
    wait "$pid" || test "$?" = 143
  fi
}
trap cleanup EXIT

# Stop waiting as soon as the CLI exits and preserve its failure code.
for attempt in {1..30}; do
  if ! kill -0 "$pid" 2>/dev/null; then
    echo "Expo exited before Metro was ready." >&2
    wait "$pid"
    exit 1
  fi
  if curl --silent --max-time 2 --output /dev/null http://127.0.0.1:18081/status; then
    break
  fi
  if [[ $attempt == 30 ]]; then
    echo "Metro did not start on port 18081." >&2
    exit 1
  fi
  sleep 1
done

for platform in android ios; do
  manifest=$(curl --fail --silent --show-error --max-time 15 -H "expo-platform: $platform" \
    -H "Accept: application/expo+json" http://127.0.0.1:18081/)
  kill -0 "$pid"
  bundle=$(node -e '
    const manifest = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
    const url = new URL(manifest.launchAsset.url);
    if (url.searchParams.get("platform") !== process.argv[1]) {
      throw new Error("Wrong platform in Expo manifest");
    }
    console.log(url.pathname + url.search);
  ' "$platform" <<< "$manifest")
  curl --fail --silent --show-error --max-time 180 \
    "http://127.0.0.1:18081$bundle" -o /dev/null
  echo "Metro served the $platform development bundle."
done
