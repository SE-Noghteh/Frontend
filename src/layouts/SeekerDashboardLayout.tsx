import { loginDestination } from "@/services/api/session";
/**
 * Layout of the job-seeker dashboard: top bar + sidebar (bottom bar and drawer on phones) + page content.
 */

import { useQueryClient } from "@tanstack/react-query";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";

import { SeekerParentFooter } from "@/components/features/Seeker/SeekerParentFooter";
import { DashboardHeader } from "@/components/shared/DashboardHeader/DashboardHeader";
import { Sidebar } from "@/components/shared/Sidebar/Sidebar";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { useSeekerIdentity } from "@/hooks/useSeekerCollaboration";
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
  const queryClient = useQueryClient();
  const logoutLocal = useAuthStore((state) => state.logout);
  const canAccess = useIsAuthenticatedJobSeeker();
  const isRestoring = useAuthStore((state) => state.isRestoringJobSeeker);
  const user = useAuthStore((state) => state.user);
  const identity = useSeekerIdentity();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { isDesktop, drawerOpen, toggle, closeDrawer } = useSidebar();

  if (isRestoring) {
    return (
      <div role="status" className="grid min-h-svh place-items-center bg-background-page text-label text-text-secondary">
        در حال بررسی وضعیت ورود...
      </div>
    );
  }

  if (!canAccess || !user) {
    return <Navigate to={loginDestination("jobseeker")} replace />;
  }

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
    <div className="min-h-svh bg-background-page text-text-primary">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 p-4 pb-24 lg:gap-6 lg:p-6">
        <DashboardHeader
          userName={user.fullName}
          userEmail={user.email}
          userRoleLabel="کارجو"
          role="seeker"
          homeTo="/"
          onLogout={handleLogout}
        />

        <div className="flex items-start gap-6">
          <Sidebar
            items={seekerSidebarItems}
            bottomItems={seekerBottomBarItems}
            activeKey={shownKey}
            onSelect={handleSelect}
            drawerOpen={drawerOpen}
            onDrawerClose={closeDrawer}
            footer={identity.data?.parent_connected ? <SeekerParentFooter parent={{ name: "والد متصل", relation: identity.data.parent_relationship ?? "", phone: "" }} /> : undefined}
            className="sticky top-6 min-h-[calc(100svh-7.5rem)] self-start"
          />
          <main className="min-w-0 flex-1">
            <Outlet />
          </main>
        </div>
      </div>

      <ToastViewport />
    </div>
  );
}
