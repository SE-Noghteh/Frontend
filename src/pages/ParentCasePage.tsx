import { approvedDashboardTarget } from "@/utils/approvedDashboardTarget";
import { getRoleToken, loginDestination } from "@/services/api/session";
import {
  ArrowLeft,
  LogOut,
  RefreshCw,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  Link,
  Navigate,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import { AuthNotice } from "@/components/features/Auth/Parent/AuthNotice";
import { ParentAuthLayout } from "@/components/features/Auth/Parent/ParentAuthLayout";
import { ParentCaseSummary } from "@/components/features/Auth/Parent/ParentCaseSummary";
import { ParentReviewStatus } from "@/components/features/Auth/Parent/ParentReviewStatus";
import { Button } from "@/components/ui/Button";
import { SectionCard } from "@/components/ui/SectionCard";
import {
  useParentProfile,
  useParentSignupForm,
  useParentSignupStatus,
} from "@/hooks/useParentProfile";
import {
  getStoredParentSignupTrackingCode,
  logoutParent,
} from "@/services/Auth/Parent/parentAuthService";
import type {
  ParentSignupFieldIssue,
  ParentSignupReviewStatus,
} from "@/types/Auth/parentAuth";
import { useParentAuthStore } from "@/store/auth/useParentAuthStore";

function getFallbackReviewStatus(
  status: "pending" | "approved" | "rejected" | undefined,
): ParentSignupReviewStatus {
  if (status === "approved") return "approved";
  if (status === "rejected") return "needs_correction";
  return "pending";
}

function ReviewIssues({ issues }: { issues: ParentSignupFieldIssue[] }) {
  if (issues.length === 0) return null;

  const labels: Record<string, string> = {
    first_name: "نام",
    last_name: "نام خانوادگی",
    full_name: "نام و نام خانوادگی",
    relationship: "نسبت با کارجو",
    phone: "شماره موبایل",
    identity_document: "تصویر مدرک هویتی",
    consent_video: "ویدئوی رضایت والد",
    password: "رمز عبور",
    consent_accepted: "تأیید رضایت والد",
  };

  return (
    <div className="divide-y divide-border-decorative rounded-xl border border-border-decorative bg-white px-4">
      {issues.map((issue, index) => (
        <div key={`${issue.field}-${index}`} className="py-3">
          <p className="text-caption font-bold text-text-primary">
            {labels[issue.field] ?? issue.field}
          </p>
          <p className="mt-1 text-caption leading-6 text-text-secondary">
            {issue.message}
          </p>
        </div>
      ))}
    </div>
  );
}

export default function ParentCasePage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const approvedTarget = approvedDashboardTarget("parent", params.get("returnTo"));
  const parentQuery = useParentProfile();
  const signupQuery = useParentSignupForm();
  const trackingStatusQuery = useParentSignupStatus();
  const parent = parentQuery.data;
  const signupForm = signupQuery.data;
  const trackingStatus = trackingStatusQuery.data;
  const hasSession = Boolean(getRoleToken("parent"));
  const hasTrackingCode = Boolean(getStoredParentSignupTrackingCode());
  const hasFinalTrackingResult =
    trackingStatus?.status === "rejected" &&
    (trackingStatus.corrections_remaining ?? 0) === 0;

  const setParent = useParentAuthStore((state) => state.setParent);
  const clearSession = useParentAuthStore((state) => state.clearSession);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    if (parent) setParent(parent);
  }, [parent, setParent]);

  const handleLogout = async () => {
    setIsLoggingOut(true);

    try {
      await logoutParent();
    } catch {
      // Local session must still be cleared even if server logout fails.
    } finally {
      clearSession();
      navigate("/parent/login", { replace: true });
      setIsLoggingOut(false);
    }
  };

  const handleRefresh = () => {
    if (hasSession) { void parentQuery.refetch(); void signupQuery.refetch(); }
    if (hasTrackingCode) void trackingStatusQuery.refetch();
  };

  const isLoading =
    (hasSession && (parentQuery.isPending || signupQuery.isPending)) ||
    (hasTrackingCode && trackingStatusQuery.isPending && !parent);
  const isFetching =
    parentQuery.isFetching ||
    signupQuery.isFetching ||
    trackingStatusQuery.isFetching;
  const status = signupForm?.status ??
    trackingStatus?.status ??
    getFallbackReviewStatus(parent?.admin_approval_status);
  const reviewMessage =
    signupForm?.review_message ||
    trackingStatus?.review_message ||
    parent?.admin_review_message;
  const issues =
    signupForm?.field_issues ??
    trackingStatus?.field_issues ??
    parent?.field_issues ?? [];
  const correctionsRemaining = signupForm?.corrections_remaining ?? 0;
  const canCorrect =
    Boolean(signupForm) &&
    status === "needs_correction" &&
    correctionsRemaining > 0;

  const renderStatusContent = () => {
    if (!parent) return null;

    if (status === "approved") {
      return (
        <div className="space-y-3">
          <AuthNotice tone="success">
            پرونده هویتی والد تأیید شده است. اکنون می‌توانی وارد داشبورد والد شوی.
          </AuthNotice>
          <Link
            to="/parent/dashboard"
            className="btn w-full"
            data-variant="primary"
            data-size="md"
            data-color="blue"
            data-full-width="true"
          >
            ورود به داشبورد والد
            <ArrowLeft size={17} />
          </Link>
        </div>
      );
    }

    if (status === "needs_correction") {
      return (
        <div className="space-y-3">
          <AuthNotice tone="warning">
            <b className="block">پرونده نیاز به اصلاح دارد.</b>
            <span className="mt-1 block">
              {reviewMessage || "مدیر سامانه برای پرونده مواردی را جهت اصلاح ثبت کرده است."}
            </span>
          </AuthNotice>
          <ReviewIssues issues={issues} />

          {signupForm ? (
            <div className="rounded-xl border border-warning/25 bg-warning-soft/40 p-4 text-caption text-text-primary">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <b>فرصت‌های اصلاح پرونده</b>
                <b className="text-warning">
                  {correctionsRemaining.toLocaleString("fa-IR")} فرصت باقی‌مانده
                </b>
              </div>
              <p className="mt-2 text-text-secondary">
                {signupForm.correction_attempts?.toLocaleString("fa-IR") ?? "—"} از {signupForm.max_corrections?.toLocaleString("fa-IR") ?? "—"} نوبت اصلاح مصرف شده است.
              </p>
            </div>
          ) : null}

          {canCorrect ? (
            <Button
              fullWidth
              disabled={isFetching}
              onClick={() => navigate("/parent/case/edit")}
            >
              اصلاح پرونده
              <ArrowLeft size={17} />
            </Button>
          ) : signupForm ? (
            <AuthNotice tone="warning">
              فرصت مجاز دیگری برای اصلاح این پرونده باقی نمانده است. وضعیت نهایی را دوباره از سرور دریافت کن.
            </AuthNotice>
          ) : (
            <AuthNotice tone="warning">
              وضعیت دقیق فرصت‌های اصلاح از سرور دریافت نشده است؛ برای جلوگیری از ارسال تکراری، امکان اصلاح تا دریافت اطلاعات معتبر غیرفعال است.
            </AuthNotice>
          )}
        </div>
      );
    }

    if (status === "rejected") {
      return (
        <div className="space-y-3">
          <AuthNotice tone="error">
            <b className="block">پرونده به‌صورت نهایی رد شده است.</b>
            <span className="mt-1 block">
              {reviewMessage || "فرصت‌های اصلاح این پرونده به پایان رسیده است."}
            </span>
          </AuthNotice>
          <ReviewIssues issues={issues} />
          <p className="text-caption leading-6 text-text-secondary">
            امکان ارسال اصلاحات جدید برای این پرونده وجود ندارد.
          </p>
        </div>
      );
    }

    return (
      <AuthNotice tone="warning">
        پرونده ثبت شده و در صف بررسی مدیر سامانه است. نتیجه بررسی از همین صفحه قابل پیگیری است.
      </AuthNotice>
    );
  };

  if (!getRoleToken("parent") && !hasTrackingCode) return <Navigate to={loginDestination("parent")} replace />;
  if (getRoleToken("parent") && parentQuery.isSuccess && !parentQuery.isFetching && parent?.admin_approval_status === "approved") {
    return <Navigate to={approvedTarget} replace />;
  }

  if (!parent && hasFinalTrackingResult && trackingStatus) {
    return (
      <ParentAuthLayout activeTab="login" hideTabs>
        <div className="mx-auto w-full max-w-[680px] space-y-4" dir="rtl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-caption font-bold text-action-primary">پیگیری پرونده والد</p>
              <h1 className="mt-1 text-page-title font-black text-text-primary">نتیجه نهایی بررسی</h1>
            </div>
            <ParentReviewStatus status="rejected" />
          </div>
          <AuthNotice tone="error">
            <b className="block">پرونده به‌صورت نهایی رد شده است.</b>
            <span className="mt-1 block">
              {trackingStatus.review_message || "فرصت‌های اصلاح پرونده به پایان رسیده و حساب والد حذف شده است."}
            </span>
          </AuthNotice>
          <ReviewIssues issues={trackingStatus.field_issues ?? []} />
          <div className="rounded-xl border border-border-decorative bg-white p-4 text-caption text-text-secondary">
            <p>تعداد اصلاحات ثبت‌شده: {trackingStatus.correction_attempts?.toLocaleString("fa-IR") ?? "—"}</p>
            <p className="mt-1">فرصت باقی‌مانده: {trackingStatus.corrections_remaining?.toLocaleString("fa-IR") ?? "۰"}</p>
          </div>
          <Link
            to="/parent/login"
            className="btn w-full"
            data-variant="secondary"
            data-size="md"
            data-color="blue"
          >
            بازگشت به صفحه ورود
          </Link>
        </div>
      </ParentAuthLayout>
    );
  }

  return (
    <ParentAuthLayout activeTab="login" hideTabs>
      <div className="mx-auto w-full max-w-[680px]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-caption font-bold text-action-primary">
              حساب والد
            </p>
            <h1 className="mt-1 text-page-title font-black text-text-primary">
              پیگیری پرونده والد
            </h1>
            <p className="mt-1 text-label leading-7 text-text-secondary">
              وضعیت بررسی اطلاعات هویتی و مدارک را اینجا می‌بینی.
            </p>
          </div>

          {parent ? <ParentReviewStatus status={status} /> : null}
        </div>

        <div
          className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-[2.4fr_1fr]"
          dir="ltr"
        >
          <Button
            type="button"
            size="md"
            fullWidth
            className="!h-11 !min-h-11 !rounded-lg"
            loading={isFetching}
            startIcon={<RefreshCw size={16} aria-hidden="true" />}
            onClick={handleRefresh}
            dir="rtl"
          >
            به‌روزرسانی وضعیت
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="md"
            fullWidth
            className="!h-11 !min-h-11 !rounded-lg"
            loading={isLoggingOut}
            startIcon={<LogOut size={16} aria-hidden="true" />}
            onClick={handleLogout}
            dir="rtl"
          >
            خروج از حساب
          </Button>
        </div>

        {isLoading ? (
          <SectionCard className="mt-5">
            <p className="text-label text-text-secondary">
              در حال دریافت وضعیت پرونده...
            </p>
          </SectionCard>
        ) : !hasSession ? (
          <SectionCard className="mt-5"><p className="text-label">برای دیدن جزئیات حساب وارد شوید.</p><Link to="/parent/login" className="font-bold underline">ورود والد</Link></SectionCard>
        ) : parentQuery.isError ? (
          <SectionCard className="mt-5">
            <p className="text-label leading-7 text-text-secondary">
              دریافت اطلاعات حساب والد انجام نشد. برای تلاش دوباره، دکمه «به‌روزرسانی وضعیت» را بزن.
            </p>
          </SectionCard>
        ) : parent ? (
          <div className="mt-5 space-y-4">
            {signupQuery.isError ? (
              <AuthNotice tone="warning">
                دریافت وضعیت جدید پرونده و لینک موقت مدارک انجام نشد. اطلاعات حساب نمایش داده می‌شود، اما اصلاح پرونده تا دریافت وضعیت معتبر در دسترس نیست.
              </AuthNotice>
            ) : null}
            {renderStatusContent()}
            <ParentCaseSummary parent={parent} signupForm={signupForm} />
          </div>
        ) : null}
      </div>
    </ParentAuthLayout>
  );
}
