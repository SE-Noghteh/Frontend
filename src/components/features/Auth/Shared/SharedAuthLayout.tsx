
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

import { AuthImagePanel } from "@/components/features/Auth/AuthImagePanel";
import { SharedAuthTabs, type AuthTab } from "./SharedAuthTabs";
import { ToastViewport } from "@/components/ui/ToastViewport";

import "./authForms.css";

export type AuthRole =
  | "parent"
  | "jobseeker"
  | "employer"
  | "admin";

interface SharedAuthLayoutProps {
  children: ReactNode;
  activeTab?: AuthTab;
  role: AuthRole;
  onTabChange?: (tab: AuthTab) => void;
  hideTabs?: boolean;
}

function BrandHeader() {
  return (
    <header
      className="flex h-16 shrink-0 items-center justify-between gap-3 bg-white px-5 lg:px-8"
      dir="rtl"
    >
      <Link
        to="/"
        className="flex items-center"
        aria-label="صفحه اصلی زدلنسر"
      >
        <img
          src="/images/ZedlancerLogo.svg"
          alt="زدلنسر"
          className="h-7 w-auto"
        />
      </Link>

      <Link
        to="/"
        className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-action-primary px-3 text-caption font-medium text-action-primary hover:bg-info-soft focus-visible:outline-2 focus-visible:outline-action-primary"
      >
        <ArrowRight size={16} aria-hidden="true" />
        بازگشت به خانه
      </Link>
    </header>
  );
}

export function SharedAuthLayout({
  children,
  activeTab,
  hideTabs = false,
  role,
  onTabChange,
}: SharedAuthLayoutProps) {
  const isAdmin = role === "admin";

  return (
    <div
      className="shared-auth-layout flex min-h-dvh w-full flex-col bg-white lg:h-dvh lg:min-h-0 lg:overflow-hidden"
      dir="ltr"
    >
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row lg:overflow-hidden">
        <section
          className="order-2 flex w-full flex-col bg-white lg:order-1 lg:h-full lg:min-h-0 lg:w-[59.375%] lg:overflow-hidden"
          dir="rtl"
        >
          <div className="hidden shrink-0 lg:block">
            <BrandHeader />
          </div>

          <div
            data-auth-scroll
            className="mx-auto flex min-h-0 w-full max-w-[760px] flex-1 flex-col px-5 py-3 sm:px-8 lg:overflow-y-auto lg:overscroll-contain lg:px-12 lg:py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {!hideTabs && !isAdmin && activeTab && (
              <div className="shrink-0">
                <SharedAuthTabs
                  active={activeTab}
                  role={role}
                  onTabChange={onTabChange}
                />
              </div>
            )}

            <div className="flex flex-1 flex-col pt-3 pb-6">
              {children}
            </div>
          </div>

          <footer
            className="flex min-h-11 shrink-0 items-center justify-between gap-4 bg-action-primary px-5 py-2 text-caption text-white sm:px-8"
            dir="rtl"
          >
            <span>
              {isAdmin
                ? "زدلنسر؛ پنل مدیریت سیستم"
                : role === "parent"
                  ? "زدلنسر؛ شروع راه امن خانواده"
                  : "زدلنسر؛ شروع راه تو"}
            </span>

            <Link
              to="/support"
              className="font-medium text-brand-peach hover:underline"
            >
              نیاز به راهنمایی داری؟
            </Link>
          </footer>
        </section>

        <aside className="relative order-1 flex w-full shrink-0 flex-col overflow-hidden bg-white lg:order-2 lg:h-dvh lg:min-h-0 lg:w-[40.625%]">
          <div className="shrink-0 lg:hidden">
            <BrandHeader />
          </div>

          <div className="relative h-48 w-full overflow-hidden lg:h-full lg:min-h-0 lg:flex-1">
            <AuthImagePanel userType={role} />
          </div>
        </aside>
      </div>

      <ToastViewport />
    </div>
  );
}
