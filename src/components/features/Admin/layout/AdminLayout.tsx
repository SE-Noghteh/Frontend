import { getRoleToken, loginDestination } from "@/services/api/session";

import { Navigate, Outlet, useLocation } from "react-router-dom";

import { AdminHeader } from "./AdminHeader";
import { AdminFooter } from "./AdminFooter";

export function AdminLayout() {
  const location = useLocation();
  if (!getRoleToken("admin")) {
    const login = loginDestination("admin");
    return <Navigate to={login.includes("?") ? login : login+"?"+new URLSearchParams({returnTo:location.pathname+location.search+location.hash})} replace />;
  }
  return (
    <div
      dir="rtl"
      className="flex min-h-screen flex-col bg-background-page"
    >
      <AdminHeader />

      <div aria-hidden="true" className="h-20 shrink-0" />

      <main className="flex w-full flex-1 flex-col">
        <Outlet />
      </main>

      <AdminFooter />
    </div>
  );
}
