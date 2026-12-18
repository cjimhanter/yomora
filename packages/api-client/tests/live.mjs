import assert from "node:assert/strict";
import { createApiClient } from "../src/index.ts";

const api = createApiClient(
  process.env.EXPO_PUBLIC_API_URL ?? "http://127.0.0.1:8000",
);
assert.deepEqual(await api.health(), { status: "ok" });
assert.deepEqual(await api.ready(), { status: "ready" });
console.log("The API and PostgreSQL answered both mobile checks.");
