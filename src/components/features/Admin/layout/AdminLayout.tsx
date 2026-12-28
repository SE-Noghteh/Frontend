import { useDashboardScrollTop } from "@/hooks/useDashboardScrollTop";
import { useEffect } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

import { Footer } from "@/components/shared/Footer/Footer";
import { Header } from "@/components/shared/Header/Header";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { useSidebar } from "@/hooks/useSidebar";
import { useToastStore } from "@/store/ui/useToastStore";

import { AdminSidebar } from "./AdminSidebar";

const adminRoutes: Record<string, string> = {
  dashboard: "/admin",
  "job-seekers": "/admin/job-seekers",
  employers: "/admin/employers",
  parents: "/admin/parents",
  support: "/admin/tickets",
  payments: "/admin/finance",
};

function getActiveKey(pathname: string): string {
  if (pathname.startsWith("/admin/job-seekers")) {
    return "job-seekers";
  }

  if (pathname.startsWith("/admin/employers")) {
    return "employers";
  }

  if (pathname.startsWith("/admin/parents")) {
    return "parents";
  }

  if (pathname === "/admin/finance") return "payments";

  if (pathname.startsWith("/admin/tickets")) {
    return "support";
  }

  if (pathname === "/admin" || pathname === "/admin/") {
    return "dashboard";
  }

  if (pathname.startsWith("/admin")) {
    return "dashboard";
  }

  return "dashboard";
}

export function AdminLayout() {
  useDashboardScrollTop();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const {
    collapsed,
    drawerOpen,
    expanded,
    toggle,
    closeDrawer,
  } = useSidebar();

  const showToast = useToastStore((state) => state.showToast);

  useEffect(() => {
    return () => closeDrawer();
  }, [closeDrawer]);

  const activeKey = getActiveKey(pathname);

  const handleSelect = (key: string) => {
    const target = adminRoutes[key];

    if (target) {
      navigate(target);
      return;
    }

    showToast({
      tone: "error",
      title: "این بخش هنوز در حال توسعه است",
      description: "این قسمت در نسخه فعلی پنل مدیریت در دسترس نیست.",
    });
  };

  return (
    <div
      dir="rtl"
      className="flex min-h-svh flex-col bg-background-page text-text-primary"
    >
      <Header
        onMenuToggle={toggle}
        menuExpanded={expanded}
      />

      <main className="flex w-full flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 p-4 pb-24 lg:gap-6 lg:p-6">
          <div className="flex items-start gap-6">
            <AdminSidebar
              activeKey={activeKey}
              onSelect={handleSelect}
              collapsed={collapsed}
              drawerOpen={drawerOpen}
              onDrawerClose={closeDrawer}
            />

            <div className="min-w-0 flex-1">
              <Outlet />
            </div>
          </div>
        </div>
      </main>

      <ToastViewport placement="bottom-right" />

      <Footer />
    </div>
  );
}