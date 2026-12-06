import { useQueryClient } from "@tanstack/react-query";
import { SessionExpiredNotice } from "@/components/features/Auth/SessionExpiredNotice";
import { safeReturnTo } from "@/services/api/session";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { AuthField } from "@/components/features/Auth/Parent/AuthField";
import { AuthNotice } from "@/components/features/Auth/Parent/AuthNotice";
import { Button } from "@/components/ui/Button";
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

    if (!validate()) return;

    setIsLoading(true);
    setErrors({});

    try {
      const response = await loginParent(
        phone,
        password,
      );

      queryClient.clear();
      setSession(response, false);

      const reviewStatus =
        response.data.admin_approval_status ?? "pending";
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
        isApproved ? (target ?? "/parent/dashboard") : "/parent/case",
        { replace: true },
      );
    } catch {
      // Backend errors are displayed by the parent API toast interceptor.
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto flex w-full max-w-[620px] flex-col gap-4"
    >
      <div>
        <h1 className="text-page-title font-black text-text-primary">
          ورود والد
        </h1>
        <p className="mt-1 text-label leading-7 text-text-secondary">
          با شماره موبایل و رمز عبوری که هنگام ساخت حساب
          ثبت کرده‌ای وارد شو.
        </p>
      </div>

      <SessionExpiredNotice />
      {params.get("session") === "expired" && getStoredParentSignupTrackingCode() && (
        <Link to="/parent/case" className="text-caption font-bold text-action-primary hover:underline">پیگیری نتیجه پرونده با کد پیگیری ذخیره‌شده</Link>
      )}

      <AuthField
        label="شماره موبایل"
        requiredMark
        type="tel"
        inputMode="tel"
        dir="ltr"
        placeholder="0912 123 4567"
        value={phone}
        error={errors.phone}
        onChange={(event) => {
          setPhone(normalizePhone(event.target.value));
          setErrors((current) => ({
            ...current,
            phone: undefined,
          }));
        }}
      />

      <AuthField
        label="رمز عبور"
        requiredMark
        password
        dir="ltr"
        placeholder="••••••••"
        value={password}
        error={errors.password}
        onChange={(event) => {
          setPassword(event.target.value);
          setErrors((current) => ({
            ...current,
            password: undefined,
          }));
        }}
      />

      <div className="flex items-center justify-start">
  <Link
    to="/parent/forgot-password"
    className="text-caption font-bold text-action-primary hover:underline"
  >
    رمز را فراموش کرده‌ای؟
  </Link>
</div>

      <Button
        type="submit"
        fullWidth
        loading={isLoading}
        className="mt-1"
      >
        ورود
      </Button>

      <p className="text-center text-caption text-text-secondary">
        هنوز حساب والد نداری؟{" "}
        <Link
          to="/parent/signup"
          className="font-bold text-action-primary hover:underline"
        >
          ساخت حساب
        </Link>
      </p>

      <AuthNotice>
        ثبت‌نام والد فقط با کد دعوت معتبر فرزند امکان‌پذیر
        است.
      </AuthNotice>
    </form>
  );
}
