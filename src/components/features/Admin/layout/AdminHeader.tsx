
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { ChevronDown, LogOut, ShieldCheck, Menu, X } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { adminNavItems } from "./AdminNavigation";

export function AdminHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await logout();
    } finally {
      setAccountOpen(false);
      setMobileMenuOpen(false);
      navigate("/login", { replace: true });
    }
  };

  return (
    <header
      dir="rtl"
      className="fixed inset-x-0 top-0 z-50 h-20 border-b border-border-decorative bg-white"
    >
      <div className="mx-auto flex h-full w-full items-center justify-between gap-4 px-6 lg:px-12">

        {/* Logo and mobile menu */}
        <div className="flex items-center gap-4 lg:gap-8">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "بستن منو" : "باز کردن منو"}
            aria-expanded={mobileMenuOpen}
            aria-controls="admin-mobile-navigation"
            className="grid size-10 shrink-0 place-items-center rounded-xl bg-action-primary text-white transition-colors hover:bg-action-hover lg:hidden"
          >
            {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>

          <Link
            to="/admin"
            aria-label="داشبورد مدیریت زدلنسر"
            onClick={() => setMobileMenuOpen(false)}
            className="flex shrink-0 items-center"
          >
            <img
              src="/images/ZedlancerLogo.svg"
              alt="زدلنسر"
              className="h-8 w-auto object-contain lg:h-9"
            />
          </Link>

          {/* Desktop navigation */}
          <nav className="hidden items-center gap-7 lg:flex">
            {adminNavItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  [
                    "text-label font-medium transition-colors",
                    isActive
                      ? "font-bold text-action-primary"
                      : "text-interface-secondary hover:text-action-primary",
                  ].join(" ")
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Account menu */}
        <div className="relative flex shrink-0 items-center">
          <button
            type="button"
            onClick={() => setAccountOpen((prev) => !prev)}
            aria-expanded={accountOpen}
            className="flex min-h-12 items-center gap-2 rounded-xl border border-border-soft bg-white px-3 py-2 text-text-primary transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-brand-peach-soft text-blue">
              <ShieldCheck size={18} />
            </span>

            <span className="hidden flex-col items-start sm:flex">
              <span className="text-label font-bold">مدیر سامانه</span>
              <span className="text-caption text-text-secondary">
                مدیریت زدلنسر
              </span>
            </span>

            <ChevronDown
              size={16}
              className={`text-text-secondary transition-transform ${
                accountOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {accountOpen && (
            <>
              <button
                type="button"
                aria-label="بستن منوی حساب"
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setAccountOpen(false)}
              />

              <div className="absolute left-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-border-soft bg-white p-2 text-right shadow-[0_12px_40px_rgba(38,35,33,0.14)]">
                <div className="flex items-center gap-3 border-b border-border-decorative px-3 py-3">
                  <span className="flex size-10 items-center justify-center rounded-full bg-brand-peach-soft text-blue">
                    <ShieldCheck size={20} />
                  </span>

                  <div>
                    <p className="text-label font-bold text-text-primary">
                      مدیر سامانه
                    </p>
                    <p className="text-caption text-text-secondary">
                      دسترسی کامل
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-label font-semibold text-status-error transition-colors hover:bg-surface-error disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <LogOut size={18} />
                  {loggingOut ? "در حال خروج..." : "خروج از حساب"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Mobile navigation */}
      {mobileMenuOpen && (
        <>
          <button
            type="button"
            aria-label="بستن منوی موبایل"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-40 cursor-default lg:hidden"
          />

          <div
            id="admin-mobile-navigation"
            className="absolute right-6 top-full z-50 mt-2 w-64 max-w-[calc(100vw-3rem)] rounded-2xl border border-border-soft bg-white p-2 text-right shadow-[0_12px_40px_rgba(38,35,33,0.14)] lg:hidden"
          >
            <div className="border-b border-border-decorative px-3 py-3">
              <p className="text-label font-bold text-text-primary">
                منوی مدیریت
              </p>
              <p className="mt-1 text-caption text-text-secondary">
                دسترسی به بخش‌های پنل
              </p>
            </div>

            <nav className="mt-2 flex flex-col gap-1">
              {adminNavItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    [
                      "rounded-xl px-4 py-3 text-label font-medium transition-colors",
                      isActive
                        ? "bg-blue text-white"
                        : "text-text-secondary hover:bg-surface-hover hover:text-action-primary",
                    ].join(" ")
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
        </>
      )}
    </header>
  );
}
