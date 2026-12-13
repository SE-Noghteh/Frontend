
import { Outlet } from "react-router-dom";

import { AdminHeader } from "./AdminHeader";
import { AdminFooter } from "./AdminFooter";

export function AdminLayout() {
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
