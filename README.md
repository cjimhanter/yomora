# Yomora

Yomora connects manga readers through stories and games. Sprint 01 includes the mobile shell, the API and a local development database. Library, Games and Profile are previews.

Read [the architecture guide](docs/architecture/README.md) for the design and [AGENTS.md](AGENTS.md) for project rules.

## Quick start on Zorin OS 18

If you have Node 24 with Corepack, Python 3.12, Git, curl and OpenSSL, run these commands from the project root as your normal user.

```bash
bash infra/local.sh setup
bash infra/local.sh login
bash infra/local.sh phone
```

The first command installs missing tools, including uv for your user and Docker with Compose via apt. Your laptop may ask for your sudo password. It installs the locked dependencies, starts both local databases, runs tests and applies migrations to the default local Yomora database. It leaves PostgreSQL running. For custom database settings, use the manual steps below.

The Docker step uses the base Ubuntu package list for this install. It leaves other repositories and their settings alone. If a separate system update reports a broken third-party repository, check it in Software & Updates.

If Docker reports `all predefined address pools have been fully subnetted`, it could not find a free network range. A VPN can cause this. On a trusted network where you can pause the VPN, disconnect it and run the setup command again. The script clears Docker's failed start limit and starts the service if needed. Wait until both database containers are healthy before reconnecting. If your VPN must stay on or the error continues, check `ip -4 route` with your network administrator before changing [Docker address pools](https://docs.docker.com/engine/network/#automatic-subnet-allocation).

For a physical iPhone, [Expo requires the same account on both devices](https://docs.expo.dev/troubleshooting/expo-go-sign-in-required/). After setup succeeds, run the login command and sign in through your browser. You can [create a free Expo account](https://expo.dev/signup). Open Expo Go, tap the account icon at the top right and sign in with the account shown in the terminal. If the server was already running, stop it with Ctrl+C and restart it after signing in.

For later sessions, run just `bash infra/local.sh phone`. Use trusted Wi-Fi with the phone and laptop on the same network. It runs the API on the laptop's private IP with test routes off. It sets the mobile API address for this session only. If Wi-Fi detection fails, pass the laptop's IP, for example `bash infra/local.sh phone 192.168.1.42`.

On iPhone, open the printed address in Safari and check for `{"status":"ready"}`. Then scan the QR code with Camera and open it in [Expo Go](https://expo.dev/go) for SDK 58. Allow local network access. Open **Home > Check connection**. Both rows should say **Connected**. Press Ctrl+C in the terminal to stop Expo and the API.

## Install

Use Bash on Linux, macOS or WSL. Install Git, OpenSSL, curl, [Docker with Compose v2](https://docs.docker.com/compose/install/), [uv](https://docs.astral.sh/uv/getting-started/installation/) and [Node.js 24](https://nodejs.org/). The commands use Corepack from Node 24, Python 3.12 from uv and pnpm 10.34.0 from `package.json`. The first install needs internet access to GitHub, PyPI, npm and the container registries.

Start in the project root. Check `node --version`. If you use nvm, run `nvm use 24` first. If you already have Python 3.12, skip the Python install.

```bash
uv python install 3.12
corepack enable pnpm
pnpm install --frozen-lockfile
(cd apps/api && uv sync --locked --python 3.12)
```

The lockfiles keep local, CI and container installs on the same versions. Include `pnpm-lock.yaml` and `apps/api/uv.lock` in version control. Update them with pnpm and uv when changing dependencies.

## Start PostgreSQL

Run this once to create a private `.env` with a random password. It leaves an existing file alone.

```bash
bash infra/init-env.sh
docker compose up -d --wait db
docker compose ps
```

If you prefer, copy `.env.example` to `.env` and fill in `POSTGRES_PASSWORD` yourself. Keep this value private. The database listens on the computer at `127.0.0.1:5432`. If this port is busy, change `POSTGRES_PORT` in `.env`. Leave port 5433 free for tests. The password is set when PostgreSQL creates the volume. Editing the file later does not change an existing database password.

## Start the API

In terminal 1, start from the project root. Use a fresh shell without database variables from another project. Shell values override `.env`. Check the SQL and the database address before applying migrations.

```bash
cd apps/api
uv run tortoise sqlmigrate models 0001_initial
uv run tortoise migrate
uv run uvicorn app.main:create_app --factory --reload --no-access-log
```

The migration creates a small test table. The server logs each request in JSON. Open [Swagger UI](http://127.0.0.1:8000/docs) or [OpenAPI JSON](http://127.0.0.1:8000/openapi.json).

| URL                                     | Expected result                                                          |
| --------------------------------------- | ------------------------------------------------------------------------ |
| [/health](http://127.0.0.1:8000/health) | 200 with `{"status":"ok"}` when the API can answer                       |
| [/ready](http://127.0.0.1:8000/ready)   | 200 with `{"status":"ready"}` when PostgreSQL answers, or 503 on failure |

For a local CRUD demo, set `ENABLE_PROBES=true` in the root `.env` and restart the API. In Swagger UI, create a probe at `/dev/probes/` with `{"label":"hello"}`. Read, edit and delete it by ID. Turn this option off and restart before sharing the API. These test routes have no login.

### Optional API container

You can run the same API with Docker. This mode uses the local database, keeps test routes off and only accepts connections from the computer. Stop any other API on port 8000. From the root, after starting PostgreSQL, run the following commands.

```bash
docker compose --profile api build api
docker compose --profile api run --rm api tortoise sqlmigrate models 0001_initial
docker compose --profile api run --rm api tortoise migrate
docker compose --profile api up -d --wait api
pnpm test:live
```

Rebuild after code changes. Use `docker compose --profile api stop api` before switching back to uv or testing a real phone.

## Start the app

In terminal 2, run from the root.

```bash
pnpm mobile
```

Use [Expo Go](https://expo.dev/go) compatible with SDK 58, or a matching development build. Press `a` for a running Android Studio emulator or `i` for the iOS Simulator on macOS with Xcode. Without an override, Android calls `http://10.0.2.2:8000` and iOS calls `http://127.0.0.1:8000`.

Open **Home > Check connection** in a development session. Both rows should show **Connected**. Tap **Check again** after changing the server. The other three tabs show plans for future releases.

### Use a real phone

For iPhone, first run `pnpm --filter @yomora/mobile exec expo login --browser` from the project root. Sign in to Expo Go with the same account before starting Metro.

1. Put the phone and computer on the same trusted Wi-Fi. Find the computer's local IPv4 address in its network settings. The example below uses `192.168.1.42`.
2. Keep `ENABLE_PROBES=false`. Stop the old API. In `apps/api`, run `uv run uvicorn app.main:create_app --factory --host 0.0.0.0 --port 8000 --no-access-log`.
3. Open `http://192.168.1.42:8000/ready` in the phone browser using your address. If it fails, check your private network firewall, VPN and Wi-Fi client isolation. Only allow API and Expo traffic from the trusted network. Keep PostgreSQL private.
4. Copy `apps/mobile/.env.example` to `apps/mobile/.env.local`. Set `EXPO_PUBLIC_API_URL=http://192.168.1.42:8000` with your address. Use the server origin without a path. All `EXPO_PUBLIC_` values are visible in the app.
5. Restart `pnpm mobile` and scan the QR code with Expo Go on Android or Camera on iOS. Allow local network access. Open **Check connection**. If a custom build blocks local HTTP, use a trusted HTTPS endpoint. An Expo tunnel alone only shares the app bundle.
6. Remove the override when returning to a simulator. Stop the LAN server when done.

## Run checks

Run from the root after installation and local environment setup. Pytest uses a separate PostgreSQL service on port 5433. It runs the migrations twice and checks Ronin CRUD, validation, errors, docs and readiness.

```bash
docker compose --profile test up -d --wait test-db
(cd apps/api && uv run ruff check . && uv run ruff format --check . && uv run pytest)
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm --filter @yomora/mobile exec expo install --check
bash infra/check-expo.sh
pnpm --filter @yomora/mobile bundle
```

For API tests without PostgreSQL, run `(cd apps/api && uv run pytest tests/test_http.py)`. For the client tests alone, Node 24 can run `node packages/api-client/tests/status.test.mjs` before installing packages.

With the API running on port 8000, run `pnpm test:live`. This calls both endpoints with the shared mobile client from Node. The CI script `bash infra/check-live.sh` starts its own temporary API on port 18000. Start PostgreSQL and apply migrations first. The Expo check starts Metro on port 18081 and requests both development bundles. Run the [device checks](docs/architecture/README.md#device-checks) to verify the screens.

Format with `pnpm format` and `(cd apps/api && uv run ruff format .)`. After a model change, run `uv run tortoise makemigrations` in `apps/api`. Review the migration and the SQL before running `uv run tortoise migrate`.

Stop the API and Expo with Ctrl+C. Run `docker compose --profile api --profile test down` to stop the containers. The development volume stays on disk. The temporary test database is lost when its container stops.

## License

Yomora uses the [MIT License](LICENSE). Copyright (c) 2026 Yomora contributors.
