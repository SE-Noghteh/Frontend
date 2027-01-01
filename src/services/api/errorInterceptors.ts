
import axios, { type AxiosInstance } from "axios";
import * as Sentry from "@sentry/react";
import { reportApiFailure } from "@/monitoring/api";

const errorPages: Record<number, string> = {
  403: "/error/403",
  500: "/error/500",
  502: "/error/502",
  503: "/error/503",
};

function reportApiError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false;
  if (axios.isCancel(error)) return false;

  const status = error.response?.status;

  const isServerError =
    typeof status === "number" &&
    status >= 500 &&
    status < 600;

  const isNetworkError =
    !error.response &&
    ["ERR_NETWORK", "ECONNABORTED", "ETIMEDOUT"]
      .includes(error.code ?? "");

  if (!isServerError && !isNetworkError) {
    return false;
  }

  if (
    isNetworkError &&
    typeof navigator !== "undefined" &&
    !navigator.onLine
  ) {
    return false;
  }

  reportApiFailure(error.config?.url, error.config?.method, status);

  return true;
}

/**
 * Redirects to the matching error page.
 */
export function redirectToErrorPage(
  status: number,
  includeForbidden = false,
) {
  const targetPath =
    status === 403 && !includeForbidden
      ? undefined
      : errorPages[status];

  if (!targetPath || typeof window === "undefined") return;

  const currentPath = window.location.pathname;

  if (currentPath.startsWith("/error/")) return;
  if (currentPath === targetPath) return;

  window.location.replace(targetPath);
}

export function attachGlobalErrorInterceptor(
  client: AxiosInstance,
  { redirectOnError = true } = {},
) {
  client.interceptors.response.use(
    (response) => response,

    async (error: unknown) => {
      const status = axios.isAxiosError(error)
        ? error.response?.status
        : undefined;

      try {
        const reported = reportApiError(error);

        if (
            redirectOnError &&
            reported &&
            typeof status === "number" &&
            [500, 502, 503].includes(status)
          ) {
            await Sentry.flush(500);
          }
      } catch {
        // Monitoring must not interrupt API error handling.
      }

      if (redirectOnError && typeof status === "number") {
        redirectToErrorPage(status);
      }

      return Promise.reject(error);
    },
  );
}
