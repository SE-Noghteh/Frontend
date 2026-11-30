import axios from "axios";
import {
  FileCheck2,
  Home,
  LogOut,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import { AuthNotice } from "@/components/features/Auth/Parent/AuthNotice";
import { ParentReviewStatus } from "@/components/features/Auth/Parent/ParentReviewStatus";
import { Button } from "@/components/ui/Button";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { useParentProfile } from "@/hooks/useParentProfile";
import { logoutParent } from "@/services/Auth/Parent/parentAuthService";
import { getParentAccessToken } from "@/services/Auth/Parent/parentToken";
import { useParentAuthStore } from "@/store/auth/useParentAuthStore";

export default function ParentDashboardPage() {
  const navigate = useNavigate();
  const {
    data: parent,
    isPending,
    isFetching,
    isError,
    error,
    refetch,
  } = useParentProfile();

  const setParent = useParentAuthStore((state) => state.setParent);
  const clearSession = useParentAuthStore((state) => state.clearSession);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    if (parent) setParent(parent);
  }, [parent, setParent]);

  useEffect(() => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      clearSession();
    }
  }, [clearSession, error]);

  const handleLogout = async () => {
    setIsLoggingOut(true);

    try {
      await logoutParent();
    } catch {
      // The local parent session must still be cleared if server logout fails.
    } finally {
      clearSession();
      navigate("/parent/login", { replace: true });
      setIsLoggingOut(false);
    }
  };

  if (!getParentAccessToken()) {
    return <Navigate to="/parent/login" replace />;
  }

  if (isPending || isFetching) {
    return (
      <div dir="rtl" className="min-h-svh bg-background-page px-5 py-12">
        <div className="mx-auto max-w-3xl rounded-2xl border border-border-decorative bg-white p-6">
          <p className="text-label text-text-secondary">
            در حال بررسی مجوز ورود به داشبورد والد...
          </p>
        </div>
      </div>
    );
  }

  if (isError) {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      return <Navigate to="/parent/login" replace />;
    }

    return (
      <div dir="rtl" className="min-h-svh bg-background-page px-5 py-12">
        <div className="mx-auto max-w-3xl space-y-4 rounded-2xl border border-border-decorative bg-white p-6">
          <AuthNotice tone="warning">
            بررسی وضعیت حساب انجام نشد. جزئیات خطای سرور به‌صورت اعلان نمایش داده شده است؛ دوباره تلاش کن.
          </AuthNotice>
          <Button
            type="button"
            variant="secondary"
            loading={isFetching}
            startIcon={<RefreshCw size={16} aria-hidden="true" />}
            onClick={() => void refetch()}
          >
            تلاش دوباره
          </Button>
        </div>
        <ToastViewport />
      </div>
    );
  }

  if (!parent) {
    return <Navigate to="/parent/login" replace />;
  }

  // Pending and rejected parents may track/correct their case, but cannot enter the panel.
  if ((parent.admin_approval_status ?? "pending") !== "approved") {
    return <Navigate to="/parent/case" replace />;
  }

  return (
    <>
    <div dir="rtl" className="min-h-svh bg-background-page text-text-primary">
      <header className="border-b border-border-decorative bg-white">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link
            to="/"
            aria-label="صفحه اصلی زدلنسر"
            className="flex items-center"
          >
            <img
              src="/images/ZedlancerLogo.svg"
              alt="زدلنسر"
              className="h-7 w-auto"
            />
          </Link>

          <div className="flex items-center gap-3">
            <ParentReviewStatus status="approved" compact />
            <Button
              type="button"
              variant="text"
              color="error"
              size="sm"
              loading={isLoggingOut}
              startIcon={<LogOut size={16} aria-hidden="true" />}
              onClick={handleLogout}
            >
              خروج
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 lg:py-12">
        <section className="mx-auto max-w-3xl">
          <div className="rounded-2xl border border-border-decorative bg-white p-5 shadow-sm sm:p-7">
            <p className="text-caption font-bold text-action-primary">
              داشبورد والد
            </p>

            <h1 className="mt-2 text-page-title font-black text-text-primary">
              سلام {parent.first_name}
            </h1>

            <p className="mt-2 text-label leading-7 text-text-secondary">
              پرونده هویتی شما تأیید شده است. این صفحه فعلاً نسخه موقت داشبورد والد است و امکانات اصلی در ادامه توسعه اضافه می‌شوند.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Link
                to="/parent/case"
                className="flex items-center gap-3 rounded-xl border border-ocean-blue bg-info-soft/35 p-4 transition hover:bg-info-soft"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-action-primary">
                  <FileCheck2 size={19} aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-label font-bold text-text-primary">
                    پیگیری پرونده
                  </span>
                  <span className="mt-1 block text-caption text-text-secondary">
                    مشاهده اطلاعات و وضعیت تأیید حساب والد
                  </span>
                </span>
              </Link>

              <div className="flex items-center gap-3 rounded-xl border border-border-decorative bg-background-page p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-text-secondary">
                  <ShieldCheck size={19} aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-label font-bold text-text-primary">
                    امکانات والد
                  </span>
                  <span className="mt-1 block text-caption text-text-secondary">
                    به‌زودی در داشبورد تکمیل می‌شود
                  </span>
                </span>
              </div>
            </div>

            <div className="mt-6 border-t border-border-decorative pt-4">
              <Link
                to="/"
                className="inline-flex items-center gap-2 text-caption font-bold text-action-primary hover:underline"
              >
                <Home size={15} aria-hidden="true" />
                بازگشت به صفحه اصلی
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
    <ToastViewport />
    </>
  );
}
