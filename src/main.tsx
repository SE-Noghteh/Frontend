import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "react-router-dom";

import { useAuthStore } from "@/store/auth/useAuthStore";
import { router } from "./routes/routes";

import "./index.css";

const queryClient = new QueryClient();

void useAuthStore.getState().restoreJobSeekerSession();

createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={queryClient}>
    <RouterProvider router={router} />
  </QueryClientProvider>
);
