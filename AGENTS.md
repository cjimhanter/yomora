# Working on Yomora

Yomora is a mobile-first project for manga readers. Use simple English in explanations.
Keep the project a modular monolith. Ask before a major architecture change.

## Before editing

- Inspect existing files and Git status. Keep other people's work.
- Start a bug fix by reproducing the user experience end to end. Add a regression test.
- Read the relevant package documentation and check the installed version.
- Prefer simple, reliable, maintainable code. Avoid unnecessary dependencies, Redis and Kubernetes.
- Keep work within the requested feature. Do not implement future product ideas by default.

## Boundaries

- Put API code in `apps/api/app`. Keep business rules independent of FastAPI, Tortoise and Ronin. Only the development adapter in `probes/ronin.py` imports Ronin.
- Use Tortoise migrations. Review SQL before applying schema changes. Never reset a database or use automatic schema generation. Run CRUD tests only on the disposable test service.
- Use Expo Router under `apps/mobile/src/app`, strict TypeScript and the shared client in `packages/api-client`. Use TanStack Query for server state. Add Zustand only for shared client state that needs it.
- Keep private values out of source, logs and client builds. Expo public variables are readable by anyone with the app. Keep probes off when sharing the API.
- Never edit generated files or CHANGELOG.md by hand. Use uv and pnpm to update their lockfiles.
- Keep the MIT license unchanged unless the owner approves. Do not push without permission or add an agent co-author to commits. Use a plain dash in text.

## Verification

Follow the README. Run Ruff, Pytest, Prettier, ESLint, TypeScript, client tests and the live check. Run ShellCheck on changed Bash scripts. Verify both mobile bundles after dependency or routing changes. Follow the [device checks](docs/architecture/README.md#device-checks). Fix visible defects and flaky tests. Report every failed or unavailable check.
