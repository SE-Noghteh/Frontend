import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { clearRoleSession } from "@/services/api/session";
import { isAxiosError } from "axios";

import {
  login as loginEmployerService,
} from "@/services/Auth/authService";

import {
  login as loginJobSeekerService,
} from "@/services/Auth/JobSeeker/jobSeekerAuthService";

import {
  getBackendFieldErrors,
} from "@/services/Auth/employerAuthService";

import {
  clearEmployerSession,
} from "@/services/Employer/workDraftApi";

import { useAuthStore } from "@/store/auth/useAuthStore";
import { useParentAuthStore } from "@/store/auth/useParentAuthStore";

import type {
  LoginFormValues,
} from "@/types/Auth/authTypes";

export function useAuth() {
  const queryClient = useQueryClient();
  const user = useAuthStore(state => state.user);

  const isAuthenticated = useAuthStore(
    state => state.isAuthenticated,
  );

  const setUser = useAuthStore(state => state.setUser);

  const isLoading = useAuthStore(
    state => state.isLoading,
  );

  const setLoading = useAuthStore(
    state => state.setLoading,
  );

  const logoutStore = useAuthStore(
    state => state.logout,
  );

  const [globalError, setGlobalError] =
    useState<string | null>(null);

  const login = async (
    values: LoginFormValues,
    role: "employer" | "jobseeker" = "employer",
  ): Promise<boolean> => {

    setLoading(true);
    setGlobalError(null);

    try {
      let response;

      if (role === "jobseeker") {
        response = await loginJobSeekerService(values);

        clearRoleSession("employer");

      } else {
        if (
          !values.mobile.trim() ||
          !values.password?.trim()
        ) {
          throw new Error(
            "شماره موبایل و رمز عبور را وارد کنید",
          );
        }

        response = await loginEmployerService(values);

        clearRoleSession("jobseeker");
        clearEmployerSession();
      }

      // A successful role switch must not leave the previous parent session
      // active alongside the shared authentication state.
      useParentAuthStore.getState().clearSession();

      const token = response.accessToken || (response as any).access_token;
      if (token) {
        localStorage.setItem("accessToken", token);
        if (role === "employer") {
          localStorage.setItem("employerAccessToken", token);
        }
      }

      queryClient.clear();
      setUser({
        ...response.user,
        role,
      });

      // 🔥 ذخیره نوع کارفرما برای استفاده در صفحه وضعیت
      const employerType = (response as any).user?.employer_type || "individual";
      localStorage.setItem("employerAccountType", employerType === "legal" ? "legal" : "real");

      return true;

    } catch (error: unknown) {

      if (role === "jobseeker") {
        setGlobalError(
          resolveLoginErrorMessage(error),
        );
      } else {
        const translated =
          getBackendFieldErrors(error);
        setGlobalError(
          translated.message ||
          (
            error instanceof Error
              ? error.message
              : "خطایی رخ داده است."
          ),
        );
      }

      return false;

    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("employerAccessToken");
    localStorage.removeItem("accessToken");
    localStorage.removeItem("token");
    localStorage.removeItem("access_token");
    localStorage.removeItem("employerAccountType");

    clearEmployerSession();
    clearRoleSession("employer");
    clearRoleSession("jobseeker");

    logoutStore();
    queryClient.clear();

    setGlobalError(null);
  };

  return {
    user,
    isAuthenticated,
    login,
    logout,
    isLoading,
    globalError,
  };
}

function resolveLoginErrorMessage(
  error: unknown,
): string {

  if (!isAxiosError(error) || !error.response) {
    return "خطا در برقراری ارتباط با سرور. لطفا اتصال اینترنت خود را بررسی کنید.";
  }

  const { status, data } = error.response;

  const serverMessage =
    typeof data === "object" &&
    data !== null &&
    "message" in data
      ? String(
          (data as { message?: unknown }).message ?? "",
        )
      : "";

  switch (status) {
    case 400:
    case 422:
      return (
        serverMessage ||
        "اطلاعات وارد شده معتبر نیست."
      );

    case 401:
      return "اطلاعات ورود نادرست است، شماره موبایل یا رمز عبور را دوباره بررسی کن.";

    case 404:
      return "حساب کاربری با این مشخصات پیدا نشد.";

    case 429:
      return "تعداد تلاش‌های شما برای ورود بیش از حد مجاز بوده است. لطفاً ۱۵ دقیقه دیگر دوباره تلاش کنید.";

    default:
      return (
        serverMessage ||
        "خطایی رخ داده است، لطفا دوباره تلاش کنید."
      );
  }
}