import type { AxiosInstance } from "axios";

const errorPages: Record<number, string> = {
  403: "/error/403",
  500: "/error/500",
  502: "/error/502",
  503: "/error/503",
};

/**
 * Redirects to the matching error page.
 * By default, only server infrastructure errors are redirected.
 * Forbidden errors require explicit opt-in because some 403 responses
 * represent business-specific conditions.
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

export function attachGlobalErrorInterceptor(client: AxiosInstance) {
  client.interceptors.response.use(
    (response) => response,
    (error: unknown) => {
      const status =
        typeof error === "object" && error !== null && "response" in error
          ? (error as { response?: { status?: number } }).response?.status
          : undefined;

      if (typeof status === "number") {
        redirectToErrorPage(status);
      }

      return Promise.reject(error);
    },
  );
}
