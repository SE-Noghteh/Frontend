import { SessionExpiredNotice } from "@/components/features/Auth/SessionExpiredNotice";
import { safeReturnTo } from "@/services/api/session";
import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Toast } from "@/components/ui/Toast";
import { useAuth } from "@/hooks/useAuth";
import { useToastStore } from "@/store/ui/useToastStore";
import type { LoginFormValues } from "@/types/Auth/authTypes";

export function EmployerLoginForm() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { login, isLoading, globalError } = useAuth();
  const showGlobalToast = useToastStore((state) => state.showToast);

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

    // The auth hook returns true only when the employer login request succeeds.
    // Do not use a possibly stale localStorage token as the success condition.
    const loginSucceeded = await login(formData, "employer");
    if (!loginSucceeded) return;

    showGlobalToast({
      tone: "success",
      title: "ورود موفقیت‌آمیز",
      description: "خوش آمدید! در حال ورود به داشبورد کارفرما هستید.",
    });
    navigate(safeReturnTo("employer", params.get("returnTo")) ?? "/employer/ads", { replace: true });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-6 w-full text-right font-vazirmatn pb-12 relative"
      dir="rtl"
    >
      <div className="text-right mb-3">
        <h1 style={{ fontFamily: "Vazirmatn", fontSize: "32px", fontWeight: "bold", color: "#262321" }}>
          ورود کارفرما
        </h1>
        <p className="text-label text-text-secondary leading-relaxed">
          با شمارهٔ موبایل و رمز عبور وارد پنل کارفرما شو و آگهی‌ها و همکاری‌هایت را مدیریت کن.
        </p>
      </div>

      <SessionExpiredNotice />

      <Input
        label="شماره موبایل"
        isRequired
        type="tel"
        dir="rtl"
        placeholder="09xx xxx xxxx"
        helperText="شماره موبایل خود را وارد کنید."
        value={formData.mobile}
        onChange={(e) => handleChange("mobile", e.target.value)}
        error={fieldErrors.mobile}
      />

      <PasswordInput
        label="رمز عبور"
        isRequired
        placeholder="••••••••"
        helperText="رمز عبور خود را وارد کنید."
        value={formData.password}
        onChange={(e) => handleChange("password", e.target.value)}
        error={fieldErrors.password}
      >
        <a
          href="/employer/forgot-password"
          className="text-label font-bold text-action-primary hover:underline mt-2 inline-block"
        >
          فراموشی رمز
        </a>
      </PasswordInput>

      <Button type="submit" loading={isLoading} fullWidth className="mt-2">
        {isLoading ? "در حال ورود..." : "ورود"}
      </Button>

      {showToast && (
        <Toast
          type="error"
          title={toastMessage}
          description={toastDesc}
          onClose={() => setShowToast(false)}
        />
      )}

      {localError && <div className="text-red-500 text-sm mt-2">{localError}</div>}
    </form>
  );
}
