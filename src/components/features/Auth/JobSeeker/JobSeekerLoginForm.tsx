import { hasAcknowledgedApproval } from "@/utils/approvalAcknowledgement";
import { useAuthStore } from "@/store/auth/useAuthStore";
import { registrationReviewService } from "@/services/Auth/JobSeeker/registrationReviewService";
import { safeReturnTo } from "@/services/api/session";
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
  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    if (globalError) setShowToast(true);
  }, [globalError]);

  const { register, handleSubmit, formState: { errors } } = useForm<LoginFormValues>({
    resolver: yupResolver(loginSchema),
    defaultValues: { mobile: "", password: "" },
    mode: "onChange",
  });

  const location = useLocation();
  const navigate = useNavigate();

  const [showSuccessToast, setShowSuccessToast] = useState(
    location.state?.passwordResetSuccess === true
  );

  return (
    <>
      <SharedLoginForm
        title="ورود به زدلنسر"
        description="با شماره موبایل وارد شو و فرصت‌های مناسب با مهارتت را ببین."
        mobile={{ ...register("mobile"), error: errors.mobile?.message }}
        password={{ ...register("password"), error: errors.password?.message }}
        forgotPasswordTo="/jobseekerlogin/forgot-password"
        signupTo="/jobseekerlogin?mode=signup"
        isLoading={isLoading}
        onSubmit={handleSubmit(async (values) => {
          const isSuccess = await login(values, "jobseeker");
          if (isSuccess) {
            const target = safeReturnTo("jobseeker", new URLSearchParams(location.search).get("returnTo"));
            if (hasAcknowledgedApproval("jobseeker", useAuthStore.getState().user?.id)) {
              try {
                const review = await registrationReviewService.getSignupReview();
                if (review.status === "approved") {
                  navigate(target?.startsWith("/seeker") ? target : "/seeker", { replace: true });
                  return;
                }
              } catch { /* The review page handles connection errors. */ }
            }
            navigate(target?.startsWith("/seeker") ? `/jobseekerlogin/review?${new URLSearchParams({ returnTo: target })}` : "/jobseekerlogin/review", { replace: true });
          }
        })}
      />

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
