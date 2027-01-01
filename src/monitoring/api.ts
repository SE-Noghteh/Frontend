import * as Sentry from "@sentry/react";
import { safePath } from "./privacy";

export function reportApiFailure(url: string | undefined, method: string | undefined, status?: number) {
  const verb = (method ?? "GET").toUpperCase();
  const httpMethod = /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)$/.test(verb) ? verb : "UNKNOWN";
  const path = safePath(url ?? "/:param");
  const errorType = status ? `HTTP ${status}` : "Network error";
  Sentry.withScope(scope => {
    scope.setTag("source", "api");
    scope.setTag("http_method", httpMethod);
    scope.setTag("http_status", String(status ?? "network"));
    scope.setTag("api_path", path);
    Sentry.captureException(new Error(`API request failed: ${errorType}`));
  });
}

function isProjectApi(url: string) {
  try {
    const parsed = new URL(url, window.location.origin);
    const configured = import.meta.env.VITE_API_BASE_URL;
    const apiOrigin = configured ? new URL(configured, window.location.origin).origin : "https://senoghteh.fpna.ir";
    return (parsed.origin === window.location.origin || parsed.origin === apiOrigin || parsed.origin === "https://senoghteh.fpna.ir") &&
      /^\/(?:api|v1)(?:\/|$)/.test(parsed.pathname);
  } catch { return false; }
}

/** Observe existing fetch calls without altering their inputs, return values, cancellation or rejection. */
export async function monitorFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  const method = init?.method ?? (input instanceof Request ? input.method : "GET");
  const monitor = isProjectApi(url);
  try {
    const response = await fetch(input, init);
    if (monitor && response.status >= 500 && response.status < 600) {
      try { reportApiFailure(url, method, response.status); } catch { /* Monitoring must not change API behavior. */ }
    }
    return response;
  } catch (error) {
    const aborted = init?.signal?.aborted || (input instanceof Request && input.signal.aborted);
    const network = error instanceof TypeError && !aborted;
    const timeout = error instanceof DOMException && error.name === "TimeoutError";
    if (monitor && (network || timeout) && navigator.onLine) {
      try { reportApiFailure(url, method); } catch { /* Preserve original failure. */ }
    }
    throw error;
  }
}
