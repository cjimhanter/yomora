#!/usr/bin/env bash
# Exercise the setup entry point without root access, downloads or system changes.
set -euo pipefail
cd "$(dirname "$0")/.."
work=$(mktemp -d)
cleanup() {
  if [[ -d "$work/infra" ]]; then
    rm "$work/infra/check-expo.sh" "$work/apps/mobile/node_modules/.bin/expo"
    rmdir "$work/infra" "$work/apps/mobile/node_modules/.bin" "$work/apps/mobile/node_modules" "$work/apps/mobile" "$work/apps"
  fi
  rm "$work/bin/"*
  rmdir "$work/bin" "$work"
}
trap cleanup EXIT
mkdir "$work/bin"
ln -s "$(command -v dirname)" "$work/bin/dirname"
ln -s /bin/true "$work/bin/uv"
cat > "$work/bin/pnpm" <<'STUB'
#!/bin/bash
echo "$*" >> "$HOME/bin/pnpm-log"
STUB
printf '#!/bin/bash\necho v24.0.0\n' > "$work/bin/node"
cat > "$work/bin/sudo" <<'STUB'
#!/bin/bash
# The main list works. A third-party repository in sources.list.d returns 404.
[[ $1 == apt-get ]] || exit 90
if [[ " $* " != *" Dir::Etc::sourceparts=- "* ]]; then
  echo "TrueConf repository has no Release file." >&2
  exit 100
fi
case " $* " in
  *" update "*)
    [[ " $* " == *" --no-list-cleanup "* ]] || exit 91
    exit "$STUB_STATUS" ;;
  *" install "*)
    [[ " $* " == *" --no-remove "* && " $* " == *" docker-compose-v2 "* ]] || exit 92
    # Stop before installation, even on a machine with Docker installed.
    exit 42 ;;
  *) exit 93 ;;
esac
STUB
chmod +x "$work/bin/node" "$work/bin/sudo" "$work/bin/pnpm"

# Sign-in should use the mobile workspace and finish without starting Docker.
HOME="$work" PATH="$work/bin" /bin/bash infra/local.sh login
diff -u - "$work/bin/pnpm-log" <<'EXPECTED'
--filter @yomora/mobile exec expo login --browser
--filter @yomora/mobile exec expo whoami
EXPECTED

check_setup() {
  local status=0
  HOME="$work" PATH="$work/bin" STUB_STATUS="$1" /bin/bash infra/local.sh setup || status=$?
  if [[ $status != "$2" ]]; then
    echo "Expected setup to exit with $2, got $status." >&2
    exit 1
  fi
}
check_setup 0 42
check_setup 100 100
ln -s /bin/false "$work/bin/docker"
check_setup 0 42

# The packages are installed, but both the socket and service hit their start limit.
unlink "$work/bin/docker"
ln -s /bin/true "$work/bin/bash" # Skip init-env.sh.
cat > "$work/bin/docker" <<'STUB'
#!/bin/bash
if [[ " $* " == *" compose "* && " $* " == *" up "* ]]; then
  echo compose >> "$HOME/bin/actions"
  exit 43
fi
exit 0
STUB
cat > "$work/bin/systemctl" <<'STUB'
#!/bin/bash
case "$1" in
  is-active) exit 3 ;;
  is-failed) exit 0 ;;
  *) exit 97 ;;
esac
STUB
cat > "$work/bin/sudo" <<'STUB'
#!/bin/bash
echo "$*" >> "$HOME/bin/actions"
case "$*" in
  "systemctl reset-failed docker.service docker.socket") exit 0 ;;
  "systemctl start docker.service") exit "$STUB_STATUS" ;;
  *) exit 98 ;;
esac
STUB
printf '#!/bin/bash\necho "failed to start daemon: all predefined address pools have been fully subnetted"\n' > "$work/bin/journalctl"
chmod +x "$work/bin/"{docker,systemctl,journalctl}
check_setup 0 43
diff -u - "$work/bin/actions" <<'EXPECTED'
systemctl reset-failed docker.service docker.socket
systemctl start docker.service
compose
EXPECTED
check_setup 1 1 > "$work/bin/output" 2>&1
grep -q "all predefined address pools" "$work/bin/output"
echo "Docker setup checks passed."

# Simulate a Metro startup failure. No HTTP server or Expo account is needed.
mkdir -p "$work/infra" "$work/apps/mobile/node_modules/.bin"
cp infra/check-expo.sh "$work/infra/"
cat > "$work/apps/mobile/node_modules/.bin/expo" <<'STUB'
#!/bin/bash
[[ " $* " == *" --localhost "* && " $* " != *" --offline "* ]] || exit 64
exit 41
STUB
printf '#!/bin/bash\nexit 7\n' > "$work/bin/curl"
chmod +x "$work/bin/curl" "$work/apps/mobile/node_modules/.bin/expo"
status=0
PATH="$work/bin:$PATH" timeout 5 /bin/bash "$work/infra/check-expo.sh" || status=$?
if [[ $status != 41 ]]; then
  echo "Expected Expo's exit code 41, got $status." >&2
  exit 1
fi
echo "Expo startup check passed."
