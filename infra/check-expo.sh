#!/usr/bin/env bash
# Ask Metro for the same development bundles that Expo Go requests.
set -euo pipefail
cd "$(dirname "$0")/../apps/mobile"

export CI=1
node_modules/.bin/expo start --go --offline --localhost --port 18081 &
pid=$!
cleanup() {
  if kill -0 "$pid" 2>/dev/null; then
    kill "$pid"
    wait "$pid" || test "$?" = 143
  fi
}
trap cleanup EXIT

for platform in android ios; do
  manifest=$(curl --fail --silent --show-error --retry 30 --retry-connrefused \
    --retry-delay 1 --max-time 15 -H "expo-platform: $platform" \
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
