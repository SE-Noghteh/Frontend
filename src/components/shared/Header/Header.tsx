import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "@/hooks/useAuth";
import { useEmployerProfile } from "@/hooks/useEmployerProfile";

import {
  getEmployerAccessToken,
} from "@/services/Employer/postingApi";

interface HeaderProps {
  onMenuToggle?: () => void;
  menuExpanded?: boolean;
}

export function Header({
  onMenuToggle,
  menuExpanded,
}: HeaderProps = {}) {

  const {
    isAuthenticated: authState,
    user,
    logout,
  } = useAuth();

  const isEmployer =
    user?.role === "employer" ||
    (!user && Boolean(getEmployerAccessToken()));

  const isAuthenticated =
    authState || isEmployer;

  const employerProfile =
    useEmployerProfile(isEmployer);

  const displayName = isEmployer
    ? employerProfile.name ||
      user?.fullName ||
      (employerProfile.loading ? "…" : "کارفرما")
    : user?.fullName || "کاربر";

  const navigate = useNavigate();

  const [isDropdownOpen, setIsDropdownOpen] =
    useState(false);

  const isJobSeeker =
    user?.role === "jobseeker";

  const roleLabel =
    user?.role === "jobseeker"
      ? "متقاضی فرصت"
      : user?.role === "parent"
        ? "والد"
        : "کارفرما";

  const handleLogout = () => {
    logout();
    navigate("/");
    window.location.reload();
  };

  return (
    <header className="w-full bg-white border-b border-border-decorative relative z-40">

      <div className="flex items-center justify-between px-6 lg:px-12 h-20 w-full">

        {/* Logo and navigation */}
        <div className="flex items-center gap-4 lg:gap-8">

          {/* Hamburger menu */}
          <button
            type="button"
            onClick={onMenuToggle}
            disabled={!onMenuToggle}
            aria-label="باز و بسته کردن منو"
            aria-expanded={
              onMenuToggle
                ? menuExpanded
                : undefined
            }
            className="w-10 h-10 flex flex-col items-center justify-center gap-1.5 rounded-lg hover:bg-gray-50 transition-colors z-50 cursor-pointer disabled:cursor-default disabled:hover:bg-transparent"
          >
            <span className="w-5 h-0.5 bg-action-primary" />

            <span className="w-5 h-0.5 bg-action-primary" />

            <span className="w-5 h-0.5 bg-action-primary" />
          </button>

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
          <nav className="hidden lg:flex items-center gap-8">

            {isAuthenticated ? (
              <>
                <Link
                  to="/"
                  className="text-label font-medium text-[#457b9d] hover:text-action-primary transition-colors cursor-pointer"
                >
                  خانه
                </Link>

                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      isEmployer
                        ? "/employer/ads"
                        : isJobSeeker
                          ? "/seeker/ads"
                          : "/",
                    )
                  }
                  className="text-label font-medium text-[#457b9d] hover:text-action-primary transition-colors cursor-pointer"
                >
                  داشبورد من
                </button>

                {isJobSeeker && (
                  <button
                    type="button"
                    onClick={() => navigate("/")}
                    className="text-label font-medium text-[#457b9d] hover:text-action-primary transition-colors cursor-pointer"
                  >
                    فرصت‌های شغلی
                  </button>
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

                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="text-label font-medium text-[#457b9d] hover:text-action-primary transition-colors cursor-pointer"
                >
                  فرصت‌های شغلی
                </button>
              </>
            )}

          </nav>

        </div>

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
              <button
                type="button"
                disabled={isEmployer}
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

                <span className="absolute top-2 right-2 lg:top-2.5 lg:right-2.5 w-2 h-2 bg-red-500 rounded-full border border-white" />

              </button>

              {/* User profile */}
              <div className="relative">

                <button
                  type="button"
                  onClick={() =>
                    setIsDropdownOpen(
                      previous => !previous
                    )
                  }
                  aria-label="منوی حساب کاربری"
                  aria-expanded={isDropdownOpen}
                  className="flex items-center gap-3 p-1.5 lg:pl-3 rounded-xl border border-border-decorative hover:bg-gray-50 transition-colors h-10 lg:h-[52px] cursor-pointer"
                >

                  {/* Avatar */}
                  <div className="w-9 h-9 bg-gray-100 rounded-lg flex items-center justify-center text-action-primary font-bold">
                    {displayName[0] || "ک"}
                  </div>

                  {/* User name and role */}
                  <div className="hidden lg:flex flex-col items-start">

                    <span className="text-label font-bold text-text-primary leading-tight">
                      {displayName}
                    </span>

                    <span className="text-[11px] text-text-secondary leading-tight">
                      {roleLabel}
                    </span>

                  </div>

                  {/* Dropdown icon */}
                  <svg
                    className={`hidden lg:block w-4 h-4 text-text-secondary transition-transform ${
                      isDropdownOpen
                        ? "rotate-180"
                        : ""
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>

                </button>

                {/* Account dropdown */}
                {isDropdownOpen && (
                  <div className="absolute left-0 mt-2 w-48 bg-white border border-border-decorative rounded-xl shadow-lg py-2 z-50">

                    {isEmployer ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setIsDropdownOpen(false);
                            navigate("/employer/ads");
                          }}
                          className="block w-full text-right px-4 py-2 text-label text-text-primary hover:bg-gray-50 cursor-pointer"
                        >
                          آگهی‌های من
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setIsDropdownOpen(false);
                            navigate("/employer/wallet");
                          }}
                          className="block w-full text-right px-4 py-2 text-label text-text-primary hover:bg-gray-50 cursor-pointer"
                        >
                          کیف پول
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => navigate("/")}
                          className="block w-full text-right px-4 py-2 text-label text-text-primary hover:bg-gray-50 cursor-pointer"
                        >
                          پروفایل من
                        </button>

                        <button
                          type="button"
                          onClick={() => navigate("/")}
                          className="block w-full text-right px-4 py-2 text-label text-text-primary hover:bg-gray-50 cursor-pointer"
                        >
                          تنظیمات
                        </button>
                      </>
                    )}

                    <hr className="my-1 border-border-decorative" />

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-right px-4 py-2 text-label text-red-500 hover:bg-red-50 cursor-pointer"
                    >
                      خروج از حساب
                    </button>

                  </div>
                )}

              </div>

            </>
          )}

        </div>

      </div>

    </header>
  );
}