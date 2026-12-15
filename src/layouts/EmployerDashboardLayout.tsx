/** Reuse the public header, keeping the existing responsive dashboard sidebar. */
import { useEffect } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Header } from "@/components/shared/Header/Header";
import { Sidebar } from "@/components/shared/Sidebar/Sidebar";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { employerSidebarItems, employerBottomBarItems } from "@/data/employerSidebarItems";
import { useSidebar } from "@/hooks/useSidebar";
import { useToastStore } from "@/store/ui/useToastStore";
import "@/styles/employerDashboard.css";

const employerRoutes: Record<string, string> = { home: "/employer", ads: "/employer/ads", collabs: "/employer/collabs", chat: "/employer/chat", calendar: "/employer/calendar", wallet: "/employer/wallet", support: "/support" };
function getActiveKey(pathname: string): string {
  // Collaboration detail URLs remain compatible with links from the ads page.
  if (/^\/employer\/(?:collabs(?:\/|$)|ads\/[^/]+\/collaboration(?:\/|$))/.test(pathname)) return "collabs";
  if (/^\/employer\/ads(?:\/|$)/.test(pathname)) return "ads";
  if (/^\/employer\/chat(?:\/|$)/.test(pathname)) return "chat";
  if (pathname.startsWith("/employer/calendar")) return "calendar";
  if (pathname.startsWith("/employer/wallet")) return "wallet";
  return "home";
}
export default function EmployerDashboardLayout() {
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
