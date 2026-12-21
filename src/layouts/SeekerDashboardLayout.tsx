import { loginDestination } from "@/services/api/session";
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
import { calculatePersianAge } from "@/utils/calculatePersianAge";

import { useSignupReview } from "@/hooks/JobSeeker/useRegistrationReview";

function getActiveKey(pathname: string): string {
  if (pathname.startsWith("/seeker/calendar")) return "calendar";
  if (pathname.startsWith("/seeker/passport")) return "passport";
  if (pathname.startsWith("/seeker/requests")) return "requests";
  if (
    pathname.startsWith("/seeker/ads") ||
    pathname.startsWith("/seeker/opportunities")
  ) {
    return "ads";
  }
  if (pathname.startsWith("/seeker/collabs")) return "collabs";
  if (pathname.startsWith("/seeker/parent")) return "parent";
  return "home";
}

export default function SeekerDashboardLayout() {
  const queryClient = useQueryClient();
  const logoutLocal = useAuthStore((state) => state.logout);
  const canAccess = useIsAuthenticatedJobSeeker();
  const isRestoring = useAuthStore((state) => state.isRestoringJobSeeker);
  const user = useAuthStore((state) => state.user);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const {
    isDesktop,
    collapsed,
    drawerOpen,
    expanded,
    toggle,
    closeDrawer,
  } = useSidebar();

  const {
    data: signupReview,
  } = useSignupReview();

  const age = calculatePersianAge(signupReview?.data?.birth_date);
  const isParentRequired = age !== null && age < 18;

  useEffect(() => {
    return () => closeDrawer();
  }, [closeDrawer]);

  if (isRestoring) {
    return (
      <div
        role="status"
        className="grid min-h-svh place-items-center bg-background-page text-label text-text-secondary"
      >
        در حال بررسی وضعیت ورود...
      </div>
    );
  }

  if (!canAccess || !user) {
    return <Navigate to={loginDestination("jobseeker")} replace />;
  }

  const activeKey = getActiveKey(pathname);
  const bottomBarKeys = seekerBottomBarItems.map((item) => item.key);

  const shownKey =
    isDesktop || drawerOpen || bottomBarKeys.includes(activeKey)
      ? activeKey
      : SEEKER_MORE_KEY;

  const handleSelect = (key: string) => {
    if (key === SEEKER_MORE_KEY) {
      toggle();
      return;
    }

    if (key === "parent" && !isParentRequired) {
      navigate("/seeker");
      return;
    }

    const target = seekerRoutes[key];

    if (target) {
      navigate(target);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutJobSeeker();
    } catch {
    } finally {
      logoutLocal();
      queryClient.clear();
      navigate("/", { replace: true });
    }
  };

  const visibleSidebarItems = seekerSidebarItems
    .filter((item) => item.key !== "parent" || isParentRequired)
    .map((item) =>
      activeKey === "home" ? { ...item, badge: undefined } : item
    );

  const visibleBottomBarItems =
    activeKey === "home"
      ? seekerBottomBarItems.map((item) => ({
          ...item,
          badge: undefined,
        }))
      : seekerBottomBarItems;

  return (
    <div className="min-h-svh bg-background-page text-text-primary" dir="rtl">
      <Header
        onMenuToggle={toggle}
        menuExpanded={expanded}
        onDashboardLogout={handleLogout}
        homeSearch={
          activeKey === "home" && /^\/seeker\/?$/.test(pathname)
            ? {
                to: "/seeker/ads",
                placeholder: "جست‌وجو در آگهی‌های کاری و کارآموزی",
              }
            : undefined
        }
      />

      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 p-4 pb-24 lg:gap-6 lg:p-6">
        <div className="flex items-start gap-6">
          <Sidebar
            items={visibleSidebarItems}
            bottomItems={visibleBottomBarItems}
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

      <ToastViewport placement="bottom-right" />
    </div>
  );
}