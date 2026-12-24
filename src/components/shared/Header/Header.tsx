import { ClipboardList, LayoutDashboard, Megaphone, Settings, UserRound, Wallet, Search } from "lucide-react";
import { AccountDropdown } from "@/components/shared/DashboardHeader/AccountDropdown";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { SeekerStatusNotifications } from "@/components/features/Seeker/SeekerStatusNotifications";
import { MenuButton } from "@/components/ui/MenuButton";

import { useState } from "react";
import { useAccountApproval } from "@/hooks/useAccountApproval";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "@/hooks/useAuth";
import { useEmployerProfile } from "@/hooks/useEmployerProfile";
import { getEmployerAccessToken } from "@/services/Employer/postingApi";
import { useLocation } from "react-router-dom";
import { useParentAuthStore } from "@/store/auth/useParentAuthStore";
import { getParentAccessToken } from "@/services/Auth/Parent/parentToken";
import { logoutParent } from "@/services/Auth/Parent/parentAuthService";

interface HeaderProps {
  onMenuToggle?: () => void;
  menuExpanded?: boolean;
  onDashboardLogout?: () => void | Promise<void>;
  homeSearch?: { to: string; placeholder: string };

  parentSession?: {
    fullName: string;
    onLogout: () => void | Promise<void>;
    isLoggingOut?: boolean;
  };
}

export function Header({
  onMenuToggle,
  menuExpanded,
  onDashboardLogout,
  homeSearch,
  parentSession: dashboardParentSession,
}: HeaderProps = {}) {
  const {
    isAuthenticated: authState,
    user,
    logout,
  } = useAuth();

  const navigate = useNavigate();
const { pathname } = useLocation();

const [isDropdownOpen, setIsDropdownOpen] =
  useState(false);

const [confirmLogout, setConfirmLogout] = useState(false);
const [loggingOut, setLoggingOut] = useState(false);

const [isParentLoggingOut, setIsParentLoggingOut] =
  useState(false);

const storedParent = useParentAuthStore(
  state => state.parent
);

const parentAuthenticated = useParentAuthStore(
  state => state.isAuthenticated
);

const clearParentSession = useParentAuthStore(
  state => state.clearSession
);

const isOtherDashboard =
  pathname.startsWith("/employer") ||
  pathname.startsWith("/seeker");

const hasParentSession =
  !isOtherDashboard &&
  parentAuthenticated &&
  Boolean(storedParent) &&
  Boolean(getParentAccessToken());

const handleStoredParentLogout = async () => {
  if (isParentLoggingOut) return;

  setIsParentLoggingOut(true);

  try {
    await logoutParent();
  } catch {
    // Clear the local session even if the request fails.
  } finally {
    clearParentSession();

    setIsParentLoggingOut(false);

    navigate("/parent/login", {
      replace: true,
    });
  }
};

const parentSession =
  dashboardParentSession ??
  (hasParentSession
    ? {
        fullName: [
          storedParent?.first_name,
          storedParent?.last_name,
        ]
          .filter(Boolean)
          .join(" "),

        onLogout: handleStoredParentLogout,

        isLoggingOut: isParentLoggingOut,
      }
    : undefined);

const isParent = Boolean(parentSession);

  const isEmployer =
    !isParent &&
    (
      user?.role === "employer" ||
      (!user && Boolean(getEmployerAccessToken()))
    );

  const isJobSeeker =
    !isParent && user?.role === "jobseeker";
  const seekerApproval = useAccountApproval("jobseeker");
  const employerApproval = useAccountApproval("employer");
  const awaitingApproval = (isJobSeeker && !seekerApproval.approved) || (isEmployer && !employerApproval.approved);
  const reviewPath = isEmployer ? "/employer/status" : "/jobseekerlogin/review";

  const seekerDashboard = isJobSeeker && pathname.startsWith("/seeker") && !!onDashboardLogout;

  const compactAccountMenu = Boolean(onMenuToggle) || seekerDashboard;

  const isAuthenticated =
    authState || isEmployer || isParent;

  const employerProfile =
    useEmployerProfile(isEmployer);

  const displayName = isParent
    ? parentSession?.fullName || "والد"
    : isEmployer
      ? employerProfile.name ||
        user?.fullName ||
        (employerProfile.loading ? "…" : "کارفرما")
      : (user?.role !== "admin" ? user?.fullName : undefined) || "کاربر";

  const roleLabel = isParent
    ? "والد"
    : isJobSeeker
      ? "کارجو"
      : user?.role === "parent"
        ? "والد"
        : "کارفرما";

  const dashboardPath = isParent
    ? "/parent/dashboard"
    : isEmployer
      ? "/employer"
      : isJobSeeker
        ? "/seeker"
        : "/";

  const handleLogout = async () => {
    setIsDropdownOpen(false);

    if (parentSession) {
      await parentSession.onLogout();
      return;
    }

    if (onDashboardLogout) {
      await onDashboardLogout();
      return;
    }

    logout();
    navigate("/");
    window.location.reload();
  };

  function navigateFromMenu(path: string) {
    setIsDropdownOpen(false);
    navigate(path);
  }

  return (
    <header className="w-full bg-white border-b border-border-decorative relative z-40">

      <div className="flex items-center justify-between px-6 lg:px-12 h-20 w-full">

        {/* Logo and navigation */}
        <div className="flex items-center gap-4 lg:gap-8">

          {/* The public header has no sidebar; only dashboards supply a toggle. */}
          {onMenuToggle && (
            <MenuButton expanded={menuExpanded} onClick={onMenuToggle} />
          )}

          {/* Logo */}
          <Link
            to="/"
            className="flex items-center z-50"
          >
            <img
              src="/images/ZedlancerLogo.svg"
              alt="زدلنسر"
              className="h-9 w-auto object-contain"
            />
          </Link>

          {/* Desktop navigation */}
          <nav className={homeSearch ? "hidden" : "hidden lg:flex items-center gap-8"}>

            {isAuthenticated ? (
              <>
                <Link
                  to="/"
                  className="text-label font-medium text-[#457b9d] hover:text-action-primary transition-colors cursor-pointer"
                >
                  خانه
                </Link>

                {!awaitingApproval && <button
                  type="button"
                  onClick={() => navigate(dashboardPath)}
                  className="text-label font-medium text-[#457b9d] hover:text-action-primary transition-colors cursor-pointer"
                >
                  داشبورد من
                </button>}

                {isJobSeeker && (
                  <Link
                    to="/#search"
                    className="text-label font-medium text-[#457b9d] hover:text-action-primary transition-colors cursor-pointer"
                  >
                    فرصت‌های شغلی
                  </Link>
                )}
              </>
            ) : (
              <>
                <Link
                  to="/"
                  className="text-label font-medium text-[#457b9d] hover:text-action-primary transition-colors cursor-pointer"
                >
                  خانه
                </Link>

                <Link
                  to="/about"
                  className="text-label font-medium text-[#457b9d] hover:text-action-primary transition-colors cursor-pointer"
                >
                  درباره ما
                </Link>

                <Link
                  to="/#search"
                  className="text-label font-medium text-[#457b9d] hover:text-action-primary transition-colors cursor-pointer"
                >
                  فرصت‌های شغلی
                </Link>
              </>
            )}

          </nav>

        </div>

        {homeSearch && <form className="mx-5 hidden min-w-0 max-w-[650px] flex-1 items-center gap-2 rounded-xl border border-border-decorative px-3 py-2 lg:flex" role="search" onSubmit={event => {
          event.preventDefault();
          const q = String(new FormData(event.currentTarget).get("q") ?? "").trim();
          navigate(q ? `${homeSearch.to}?${new URLSearchParams({ q })}` : homeSearch.to);
        }}><input name="q" type="search" className="min-w-0 flex-1 bg-transparent text-label outline-none" aria-label={homeSearch.placeholder} placeholder={homeSearch.placeholder}/><button type="submit" aria-label="جست‌وجو" className="grid size-8 shrink-0 place-items-center rounded-lg text-blue hover:bg-surface-hover"><Search size={18}/></button></form>}

        {/* Authentication and user menu */}
        <div className="flex items-center gap-2 lg:gap-3">

          {!isAuthenticated ? (
            <>
              <Link
                to="/login"
                className="px-4 lg:px-6 py-2 rounded-lg border border-action-primary text-action-primary text-label font-bold hover:bg-surface-hover transition-colors cursor-pointer"
              >
                ورود
              </Link>

              <Link
                to="/signup"
                className="px-4 lg:px-6 py-2 rounded-lg bg-action-primary text-white text-label font-bold hover:bg-action-hover transition-colors cursor-pointer"
              >
                ثبت نام
              </Link>
            </>
          ) : (
            <>

              {/* Notifications */}
              {seekerDashboard ? <SeekerStatusNotifications /> : <button
                type="button"
                disabled={isEmployer || isParent}
                aria-label="اعلان‌ها"
                className="relative h-10 w-10 lg:h-[52px] lg:w-[52px] flex items-center justify-center rounded-xl border border-border-decorative hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <svg
                  className="w-5 h-5 text-text-secondary"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                  />
                </svg>

                {!isParent && !isEmployer && (
                  <span className="absolute top-2 right-2 lg:top-2.5 lg:right-2.5 w-2 h-2 bg-red-500 rounded-full border border-white" />
                )}

              </button>}

              <AccountDropdown
                userName={displayName}
                role={isParent ? "parent" : isEmployer ? "employer" : "seeker"}
                roleLabel={roleLabel}
                compact={compactAccountMenu}
                open={isDropdownOpen}
                onToggle={() => setIsDropdownOpen(previous => !previous)}
                onClose={() => setIsDropdownOpen(false)}
                items={awaitingApproval ? [
                  { label: "پیگیری پرونده", icon: ClipboardList, onClick: () => navigateFromMenu(reviewPath) },
                ] : compactAccountMenu ? [
                  { label: "پروفایل", icon: UserRound, onClick: () => navigateFromMenu(`${dashboardPath}/profile`), disabled: isParent },
                ] : isParent ? [
                  { label: "داشبورد من", icon: LayoutDashboard, onClick: () => navigateFromMenu("/parent/dashboard") },
                  { label: "پیگیری پرونده", icon: ClipboardList, onClick: () => navigateFromMenu("/parent/case") },
                ] : isEmployer ? [
                  { label: "پروفایل", icon: UserRound, onClick: () => navigateFromMenu("/employer/profile") },
                  { label: "آگهی‌های من", icon: Megaphone, onClick: () => navigateFromMenu("/employer/ads") },
                  { label: "کیف پول", icon: Wallet, onClick: () => navigateFromMenu("/employer/wallet") },
                ] : [
                  { label: "پروفایل من", icon: UserRound, onClick: () => navigateFromMenu("/seeker/profile") },
                  { label: "تنظیمات", icon: Settings, onClick: () => navigateFromMenu("/") },
                ]}
                onLogout={compactAccountMenu ? () => { setIsDropdownOpen(false); setConfirmLogout(true); } : handleLogout}
                loggingOut={loggingOut || Boolean(parentSession?.isLoggingOut)}
              />

            </>
          )}

        </div>

      </div>

      {compactAccountMenu && confirmLogout && <Dialog isOpen title="خروج از حساب کاربری" onClose={() => { if (!loggingOut) setConfirmLogout(false); }} isDismissible={!loggingOut} className={isParent || isEmployer ? "[&_[data-dialog-close]:hover]:bg-green-7" : undefined}>
        <div className="flex flex-col gap-6">
          <p className="text-label leading-7 text-text-secondary">آیا می‌خواهید از حساب کاربری خود خارج شوید؟</p>
          <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
            <Button fullWidth variant="secondary" color={isParent ? "green" : "blue"} disabled={loggingOut} onClick={() => setConfirmLogout(false)}>انصراف</Button>
            <Button fullWidth color="error" loading={loggingOut} disabled={loggingOut} onClick={async () => { setLoggingOut(true); try { await handleLogout(); } finally { setLoggingOut(false); setConfirmLogout(false); } }}>خروج از حساب کاربری</Button>
          </div>
        </div>
      </Dialog>}
    </header>
  );
}
