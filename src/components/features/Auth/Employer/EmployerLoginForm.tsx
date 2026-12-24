import { approvedDashboardTarget } from "@/utils/approvedDashboardTarget";
import { employerReviewOptions } from "@/services/Auth/accountReviewQueries";
import { useQueryClient } from "@tanstack/react-query";
import { getRoleToken, safeReturnTo } from "@/services/api/session";
import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { SharedLoginForm } from "../Shared/SharedLoginForm";
import { Toast } from "@/components/ui/Toast";
import { useAuth } from "@/hooks/useAuth";
import { useToastStore } from "@/store/ui/useToastStore";
import type { LoginFormValues } from "@/types/Auth/authTypes";

export function EmployerLoginForm() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params] = useSearchParams();
  const { login, isLoading, globalError } = useAuth();
  const showGlobalToast = useToastStore((state) => state.showToast);

  const [checkingReview, setCheckingReview] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ mobile?: string; password?: string }>({});

  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastDesc, setToastDesc] = useState("");

  const [formData, setFormData] = useState<LoginFormValues>({
    authMethod: "mobile",
    loginMethod: "password",
    mobile: "",
    email: "",
    password: "",
    otpCode: "",
    rememberMe: false,
  });

  useEffect(() => {
    if (globalError) {
      setToastMessage("ورود ناموفق");
      setToastDesc(globalError);
      setShowToast(true);
      const timer = setTimeout(() => setShowToast(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [globalError]);

  const handleChange = (field: keyof LoginFormValues, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (localError) setLocalError(null);
    if (fieldErrors[field as keyof typeof fieldErrors]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || checkingReview) return;
    setLocalError(null);
    setFieldErrors({});

    const newErrors: { mobile?: string; password?: string } = {};

    if (!formData.mobile.trim()) {
      newErrors.mobile = "شماره موبایل را وارد کنید";
    } else {
      const mobileRegex = /^09\d{9}$/;
      if (!mobileRegex.test(formData.mobile)) {
        newErrors.mobile = "شماره موبایل معتبر نیست. شماره باید با 09 شروع شود و 11 رقم داشته باشد";
      }
    }

    if (!formData.password?.trim()) {
      newErrors.password = "رمز عبور را وارد کنید";
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      return;
    }

    setCheckingReview(true);
    try {
      const loginSucceeded = await login(formData, "employer");
      if (!loginSucceeded) return;
      const token = getRoleToken("employer");
      try {
        if (!token) throw new Error("نشست ورود معتبر نیست.");
        const review = await queryClient.fetchQuery(employerReviewOptions(token));
        if (getRoleToken("employer") !== token) return;
        if (review?.status === "approved") {
          showGlobalToast({ tone: "success", title: "ورود موفقیت‌آمیز", description: "خوش آمدید!" });
          navigate(approvedDashboardTarget("employer", params.get("returnTo")), { replace: true });
          return;
        }
      } catch { setLocalError("بررسی وضعیت حساب انجام نشد. لطفاً دوباره تلاش کنید."); return; }
      const target = safeReturnTo("employer", params.get("returnTo"));
      navigate(target ? `/employer/status?${new URLSearchParams({ returnTo: target })}` : "/employer/status", { replace: true });
    } finally {
      setCheckingReview(false);
    }
  };

  return (
    <SharedLoginForm
      title="ورود کارفرما"
      description="با شمارهٔ موبایل و رمز عبور وارد پنل کارفرما شو و آگهی‌ها و همکاری‌هایت را مدیریت کن."
      mobile={{ value: formData.mobile, error: fieldErrors.mobile, onChange: (e) => handleChange("mobile", e.target.value) }}
      password={{ value: formData.password, error: fieldErrors.password, onChange: (e) => handleChange("password", e.target.value) }}
      forgotPasswordTo="/employer/forgot-password"
      signupTo="/employerlogin?mode=signup"
      isLoading={isLoading || checkingReview}
      onSubmit={handleSubmit}
    >
      {showToast && (
        <Toast
          title={toastMessage}
          description={toastDesc}
          onClose={() => setShowToast(false)}
        />
      )}

      {localError && <div className="text-error text-sm mt-2">{localError}</div>}
    </SharedLoginForm>
  );
}
