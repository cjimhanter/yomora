# Sprint 01 architecture

Yomora has one mobile app, one API process and one database. A modular monolith keeps related code together in one backend. We can test each part and deploy the API as one unit.

```text
Expo Router screen
  -> TanStack Query
  -> packages/api-client
  -> FastAPI /health or /ready
       -> /ready uses Tortoise and asyncpg to query PostgreSQL

Local Swagger UI or Pytest
  -> optional /dev/probes/ routes
  -> Ronin adapter -> Probe model -> PostgreSQL
```

## Where code lives

| Location                              | Purpose                                                 |
| ------------------------------------- | ------------------------------------------------------- |
| `apps/mobile/src/app`                 | Expo Router layouts and screens                         |
| `apps/mobile/src/ui`                  | Theme, icons, illustration and shared screen components |
| `packages/api-client`                 | TypeScript HTTP client and contract tests               |
| `apps/api/app/core`                   | Settings, database configuration, logging and errors    |
| `apps/api/app/health.py`              | HTTP checks for the server and database                 |
| `apps/api/app/probes`                 | Test model and optional Ronin adapter                   |
| `apps/api/app/migrations`             | Versioned schema changes                                |
| `apps/api/tests`                      | Tests against a separate PostgreSQL database            |
| `apps/api/Dockerfile`, `compose.yaml` | PostgreSQL and the optional local API container         |
| `infra`, `.github/workflows`          | Environment setup, live checks and CI                   |

## API

`create_app` loads settings with Pydantic Settings. Environment variables override the root `.env`. Database credentials stay in the API. The [Tortoise FastAPI integration](https://tortoise.github.io/contrib/fastapi.html) manages connections during startup and shutdown. No table is created on server startup.

`GET /health` can answer without the database. `GET /ready` runs `SELECT 1` with a three-second limit. This confirms connectivity only. It cannot tell whether every migration has run. Errors use one JSON shape.

```json
{
  "error": {
    "code": "database_unavailable",
    "message": "Database is unavailable."
  }
}
```

FastAPI builds OpenAPI from response types. Application logs include the route template, time, status and duration. Avoid logging request bodies, query strings and credentials.

Future features can have their own folders inside `app`. Put rules in plain Python functions. Keep HTTP validation and database calls outside those functions. There are no game or account rules yet.

## Database and Ronin

PostgreSQL 18 stores local data in a named volume. The API opens the database connection. Phones only call the API. The optional Compose API runs as an unprivileged user, connects to `db:5432` and keeps the probe routes off. Compose publishes the ports on the local computer only.

Pytest runs migrations twice on the temporary `test-db` service at `127.0.0.1:5433`. It sets the database name, user and address explicitly. The migration command also sets `--config` so another project's `TORTOISE_ORM` variable cannot redirect the test migrations. Tests only delete the probe they created.

The [Ronin 1.0.1 manifest](https://github.com/bubaley/fastapi-ronin/blob/v1.0.1/pyproject.toml) requires FastAPI 0.115.13 or newer and Tortoise 1.1 or newer. We use Python 3.12, Pydantic 2 and Tortoise 1.1 with asyncpg. The API pins Ronin to the Git commit for that tag so the code matches the [ViewSet guide](https://github.com/bubaley/fastapi-ronin/blob/v1.0.1/docs/viewsets/index.md). This requires Git on the development computer.

The API targets FastAPI 0.168, Pydantic 2.14 and Tortoise 1.1.9. These versions fit the declared requirements. Ronin's [own lockfile](https://github.com/bubaley/fastapi-ronin/blob/v1.0.1/uv.lock) uses older versions. Run the full PostgreSQL tests before accepting an upgrade. We use [HTTPX2 with Starlette's TestClient](https://github.com/Kludex/starlette/blob/1.10.0/starlette/testclient.py).

[Tortoise migrations](https://tortoise.github.io/migration.html) use the same configuration as the API. For example, run `uv run tortoise sqlmigrate models 0001_initial` in `apps/api` to inspect the first change. Review SQL, back up important data and test each migration before applying it. Keep existing migration history.

Only `probes/ronin.py` uses Ronin. The adapter binds separate read and write schemas to the model and registers create, list, retrieve, update and delete routes. The ID is read-only. Explicit trailing slashes keep URLs stable. Ronin groups PUT and PATCH together. The adapter registers each method separately so OpenAPI clients can identify each operation. To replace Ronin, replace this router and run the same HTTP tests. The status routes and client do not depend on it.

## Mobile

[Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/) supplies the React Native toolchain. Package versions follow the [SDK package list](https://github.com/expo/expo/blob/sdk-58/packages/expo/bundledNativeModules.json). Expo Router places the four tabs inside a stack. The connection screen opens above them only in development. The system theme selects the palette. The tab bar handles the bottom inset on tab screens.

The client checks the API address and validates JSON before returning typed data. It cancels slow calls after six seconds. TanStack Query tracks each request separately and cancels requests when a screen closes. The retry button starts fresh checks. No shared client state needs Zustand yet.

## Device checks

Run these steps in development on Android and iOS. Use the [phone setup](../../README.md#use-a-real-phone) for a physical device.

1. Visit all four tabs. Check a small screen, larger text and both system themes. Scroll to the last control. Check the camera cutout, bottom bar and back button.
2. Open **Home > Check connection**. Check the address. Expect a loading indicator, then **Connected** for both rows.
3. Stop the local API and tap **Check again**. Expect a network error. Restart it and retry. Both rows should recover.
4. To test a database failure without stopping PostgreSQL, start the local API with an unused database port. For example, from `apps/api` run `POSTGRES_PORT=1 uv run uvicorn app.main:create_app --factory --no-access-log` on a simulator. Expect a working API row and a database error. Restart with the normal settings.
5. In a release build, check that Home has no development link and opening `yomora://connection` returns to Home.

## Limits

- The sample routes have no authentication. Keep them off outside a local test.
- The client covers two small endpoints. Keep its runtime checks and API response tests in sync as the contract changes.
- Bundle checks do not test native installation, safe areas, real Wi-Fi or both color schemes. Check those on Android and iOS.
- There is no production hosting, user data, catalogue or game logic in this sprint.
