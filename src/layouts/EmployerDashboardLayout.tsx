import { useDashboardScrollTop } from "@/hooks/useDashboardScrollTop";
/** Reuse the public header, keeping the existing responsive dashboard sidebar. */
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Header } from "@/components/shared/Header/Header";
import { Sidebar } from "@/components/shared/Sidebar/Sidebar";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { Button } from "@/components/ui/Button";
import { SectionCard } from "@/components/ui/SectionCard";
import { employerSidebarItems, employerBottomBarItems } from "@/data/employerSidebarItems";
import { useSidebar } from "@/hooks/useSidebar";
import { useToastStore } from "@/store/ui/useToastStore";
import { getEmployerSignupTracking } from "@/services/Auth/employerAuthService";
import { employerReviewOptions } from "@/services/Auth/accountReviewQueries";
import { getRoleToken } from "@/services/api/session";
import "@/styles/employerDashboard.css";

const employerRoutes: Record<string, string> = { home: "/employer", profile: "/employer/profile", ads: "/employer/ads", agreements: "/employer/agreements", collabs: "/employer/collabs", internships: "/employer/internships", chat: "/employer/chat", calendar: "/employer/calendar", wallet: "/employer/wallet", support: "/employer/support" };
function getActiveKey(pathname: string): string {
  if (pathname.startsWith("/employer/internships")) return "internships";
  if (pathname.startsWith("/employer/support")) return "support";
  if (pathname.startsWith("/employer/agreements")) return "agreements";
  if (pathname.startsWith("/employer/profile")) return "profile";
  // Collaboration detail URLs remain compatible with links from the ads page.
  if (/^\/employer\/(?:collabs(?:\/|$)|ads\/[^/]+\/collaboration(?:\/|$))/.test(pathname)) return "collabs";
  if (/^\/employer\/ads(?:\/|$)/.test(pathname)) return "ads";
  if (/^\/employer\/chat(?:\/|$)/.test(pathname)) return "chat";
  if (pathname.startsWith("/employer/calendar")) return "calendar";
  if (pathname.startsWith("/employer/wallet")) return "wallet";
  return "home";
}
export default function EmployerDashboardLayout() {
  const { pathname, search, hash } = useLocation();
  const token = getRoleToken("employer");
  const review = useQuery(employerReviewOptions(token));
  const params = new URLSearchParams({ returnTo: pathname + search + hash });
  const statusPath = `/employer/status?${params}`;

  if (!token) {
    return <Navigate to={getEmployerSignupTracking() ? statusPath : `/employerlogin?${params}`} replace />;
  }
  if (review.isPending) return <div aria-busy="true" className="min-h-svh bg-background-page" />;
  if (review.isError) {
    return (
      <div className="mx-auto max-w-lg p-6" dir="rtl">
        <SectionCard>
          <p role={review.isError ? "alert" : "status"} className="text-label text-text-secondary">
            دریافت وضعیت حساب ناموفق بود.
          </p>
          {review.isError && (
            <Button className="mt-4" onClick={() => void review.refetch()} disabled={review.isFetching}>
              تلاش دوباره
            </Button>
          )}
        </SectionCard>
      </div>
    );
  }
  if (review.data.status !== "approved") return <Navigate to={statusPath} replace />;

  return <EmployerDashboard />;
}

function EmployerDashboard() {
  useDashboardScrollTop();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { collapsed, drawerOpen, expanded, toggle, closeDrawer } = useSidebar();
  useEffect(() => () => closeDrawer(), [closeDrawer]);
  const showToast = useToastStore(state => state.showToast);
  const handleSelect = (key: string) => {
    const target = employerRoutes[key];
    if (target) { navigate(target); return; }
    showToast({tone:"error",title:"این بخش هنوز در حال توسعه است",description:"در نسخه فعلی صفحات آگهی‌ها و کیف پول در دسترس هستند."});
  };
  return <div className="employer-dashboard min-h-svh bg-background-page text-text-primary" dir="rtl">
    <Header onMenuToggle={toggle} menuExpanded={expanded} homeSearch={/^\/employer\/?$/.test(pathname) ? {to:"/employer/ads",placeholder:"جست‌وجو در آگهی‌های من"}:undefined} />
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 p-4 pb-24 lg:gap-6 lg:p-6">
      <div className="flex items-start gap-6">
        <Sidebar items={getActiveKey(pathname)==="home"?employerSidebarItems.map(item=>({...item,badge:undefined})):employerSidebarItems} bottomItems={getActiveKey(pathname)==="home"?employerBottomBarItems.map(item=>({...item,badge:undefined})):employerBottomBarItems} activeKey={getActiveKey(pathname)} onSelect={handleSelect} collapsed={collapsed} drawerOpen={drawerOpen} onDrawerClose={closeDrawer} className="sticky top-6 min-h-[calc(100svh-7.5rem)] self-start" />
        <main className="min-w-0 flex-1"><Outlet /></main>
      </div>
    </div>
    <ToastViewport placement="bottom-right" />
  </div>;
}
