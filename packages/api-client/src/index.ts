export type Health = { status: "ok" };
export type Readiness = { status: "ready" };

export class ApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseOrigin(value: string): string | undefined {
  const address = value.trim().replace(/\/+$/, "");
  if (!/^https?:\/\/[^\s/?#@\\]+$/i.test(address)) return undefined;
  try {
    const url = new URL(address);
    return url.port === "0" ? undefined : url.origin;
  } catch {
    return undefined;
  }
}

export function createApiClient(baseUrl: string, timeoutMs = 6000) {
  const origin = parseOrigin(baseUrl);

  async function get<T extends string>(
    path: string,
    expected: T,
    signal?: AbortSignal,
  ): Promise<{ status: T }> {
    if (!origin) {
      throw new ApiError("configuration", "Check EXPO_PUBLIC_API_URL.");
    }
    const controller = new AbortController();
    const cancel = () => controller.abort();
    if (signal?.aborted) cancel();
    signal?.addEventListener("abort", cancel);
    const timer = setTimeout(cancel, timeoutMs);
    try {
      const response = await fetch(origin + path, {
        signal: controller.signal,
      });
      const body: unknown = await response.json().catch((error: unknown) => {
        // A proxy may return HTML or plain text on failure.
        if (!response.ok && error instanceof SyntaxError) return null;
        throw error;
      });
      if (!response.ok) {
        if (
          isRecord(body) &&
          isRecord(body.error) &&
          typeof body.error.code === "string" &&
          typeof body.error.message === "string"
        ) {
          throw new ApiError(body.error.code, body.error.message);
        }
        throw new ApiError(
          "http",
          "Server returned HTTP " + response.status + ".",
        );
      }
      if (!isRecord(body) || body.status !== expected) {
        throw new ApiError("invalid_response", "Unexpected server response.");
      }
      return { status: expected };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (signal?.aborted) throw new ApiError("cancelled", "Check cancelled.");
      if (controller.signal.aborted)
        throw new ApiError("timeout", "Server took too long to answer.");
      if (error instanceof SyntaxError)
        throw new ApiError(
          "invalid_response",
          "Expected JSON from the server.",
        );
      throw new ApiError(
        "network",
        "Cannot reach the server. Check Wi-Fi and the API address.",
      );
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
    }
  }

  return {
    origin,
    health: (signal?: AbortSignal): Promise<Health> =>
      get("/health", "ok", signal),
    ready: (signal?: AbortSignal): Promise<Readiness> =>
      get("/ready", "ready", signal),
  };
}
