import { approvedDashboardTarget } from "@/utils/approvedDashboardTarget";
import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { clearRoleSession, getEmployerLoginType, getRoleToken, loginDestination } from "@/services/api/session";
import { Button } from "@/components/ui/Button";
import { SharedAuthLayout } from "@/components/features/Auth/Shared/SharedAuthLayout";
import {
  getSignupStatus,
  getEmployerSessionReview,
  getEmployerSignupTracking,
  clearEmployerSignupTracking,
  translateFieldIssueMessage,
  type SignupStatus,
} from "@/services/Auth/employerAuthService";

// ========== Helper: ترجمه نام فیلدها ==========
const fieldNameMap: Record<string, string> = {
  identity_document: "صفحه اول شناسنامه",
  establishment_document: "آگهی تاسیس",
  verification_video: "ویدیوی تایید هویت",
  business_license: "جواز کسب / پروانه فعالیت",
  activity_license: "پروانه فعالیت",
  authorization_document: "وکالت‌نامه",
  national_code: "کد ملی",
  phone: "شماره همراه",
  first_name: "نام",
  last_name: "نام خانوادگی",
  father_name: "نام پدر",
  birth_date: "تاریخ تولد",
  province: "استان",
  city: "شهر",
  address: "نشانی",
  postal_code: "کد پستی",
  company_name: "نام شرکت",
  legal_entity_type: "نوع شخص حقوقی",
  company_national_id: "شناسه ملی",
  registration_number: "شماره ثبت",
  economic_code: "کد اقتصادی",
  representative_first_name: "نام نماینده",
  representative_last_name: "نام خانوادگی نماینده",
  representative_position: "سمت نماینده",
  representative_gender: "جنسیت نماینده",
  representative_national_code: "کد ملی نماینده",
  activities: "حوزه‌های فعالیت",
};

function formatJalaliDate(dateStr: string | null): string {
  if (!dateStr) return "---";
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString("fa-IR", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  } catch {
    return dateStr;
  }
}

// ========== Main Component ==========
export function EmployerStatusPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const approvedTarget = approvedDashboardTarget("employer", params.get("returnTo"));
  const token = getRoleToken("employer");
  const tracking = token ? null : getEmployerSignupTracking();
  const review = useQuery({
    queryKey: ["employer-signup-status", token, tracking],
    queryFn: ({ signal }) => {
      if (token) return getEmployerSessionReview(token, signal);
      if (tracking) return getSignupStatus(tracking.accountType, { trackingCode: tracking.code, signal });
      throw new Error("اطلاعات پیگیری پرونده در دسترس نیست.");
    },
    enabled: Boolean(token || tracking),
    retry: false,
    gcTime: 0,
    refetchInterval: (query) => query.state.data?.status === "pending" ? 15_000 : false,
  });
  const statusData = review.data;
  const loginForDashboard = `/employerlogin?${new URLSearchParams({ returnTo: approvedTarget })}`;

  if (!token && !tracking) return <Navigate to={loginDestination("employer")} replace />;
  if (token && review.isSuccess && statusData?.status === "approved") {
    return <Navigate to={approvedTarget} replace />;
  }

  const handleEditInfo = () => {
    navigate(token ? "/employer/edit-info" : loginForDashboard);
  };

  const handleLogout = () => {
    clearRoleSession("employer");
    clearEmployerSignupTracking();
    localStorage.removeItem("employerAccountType");
    navigate("/employerlogin");
  };

  if (review.isPending) {
    return (
      <SharedAuthLayout role="employer" hideTabs>
        <div className="w-full flex flex-col items-center justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-action-primary mb-4"></div>
          <p className="text-text-secondary">در حال دریافت وضعیت پرونده...</p>
        </div>
      </SharedAuthLayout>
    );
  }

  if (!statusData) {
    const error = isAxiosError(review.error) && review.error.response?.status === 404
      ? "پرونده‌ای برای این حساب پیدا نشد."
      : "خطا در دریافت اطلاعات پرونده. لطفاً دوباره تلاش کنید.";
    return (
      <SharedAuthLayout role="employer" hideTabs>
        <div className="w-full flex flex-col items-center justify-center py-20 text-center">
          <p className="text-status-error font-bold mb-4">{error}</p>
          <Button onClick={() => void review.refetch()} disabled={review.isFetching}>تلاش دوباره</Button>
          <Button variant="secondary" onClick={handleLogout} className="mt-2">
            خروج از حساب
          </Button>
        </div>
      </SharedAuthLayout>
    );
  }

  const status = statusData.status;
  const fieldIssues = Array.isArray(statusData.field_issues) ? statusData.field_issues : [];
  const isLegal = (
    tracking?.accountType ?? (token ? getEmployerLoginType(token) : null) ?? localStorage.getItem("employerAccountType")
  ) === "legal";

  const hasIdentityIssue = fieldIssues.some(issue => 
    ["first_name", "last_name", "national_code", "phone", "father_name", "birth_date", "representative_first_name", "representative_last_name", "representative_national_code"].includes(issue.field)
  );
  const hasDocumentIssue = fieldIssues.some(issue => 
    ["identity_document", "establishment_document", "business_license", "activity_license", "authorization_document"].includes(issue.field)
  );
  const hasVideoIssue = fieldIssues.some(issue => issue.field === "verification_video");

  const statusBadgeMap: Record<SignupStatus, { label: string; className: string; icon: React.ReactNode }> = {
    pending: {
      label: "در حال بررسی",
      className: "bg-[#fef3c7] text-[#92400e]",
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="10" strokeWidth="2" />
          <path d="M12 6v6l4 2" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ),
    },
    needs_correction: {
      label: "نیاز به اصلاح",
      className: "bg-[#fee2e2] text-[#991b1b]",
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ),
    },
    approved: {
      label: "پذیرفته شده",
      className: "bg-[#d1fae5] text-[#065f46]",
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path d="M5 13l4 4L19 7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
    rejected: {
      label: "رد شده",
      className: "bg-[#fecaca] text-[#7f1d1d]",
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path d="M6 18L18 6M6 6l12 12" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
  };

  const statusBadge = statusBadgeMap[status];

  const titles: Record<SignupStatus, string> = {
    pending: "پرونده‌ت در صف بررسی ادمین است",
    needs_correction: `${fieldIssues.length} مورد از اطلاعات نیاز به اصلاح دارد`,
    approved: "خوش آمدی؛ می‌توانی وارد پنل شوی",
    rejected: "پرونده‌ت رد شده است",
  };

  const descriptions: Record<SignupStatus, string> = {
    pending: "اطلاعات ثبت‌شده در حال بررسی است. لطفاً منتظر بمانید.",
    needs_correction: "لطفاً موارد زیر را اصلاح کنید و دوباره ارسال کنید.",
    approved: "حساب شما تایید شد. از این پس می‌توانید آگهی ثبت کنید.",
    rejected: "متأسفانه پرونده شما رد شده است. برای اطلاعات بیشتر با پشتیبانی تماس بگیرید.",
  };

  return (
    <SharedAuthLayout role="employer" hideTabs>
      <div className="w-full text-right font-vazirmatn pb-12" dir="rtl">
        {/* Header */}
        <div className="flex justify-between items-start mb-6 mt-4">
          <div className="flex flex-col text-sm text-text-secondary gap-1">
            <span>کد رهگیری: <span className="font-bold text-text-primary" dir="ltr">{statusData.tracking_code}</span></span>
            <span>تاریخ ثبت: {formatJalaliDate(statusData.created_at)}</span>
            {statusData.reviewed_at && (
              <span>آخرین بروزرسانی: {formatJalaliDate(statusData.reviewed_at)}</span>
            )}
          </div>
          <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold ${statusBadge.className}`}>
            {statusBadge.icon}
            {statusBadge.label}
          </span>
        </div>

        {/* Title */}
        <div className="mb-6">
          <h1 style={{ fontFamily: "Vazirmatn", fontSize: "24px", fontWeight: "bold", color: "#262321", marginBottom: "8px" }}>
            {titles[status]}
          </h1>
          <p className="text-sm text-text-secondary leading-relaxed">
            {descriptions[status]}
          </p>
        </div>

        {/* Progress Timeline */}
        <div className="border border-[#e5e7eb] rounded-xl p-4 mb-4 bg-white">
          <h3 className="font-bold text-text-primary mb-3 text-sm">
            {status === "needs_correction" ? "وضعیت مراحل" : "ثبت شد"}
          </h3>
          <ul className="space-y-3">
            {/* مرحله ۱: اطلاعات هویتی */}
            <li className="flex items-center gap-2 text-sm">
              {status === "needs_correction" && hasIdentityIssue ? (
                <span className="w-5 h-5 rounded-full bg-[#ef4444] flex items-center justify-center flex-shrink-0">
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M12 9v2m0 4h.01" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                </span>
              ) : (
                <span className="w-5 h-5 rounded-full bg-[#10b981] flex items-center justify-center flex-shrink-0">
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M5 13l4 4L19 7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              )}
              <span className={status === "needs_correction" && hasIdentityIssue ? "text-[#991b1b] font-medium" : "text-text-primary"}>
                {isLegal 
                  ? (status === "needs_correction" && hasIdentityIssue ? "اطلاعات نماینده نیاز به اصلاح دارد" : "اطلاعات نماینده ثبت شد")
                  : (status === "needs_correction" && hasIdentityIssue ? "اطلاعات هویتی نیاز به اصلاح دارد" : "اطلاعات هویتی ثبت شد")}
              </span>
            </li>

            {/* مرحله ۲: مدارک */}
            <li className="flex items-center gap-2 text-sm">
              {status === "needs_correction" && hasDocumentIssue ? (
                <span className="w-5 h-5 rounded-full bg-[#ef4444] flex items-center justify-center flex-shrink-0">
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M12 9v2m0 4h.01" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                </span>
              ) : (
                <span className="w-5 h-5 rounded-full bg-[#10b981] flex items-center justify-center flex-shrink-0">
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M5 13l4 4L19 7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              )}
              <span className={status === "needs_correction" && hasDocumentIssue ? "text-[#991b1b] font-medium" : "text-text-primary"}>
                {isLegal 
                  ? (status === "needs_correction" && hasDocumentIssue ? "مدارک ثبتی نیاز به اصلاح دارد" : "مدارک ثبتی ثبت شد")
                  : (status === "needs_correction" && hasDocumentIssue ? "مدارک نیاز به اصلاح دارد" : "مدارک ثبت شد")}
              </span>
            </li>

            {/* مرحله ۳: ویدیو */}
            <li className="flex items-center gap-2 text-sm">
              {status === "needs_correction" && hasVideoIssue ? (
                <span className="w-5 h-5 rounded-full bg-[#ef4444] flex items-center justify-center flex-shrink-0">
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M12 9v2m0 4h.01" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                </span>
              ) : (
                <span className="w-5 h-5 rounded-full bg-[#10b981] flex items-center justify-center flex-shrink-0">
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M5 13l4 4L19 7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              )}
              <span className={status === "needs_correction" && hasVideoIssue ? "text-[#991b1b] font-medium" : "text-text-primary"}>
                {isLegal 
                  ? (status === "needs_correction" && hasVideoIssue ? "ویدیو تایید هویت نماینده نیاز به اصلاح دارد" : "ویدیو تایید هویت نماینده ثبت شد")
                  : (status === "needs_correction" && hasVideoIssue ? "ویدیو تایید هویت نیاز به اصلاح دارد" : "ویدیو تایید هویت ثبت شد")}
              </span>
            </li>

            {/* مرحله ۴: بررسی نهایی */}
            <li className="flex items-center gap-2 text-sm">
              {status === "approved" ? (
                <span className="w-5 h-5 rounded-full bg-[#10b981] flex items-center justify-center flex-shrink-0">
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M5 13l4 4L19 7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              ) : status === "needs_correction" || status === "rejected" ? (
                <span className="w-5 h-5 rounded-full bg-[#ef4444] flex items-center justify-center flex-shrink-0">
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M12 9v2m0 4h.01" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                </span>
              ) : (
                <span className="w-5 h-5 rounded-full bg-[#f59e0b] flex items-center justify-center flex-shrink-0 animate-pulse">
                  <span className="w-2 h-2 bg-white rounded-full"></span>
                </span>
              )}
              <span className={
                status === "approved" ? "text-text-primary" :
                status === "needs_correction" || status === "rejected" ? "text-[#991b1b] font-medium" :
                "text-[#92400e] font-medium"
              }>
                {status === "approved"
                  ? "بررسی نهایی تایید شد"
                  : status === "needs_correction"
                  ? "نیاز به اصلاح اطلاعات"
                  : status === "rejected"
                  ? "پرونده رد شد"
                  : "در حال بررسی نهایی"}
              </span>
            </li>
          </ul>
        </div>

        {/* Status Card */}
        <div className="border border-[#e5e7eb] rounded-xl p-4 mb-4 bg-white">
          <h3 className="font-bold text-text-primary mb-3 text-sm">وضعیت پرونده</h3>

          {status === "pending" && (
            <p className="text-sm text-text-secondary leading-relaxed">
              بررسی معمولاً ۳ تا ۵ روز کاری زمان می‌برد. در صورت تایید، از طریق پیامک به شما اطلاع داده می‌شود.
            </p>
          )}

          {status === "needs_correction" && (
            <div className="space-y-3">
              {statusData.review_message && (
                <div className="bg-[#fef3c7] border border-[#fcd34d] rounded-lg p-3">
                  <p className="text-sm text-[#92400e] font-medium">
                    {translateFieldIssueMessage(statusData.review_message)}
                  </p>
                </div>
              )}
              <ul className="space-y-2">
                {fieldIssues.map((issue, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2 text-sm border border-[#fecaca] bg-[#fef2f2] rounded-lg p-3"
                  >
                    <span className="w-5 h-5 rounded-full bg-[#ef4444] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path d="M12 9v2m0 4h.01" strokeWidth="3" strokeLinecap="round" />
                      </svg>
                    </span>
                    <div className="flex-1">
                      <p className="font-bold text-[#991b1b]">
                        {fieldNameMap[issue.field] || issue.field}
                      </p>
                      <p className="text-[#7f1d1d] text-xs mt-1">{translateFieldIssueMessage(issue.message)}</p>
                    </div>
                  </li>
                ))}
              </ul>
              {statusData.correction_attempts > 0 && (
                <p className="text-xs text-text-secondary">
                  تعداد تلاش‌های اصلاح: {statusData.correction_attempts} از {statusData.max_corrections} (باقی‌مانده: {statusData.corrections_remaining})
                </p>
              )}
            </div>
          )}

          {status === "approved" && (
            <div className="bg-[#d1fae5] border border-[#6ee7b7] rounded-lg p-3">
              <p className="text-sm text-[#065f46] font-medium">
                تبریک! حساب شما تایید شده است. از این پس می‌توانید آگهی ثبت کنید.
              </p>
            </div>
          )}

          {status === "rejected" && (
            <div className="bg-[#fecaca] border border-[#fca5a5] rounded-lg p-3">
              <p className="text-sm text-[#7f1d1d] font-medium">
                {statusData.review_message ? translateFieldIssueMessage(statusData.review_message) : "متأسفانه پرونده شما رد شده است."}
              </p>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-2">
          {status === "pending" && (
            <>
              <Button fullWidth variant="secondary" onClick={() => void review.refetch()} disabled={review.isFetching}>
                بررسی دوباره وضعیت
              </Button>
              <Button fullWidth variant="secondary">
                تماس با پشتیبانی
              </Button>
              <Button fullWidth variant="secondary" onClick={handleLogout}>
                خروج از پرونده
              </Button>
            </>
          )}

          {status === "needs_correction" && (
            <>
              <Button
                fullWidth
                onClick={handleEditInfo}
                className="bg-[#1d3557] hover:bg-[#457b9d] text-white"
              >
                {token ? "شروع اصلاح اطلاعات" : "ورود برای اصلاح اطلاعات"}
              </Button>
              <Button fullWidth variant="secondary">
                تماس با پشتیبانی
              </Button>
              <Button fullWidth variant="secondary" onClick={handleLogout}>
                خروج از پرونده
              </Button>
            </>
          )}

          {status === "approved" && (
            <>
              <Button
                fullWidth
                onClick={() => navigate(loginForDashboard, { replace: true })}
                className="bg-[#1d3557] hover:bg-[#457b9d] text-white"
              >
                ورود به داشبورد کارفرما
              </Button>
              <Button fullWidth variant="secondary" onClick={handleLogout}>
                خروج از حساب
              </Button>
            </>
          )}

          {status === "rejected" && (
            <>
              <Button fullWidth variant="secondary">
                تماس با پشتیبانی
              </Button>
              <Button fullWidth variant="secondary" onClick={handleLogout}>
                خروج از حساب
              </Button>
            </>
          )}
        </div>
      </div>
    </SharedAuthLayout>
  );
}
