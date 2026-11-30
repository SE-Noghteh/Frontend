
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { AuthImagePanel } from "@/components/features/Auth/AuthImagePanel";
import { ParentAuthTabs } from "@/components/features/Auth/Parent/ParentAuthTabs";
import { ToastViewport } from "@/components/ui/ToastViewport";

import "./parentAuthNoRequiredStars.css";

interface ParentAuthLayoutProps {
  children: ReactNode;
  activeTab: "login" | "signup";
  hideTabs?: boolean;
}

function BrandHeader() {
  return (
    <header
      className="flex h-16 shrink-0 items-center bg-white px-5 lg:px-8"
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
    </header>
  );
}

export function ParentAuthLayout({
  children,
  activeTab,
  hideTabs = false,
}: ParentAuthLayoutProps) {
  return (
    <div
      className="
        parent-auth-layout
        flex min-h-dvh w-full flex-col bg-white
        lg:h-dvh lg:min-h-0 lg:overflow-hidden
      "
    >

      {/* Main content */}
      <div
        className="
          flex min-h-0 flex-1 flex-col
          lg:flex-row lg:overflow-hidden
        "
        dir="ltr"
      >

        {/* Form section */}
        <section
          className="
            order-2 flex w-full flex-col bg-white
            lg:order-1 lg:h-full lg:min-h-0
            lg:w-[59.375%] lg:overflow-hidden
          "
          dir="rtl"
        >

          {/* Desktop header */}
          <div className="hidden shrink-0 lg:block">
            <BrandHeader />
          </div>

          {/* Scrollable form */}
          <div
            className="
              mx-auto flex min-h-0 w-full
              max-w-[760px] flex-1 flex-col
              px-5 py-5 sm:px-8
              lg:overflow-y-auto
              lg:overscroll-contain
              lg:px-12 lg:py-7
              [scrollbar-width:none]
              [&::-webkit-scrollbar]:hidden
            "
          >

            {!hideTabs && (
              <div className="shrink-0">
                <ParentAuthTabs active={activeTab} />
              </div>
            )}

            <div className="flex flex-1 flex-col pt-6 pb-12">
              {children}
            </div>

          </div>

        </section>

        {/* Fixed image section */}
        <aside
          className="
            relative order-1 flex w-full
            shrink-0 flex-col overflow-hidden
            bg-white
            lg:order-2 lg:h-full
            lg:min-h-0 lg:w-[40.625%]
          "
        >

          {/* Mobile header */}
          <div className="shrink-0 lg:hidden">
            <BrandHeader />
          </div>

          {/* Shared authentication image */}
          <div
            className="
              relative h-48 w-full overflow-hidden
              lg:h-full lg:min-h-0 lg:flex-1
            "
          >
            <AuthImagePanel userType="jobseeker" />
          </div>

        </aside>

      </div>

      {/* Footer */}
      <footer
        className="
          relative z-10 flex min-h-11 shrink-0
          items-center justify-between gap-4
          bg-action-primary px-5 py-2
          text-caption text-white sm:px-8
        "
        dir="rtl"
      >
        <span>
          زدلنسر؛ شروع راه امن خانواده
        </span>

        <Link
          to="/support"
          className="font-medium text-brand-peach hover:underline"
        >
          نیاز به راهنمایی داری؟
        </Link>
      </footer>

      <ToastViewport />

    </div>
  );
}
