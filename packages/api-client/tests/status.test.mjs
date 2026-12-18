import assert from "node:assert/strict";
import { test } from "node:test";

import { createApiClient } from "../src/index.ts";

const url = "http://127.0.0.1:8000/";

test("mobile checks both status endpoints", async (t) => {
  const statuses = { [url + "health"]: "ok", [url + "ready"]: "ready" };
  t.mock.method(globalThis, "fetch", async (address) =>
    Response.json({ status: statuses[address] }),
  );
  const api = createApiClient(url);
  assert.deepEqual(await api.health(), { status: "ok" });
  assert.deepEqual(await api.ready(), { status: "ready" });
});

test("a failed database check keeps the API error code", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json(
      {
        error: {
          code: "database_unavailable",
          message: "Database is unavailable.",
        },
      },
      { status: 503 },
    ),
  );
  await assert.rejects(createApiClient(url).ready(), {
    code: "database_unavailable",
  });
});

test("rejects invalid JSON and wrong status values", async (t) => {
  t.mock.method(globalThis, "fetch", async (address) =>
    address === url + "health"
      ? new Response("<html>")
      : Response.json({ status: "ok" }),
  );
  const api = createApiClient(url);
  await assert.rejects(api.health(), { code: "invalid_response" });
  await assert.rejects(api.ready(), { code: "invalid_response" });
});

test("bounds slow checks and respects cancellation", async (t) => {
  t.mock.method(globalThis, "fetch", async (_, { signal }) => {
    signal.throwIfAborted();
    return new Promise((_, reject) =>
      signal.addEventListener("abort", () => reject(signal.reason)),
    );
  });
  const api = createApiClient(url, 20);
  await assert.rejects(api.health(), { code: "timeout" });
  await assert.rejects(api.ready(AbortSignal.abort()), { code: "cancelled" });
});

test("rejects invalid origins before sending or displaying the address", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () =>
    Response.json({}),
  );
  for (const address of [
    "",
    "http://localhost:99999",
    "http://localhost:abc",
    "http://localhost:0",
    "http://user@localhost",
    "http://localhost?debug=1",
    "https://example.org/api",
    "file:///tmp",
  ]) {
    const client = createApiClient(address);
    await assert.rejects(client.ready(), { code: "configuration" });
    assert.equal(client.origin, undefined);
  }
  assert.equal(fetch.mock.callCount(), 0);
});

test("preserves HTTP status when a proxy returns plain text", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("Bad Gateway", { status: 502 }),
  );
  await assert.rejects(createApiClient(url).health(), {
    code: "http",
    message: "Server returned HTTP 502.",
  });
});

test("handles an IPv6 address and extra trailing slashes", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ status: "ready" }),
  );
  const client = createApiClient(" http://[::1]:8000/// ");
  await client.ready();
  assert.equal(fetch.mock.calls[0].arguments[0], "http://[::1]:8000/ready");
});

test("reports network failure", async (t) => {
  t.mock.method(globalThis, "fetch", async () => {
    throw new TypeError("network failed");
  });
  await assert.rejects(createApiClient(url).health(), { code: "network" });
});
