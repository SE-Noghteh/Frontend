import "./instrument";
import { startSessionMonitor, isSessionRedirecting, SESSION_ENDED_EVENT, type SessionRole } from "@/services/api/session";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, isRouteErrorResponse } from "react-router-dom";
import axios from "axios";
import { AppErrorBoundary } from "@/components/features/Error/AppErrorBoundary";
import { startMonitoringIdentity } from "@/monitoring/identity";

import { useParentAuthStore } from "@/store/auth/useParentAuthStore";
import { useAuthStore } from "@/store/auth/useAuthStore";
import { router } from "./routes/routes";

import "./index.css";
import * as Sentry from "@sentry/react";

const queryClient = new QueryClient({ defaultOptions: { queries: {
  retry: (failureCount, error) => {
    const status = (error as { response?: { status?: number } })?.response?.status;
    return status !== 401 && status !== 403 && failureCount < 3;
  },
} } });

function onSessionEnded(event: Event) {
  const role = (event as CustomEvent<SessionRole>).detail;
  queryClient.clear();
  if (role === "parent") useParentAuthStore.setState({ parent: null, isAuthenticated: false });
  else if (useAuthStore.getState().user?.role === role || (role === "jobseeker" && useAuthStore.getState().isRestoringJobSeeker)) {
    useAuthStore.setState({ user: null, isAuthenticated: false, isRestoringJobSeeker: false });
  }
}
window.addEventListener(SESSION_ENDED_EVENT, onSessionEnded);

const stopMonitoringIdentity = startMonitoringIdentity();
const stopSessionMonitor = startSessionMonitor();
if (import.meta.hot) import.meta.hot.dispose(() => {
  stopMonitoringIdentity();
  stopSessionMonitor();
  window.removeEventListener(SESSION_ENDED_EVENT, onSessionEnded);
});
if (!isSessionRedirecting()) {
  void useAuthStore.getState().restoreJobSeekerSession();

  createRoot(document.getElementById("root")!, {
    onUncaughtError: Sentry.reactErrorHandler(),
    onCaughtError: Sentry.reactErrorHandler(),
    onRecoverableError: Sentry.reactErrorHandler(),
  }).render(
    <AppErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} onError={(error, info) => {
          // React render errors are already captured by createRoot handlers.
          if (info.errorInfo || axios.isAxiosError(error)) return;
          if (isRouteErrorResponse(error) || error instanceof Response) {
            if (error.status < 500 || error.status >= 600) return;
            Sentry.captureException(new Error("Route request failed: HTTP " + error.status), {
              tags: { source: "router", http_status: String(error.status) },
            });
            return;
          }
          Sentry.captureException(error instanceof Error ? error : new Error("Unexpected route error"), {
            tags: { source: "router" },
          });
        }} />
      </QueryClientProvider>
    </AppErrorBoundary>
  );
}
