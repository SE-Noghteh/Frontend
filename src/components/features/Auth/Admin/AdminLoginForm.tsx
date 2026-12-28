import { approvedDashboardTarget } from "@/utils/approvedDashboardTarget";

import { useEffect, useState } from "react";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useNavigate, useSearchParams } from "react-router-dom";

import { SharedLoginForm } from "../Shared/SharedLoginForm";
import { Toast } from "@/components/ui/Toast";
import { useAuth } from "@/hooks/useAuth";

import { adminLoginSchema } from "@/schemas/adminLoginSchema";
import type { AdminLoginValues } from "@/types/Auth/adminAuth";

export function AdminLoginForm() {
  const {
    login,
    isLoading,
    globalError,
  } = useAuth();

  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    if (globalError) {
      setShowToast(true);
    }
  }, [globalError]);

  const {
    register,
    handleSubmit,
    formState: {
      errors,
      isSubmitting,
    },
  } = useForm<AdminLoginValues>({
    resolver: yupResolver(adminLoginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
    mode: "onChange",
  });

  return (
    <>
      <SharedLoginForm
        title="ورود به پنل مدیریت"
        description="برای ورود به پنل مدیریت، نام کاربری و رمز عبور خود را وارد کنید."

        username={{
          ...register("username"),
          error: errors.username?.message,
        }}

        password={{
          ...register("password"),
          error: errors.password?.message,
        }}

        isLoading={isLoading || isSubmitting}

        onSubmit={handleSubmit(async (values) => {
          const isSuccess = await login(values, "admin");

          if (isSuccess) {
            navigate(approvedDashboardTarget("admin",params.get("returnTo")), {
              replace: true,
            });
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
    </>
  );
}
