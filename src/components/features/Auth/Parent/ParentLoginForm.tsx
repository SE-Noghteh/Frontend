import { approvedDashboardTarget } from "@/utils/approvedDashboardTarget";
import { useQueryClient } from "@tanstack/react-query";
import { parentProfileOptions } from "@/services/Auth/accountReviewQueries";
import { safeReturnTo, getRoleToken } from "@/services/api/session";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { SharedLoginForm } from "../Shared/SharedLoginForm";
import { AuthNotice } from "@/components/features/Auth/Parent/AuthNotice";
import { getStoredParentSignupTrackingCode, loginParent } from "@/services/Auth/Parent/parentAuthService";
import { useParentAuthStore } from "@/store/auth/useParentAuthStore";
import { useToastStore } from "@/store/ui/useToastStore";
import { normalizePhone } from "@/utils/normalizeDigits";

const PHONE_PATTERN = /^09\d{9}$/;

export function ParentLoginForm() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params] = useSearchParams();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  
  const [errors, setErrors] = useState<{
    phone?: string;
    password?: string;
  }>({});
  const [isLoading, setIsLoading] =
    useState(false);

  const setSession = useParentAuthStore(
    (state) => state.setSession,
  );
  const showToast = useToastStore(
    (state) => state.showToast,
  );

  const validate = () => {
    const next: typeof errors = {};

    if (!PHONE_PATTERN.test(phone)) {
      next.phone =
        "شماره موبایل باید با ۰۹ شروع شود و ۱۱ رقم داشته باشد.";
    }

    if (!password) {
      next.password = "رمز عبور را وارد کن.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (
    event: React.FormEvent,
  ) => {
    event.preventDefault();

    if (isLoading || !validate()) return;

    setIsLoading(true);
    setErrors({});

    try {
      const response = await loginParent(
        phone,
        password,
      );

      queryClient.clear();
      setSession(response, false);

      const token = getRoleToken("parent");
      let profile = response.data;
      if (profile.admin_approval_status === "approved") {
        try {
          if (!token) throw new Error("نشست ورود معتبر نیست.");
          profile = await queryClient.fetchQuery(parentProfileOptions(token));
          if (getRoleToken("parent") !== token) return;
        } catch {
          showToast({tone:"error",title:"بررسی وضعیت حساب ناموفق بود",description:"دوباره تلاش کنید."});
          return;
        }
      }
      const reviewStatus = profile.admin_approval_status ?? "pending";
      const isApproved = reviewStatus === "approved";

      showToast({
        tone: "success",
        title: "ورود موفق بود",
        description: isApproved
          ? `خوش آمدی ${response.data.first_name}`
          : reviewStatus === "rejected"
            ? "پرونده والد نیازمند اصلاح است؛ پیام مدیر را بررسی کن."
            : "پرونده والد در انتظار بررسی مدیر سامانه است.",
      });

      const target = safeReturnTo("parent", params.get("returnTo"));
      navigate(
        isApproved ? approvedDashboardTarget("parent", target) : target ? `/parent/case?${new URLSearchParams({ returnTo: target })}` : "/parent/case",
        { replace: true },
      );
    } catch {
      // Backend errors are displayed by the parent API toast interceptor.
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SharedLoginForm
      title="ورود والد"
      description="با شماره موبایل و رمز عبوری که هنگام ساخت حساب ثبت کرده‌ای وارد شو."
      mobile={{ value: phone, error: errors.phone, onChange: (event) => {
        setPhone(normalizePhone(event.target.value));
        setErrors((current) => ({ ...current, phone: undefined }));
      } }}
      password={{ value: password, error: errors.password, onChange: (event) => {
        setPassword(event.target.value);
        setErrors((current) => ({ ...current, password: undefined }));
      } }}
      forgotPasswordTo="/parent/forgot-password"
      signupTo="/parent/signup"
      signupPrompt="هنوز حساب والد نداری؟"
      notice={params.get("session") === "expired" && getStoredParentSignupTrackingCode() ? (
        <Link to="/parent/case" className="text-caption font-bold text-action-primary hover:underline">
          پیگیری نتیجه پرونده با کد پیگیری ذخیره‌شده
        </Link>
      ) : null}
      isLoading={isLoading}
      onSubmit={handleSubmit}
    >
      <AuthNotice>ثبت‌نام والد فقط با کد دعوت معتبر فرزند امکان‌پذیر است.</AuthNotice>
    </SharedLoginForm>
  );
}
