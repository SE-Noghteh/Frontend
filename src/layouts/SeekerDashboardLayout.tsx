import { isMinor } from "@/components/features/Profile/profileFields";
import { loginDestination } from "@/services/api/session";
import { useAccountApproval } from "@/hooks/useAccountApproval";
import { Button } from "@/components/ui/Button";
/**
 * Layout of the job-seeker dashboard: top bar + sidebar (bottom bar and drawer on phones) + page content.
 */

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";

import { Header } from "@/components/shared/Header/Header";
import { Sidebar } from "@/components/shared/Sidebar/Sidebar";
import { ToastViewport } from "@/components/ui/ToastViewport";
import {
  SEEKER_MORE_KEY,
  seekerBottomBarItems,
  seekerRoutes,
  seekerSidebarItems,
} from "@/data/seekerSidebarItems";
import { logout as logoutJobSeeker } from "@/services/Auth/JobSeeker/jobSeekerAuthService";
import { useSidebar } from "@/hooks/useSidebar";
import { useAuthStore, useIsAuthenticatedJobSeeker } from "@/store/auth/useAuthStore";

/** Which sidebar item the current URL belongs to. */
function getActiveKey(pathname: string): string {
  if (pathname.startsWith("/seeker/internships")) return "internships";
  if (pathname.startsWith("/seeker/support")) return "support";
  if (pathname.startsWith("/seeker/agreements")) return "agreements";
  if (pathname.startsWith("/seeker/profile")) return "profile";
  if (pathname.startsWith("/seeker/calendar")) return "calendar";
  if (pathname.startsWith("/seeker/wallet")) return "wallet";
  if (pathname.startsWith("/seeker/passport")) return "passport";
  if (pathname.startsWith("/seeker/requests")) return "requests";
  if (
    pathname.startsWith("/seeker/ads") ||
    pathname.startsWith("/seeker/opportunities")
  ) {
    return "ads";
  }
  if (pathname.startsWith("/seeker/collabs")) return "collabs";
  return "home";
}

export default function SeekerDashboardLayout() {
  const approval = useAccountApproval("jobseeker");
  const queryClient = useQueryClient();
  const logoutLocal = useAuthStore((state) => state.logout);
  const canAccess = useIsAuthenticatedJobSeeker();
  const isRestoring = useAuthStore((state) => state.isRestoringJobSeeker);
  const user = useAuthStore((state) => state.user);
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  const { isDesktop, collapsed, drawerOpen, expanded, toggle, closeDrawer } = useSidebar();
  useEffect(() => () => closeDrawer(), [closeDrawer]);

  const returnTo = new URLSearchParams({ returnTo: pathname + search + hash });
  if (isRestoring) return <div aria-busy="true" className="min-h-svh bg-background-page" />;
  if (!canAccess || !user) {
    const login = loginDestination("jobseeker");
    return <Navigate to={login.includes("?") ? login : login + "?" + returnTo} replace />;
  }
  if (approval.isPending) return <div aria-busy="true" className="min-h-svh bg-background-page" />;
  if (approval.isError) return <div dir="rtl" className="grid min-h-svh place-content-center gap-4 bg-background-page p-6">
    <p role="alert">دریافت وضعیت حساب ناموفق بود.</p>
    <Button onClick={() => void approval.refetch()}>تلاش دوباره</Button>
  </div>;
  if (!approval.approved) return <Navigate to={`/jobseekerlogin/review?${returnTo}`} replace />;

  const seekerData = approval.data && "data" in approval.data ? approval.data.data : undefined;
  const showParent = !!seekerData && isMinor({ ...user, ...seekerData });
  const visibleSidebarItems = seekerSidebarItems.filter(item => item.key !== "parent" || showParent);
  const activeKey = getActiveKey(pathname);
  const bottomBarKeys = seekerBottomBarItems.map((item) => item.key);
  // On phones the bar shows "more" as active when the page lives inside the drawer.
  const shownKey = isDesktop || drawerOpen || bottomBarKeys.includes(activeKey) ? activeKey : SEEKER_MORE_KEY;

  const handleSelect = (key: string) => {
    if (key === SEEKER_MORE_KEY) {
      toggle();
      return;
    }
    const target = seekerRoutes[key];
    if (target) navigate(target);
  };

  const handleLogout = async () => {
    try {
      await logoutJobSeeker();
    } catch {
      // Even if server revocation fails, clear this browser's session.
    } finally {
      logoutLocal();
      queryClient.clear();
      navigate("/", { replace: true });
    }
  };

  return (
    <div className="min-h-svh bg-background-page text-text-primary" dir="rtl">
      <Header onMenuToggle={toggle} menuExpanded={expanded} onDashboardLogout={handleLogout} homeSearch={activeKey === "home" && /^\/seeker\/?$/.test(pathname) ? { to: "/seeker/ads", placeholder: "جست‌وجو در آگهی‌های کاری و کارآموزی" } : undefined} />
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 p-4 pb-24 lg:gap-6 lg:p-6">
        <div className="flex items-start gap-6">
          <Sidebar
            items={activeKey === "home" ? visibleSidebarItems.map(item => ({...item,badge:undefined})) : visibleSidebarItems}
            bottomItems={activeKey === "home" ? seekerBottomBarItems.map(item => ({...item,badge:undefined})) : seekerBottomBarItems}
            activeKey={shownKey}
            onSelect={handleSelect}
            collapsed={collapsed}
            drawerOpen={drawerOpen}
            onDrawerClose={closeDrawer}
            className="sticky top-6 min-h-[calc(100svh-7.5rem)] self-start"
          />
          <main className="min-w-0 flex-1">
            <Outlet />
          </main>
        </div>
      </div>

      <ToastViewport placement="bottom-right" theme="seeker" />
    </div>
  );
}
