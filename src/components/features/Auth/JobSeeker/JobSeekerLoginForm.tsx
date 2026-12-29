import { approvedDashboardTarget } from "@/utils/approvedDashboardTarget";
import { seekerReviewOptions } from "@/services/Auth/accountReviewQueries";
import { useQueryClient } from "@tanstack/react-query";
import { safeReturnTo, getRoleToken } from "@/services/api/session";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useLocation, useNavigate } from "react-router-dom";
import { SharedLoginForm } from "../Shared/SharedLoginForm";
import { Toast } from "@/components/ui/Toast";
import { useAuth } from "@/hooks/useAuth";
import { loginSchema } from "@/schemas/loginSchema";
import type { LoginFormValues } from "@/types/Auth/authTypes";

export function JobSeekerLoginForm() {
  const { login, isLoading, globalError } = useAuth();
  const queryClient = useQueryClient();
  const [reviewError,setReviewError] = useState("");
  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    if (globalError) setShowToast(true);
  }, [globalError]);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginFormValues>({
    resolver: yupResolver(loginSchema),
    defaultValues: { mobile: "", password: "" },
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  const location = useLocation();
  const navigate = useNavigate();

  const [showSuccessToast, setShowSuccessToast] = useState(
    location.state?.passwordResetSuccess === true
  );

  return (
    <>
      <SharedLoginForm
        title="ورود کارجو"
        description="با شماره موبایل وارد شو و فرصت‌های مناسب با مهارتت را ببین."
        mobile={{ ...register("mobile"), error: errors.mobile?.message }}
        password={{ ...register("password"), error: errors.password?.message }}
        forgotPasswordTo="/jobseekerlogin/forgot-password"
        signupTo="/jobseekerlogin?mode=signup"
        isLoading={isLoading || isSubmitting}
        onSubmit={handleSubmit(async (values) => {
          setReviewError("");
          const isSuccess = await login(values, "jobseeker");
          if (isSuccess) {
            const target = safeReturnTo("jobseeker", new URLSearchParams(location.search).get("returnTo"));
            try {
              const token = getRoleToken("jobseeker");
              if(!token) throw new Error("نشست ورود معتبر نیست.");
              const review = await queryClient.fetchQuery(seekerReviewOptions(token));
              if(getRoleToken("jobseeker") !== token) return;
              if (review.status === "approved") {
                navigate(approvedDashboardTarget("jobseeker", target), { replace: true });
                return;
              }
            } catch { setReviewError("بررسی وضعیت حساب انجام نشد. لطفاً دوباره تلاش کنید."); return; }
            navigate(target?.startsWith("/seeker") ? `/jobseekerlogin/review?${new URLSearchParams({ returnTo: target })}` : "/jobseekerlogin/review", { replace: true });
          }
        })}
      />

      {reviewError && <p role="alert" className="text-error text-label mt-2">{reviewError}</p>}
      {showToast && (
        <Toast
          title="ورود انجام نشد"
          description={globalError || undefined}
          onClose={() => setShowToast(false)}
        />
      )}
      {showSuccessToast && (
        <Toast
          title="رمز جدید ثبت شد"
          description="از این به بعد میتوانی با شماره و رمز جدید وارد شوی."
          variantClass="bg-surface-success border-status-success text-status-success"
          onClose={() => setShowSuccessToast(false)}
        />
      )}
    </>
  );
}
