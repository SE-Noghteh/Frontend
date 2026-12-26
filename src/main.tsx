import { startSessionMonitor, isSessionRedirecting, SESSION_ENDED_EVENT, type SessionRole } from "@/services/api/session";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "react-router-dom";

import { useParentAuthStore } from "@/store/auth/useParentAuthStore";
import { useAuthStore } from "@/store/auth/useAuthStore";
import { router } from "./routes/routes";

import "./index.css";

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

const stopSessionMonitor = startSessionMonitor();
if (import.meta.hot) import.meta.hot.dispose(() => { stopSessionMonitor(); window.removeEventListener(SESSION_ENDED_EVENT, onSessionEnded); });
if (!isSessionRedirecting()) {
  void useAuthStore.getState().restoreJobSeekerSession();

  createRoot(document.getElementById("root")!).render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
