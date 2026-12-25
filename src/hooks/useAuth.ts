
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { clearRoleSession, rememberExpiry } from "@/services/api/session";
import { isAxiosError } from "axios";

import {
  login as loginEmployerService,
} from "@/services/Auth/authService";

import {
  login as loginJobSeekerService,
} from "@/services/Auth/JobSeeker/jobSeekerAuthService";

import {
  login as loginAdminService,
  type AdminLoginResponse,
} from "@/services/Auth/Admin/adminAuthService";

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

import type {
  AdminLoginValues,
} from "@/types/Auth/adminAuth";


// --------------------------------------------------
// Types
// --------------------------------------------------

type AuthRole = "employer" | "jobseeker" | "admin";

type AuthLoginValues =
  | LoginFormValues
  | AdminLoginValues;


// --------------------------------------------------
// Hook
// --------------------------------------------------

export function useAuth() {
  const queryClient = useQueryClient();

  const user = useAuthStore(
    (state) => state.user,
  );

  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated,
  );

  const setUser = useAuthStore(
    (state) => state.setUser,
  );

  const isLoading = useAuthStore(
    (state) => state.isLoading,
  );

  const setLoading = useAuthStore(
    (state) => state.setLoading,
  );

  const logoutStore = useAuthStore(
    (state) => state.logout,
  );

  const [globalError, setGlobalError] =
    useState<string | null>(null);

  // --------------------------------------------------
  // Login
  // --------------------------------------------------

  const login = async (
    values: AuthLoginValues,
    role: AuthRole = "employer",
  ): Promise<boolean> => {

    setLoading(true);
    setGlobalError(null);


    try {
      // ----------------------------------------------
      // Admin Login
      // ----------------------------------------------
    
      if (role === "admin") {
        const adminValues = values as AdminLoginValues;
    
        if (
          !adminValues.username.trim() ||
          !adminValues.password.trim()
        ) {
          throw new Error(
            "نام کاربری و رمز عبور را وارد کنید."
          );
        }
    
        // مستقل از AuthResponse
        const adminResponse = await loginAdminService(
          adminValues
        );
    
        if (!adminResponse.access_token) {
          throw new Error(
            "توکن ورود از سرور دریافت نشد."
          );
        }
    
        // Clear previous sessions
        clearRoleSession("employer");
        clearRoleSession("jobseeker");
        clearEmployerSession();
    
        localStorage.removeItem("employerAccessToken");
        localStorage.removeItem("employerAccountType");
    
        useParentAuthStore.getState().clearSession();
    
        // Save admin token

        localStorage.removeItem("accessToken");
        localStorage.setItem("adminAccessToken", adminResponse.access_token);
        rememberExpiry("admin", adminResponse.access_token, adminResponse.expires_at);
        sessionStorage.removeItem("zedlancer:agreement-studio:demo:v1");
    
        localStorage.removeItem("token");
        localStorage.removeItem("access_token");
    
        queryClient.clear();
    
        setUser({
          username: adminResponse.username,
          role: "admin",
        });
    
        return true;
      }
    
      // ----------------------------------------------
      // Employer / JobSeeker Login
      // ----------------------------------------------
    
      let response:
        | Awaited<ReturnType<typeof loginEmployerService>>
        | Awaited<ReturnType<typeof loginJobSeekerService>>;
    
      if (role === "jobseeker") {
        response = await loginJobSeekerService(
          values as LoginFormValues
        );
    
        clearRoleSession("employer");
        clearEmployerSession();
    
      } else {
        const employerValues = values as LoginFormValues;
    
        if (
          !employerValues.mobile.trim() ||
          !employerValues.password?.trim()
        ) {
          throw new Error(
            "شماره موبایل و رمز عبور را وارد کنید."
          );
        }
    
        response = await loginEmployerService(
          employerValues
        );
    
        clearRoleSession("jobseeker");
        clearEmployerSession();
      }
    
      // Clear previous admin session
      clearRoleSession("admin");
    
      useParentAuthStore.getState().clearSession();
    
      const token =
        response.accessToken ||
        (response as any).access_token;
    
      if (token) {
        if (role === "jobseeker") localStorage.setItem("accessToken", token);
    
        if (role === "employer") {
          localStorage.setItem(
            "employerAccessToken",
            token
          );
        }
      }
    
      sessionStorage.removeItem("zedlancer:agreement-studio:demo:v1");
      queryClient.clear();
    
      setUser({
        ...response.user,
        role,
      });
    
      if (role === "employer") {
        localStorage.setItem(
          "employerAccountType",
          response.employerType === "legal"
            ? "legal"
            : "real"
        );
      }
    
      return true;
    
    } catch (error: unknown) {
      if (role === "admin") {
        setGlobalError(resolveAdminLoginError(error));
    
      } else if (role === "jobseeker") {
        setGlobalError(resolveLoginErrorMessage(error));
    
      } else {
        const translated = getBackendFieldErrors(error);
    
        setGlobalError(
          translated.message ||
          (
            error instanceof Error
              ? error.message
              : "خطایی رخ داده است."
          )
        );
      }
    
      return false;
    
    } finally {
      setLoading(false);
    }
    
  };

  // --------------------------------------------------
  // Logout
  // --------------------------------------------------

  const logout = () => {
    clearRoleSession("employer");
    clearRoleSession("jobseeker");
    clearRoleSession("admin");
    localStorage.removeItem("accessToken");
    localStorage.removeItem("token");
    localStorage.removeItem("access_token");
    localStorage.removeItem("employerAccountType");
    sessionStorage.removeItem("zedlancer:agreement-studio:demo:v1");
    clearEmployerSession();
    useParentAuthStore.getState().clearSession();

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

// --------------------------------------------------
// Admin Error Handler
// --------------------------------------------------

function resolveAdminLoginError(
  error: unknown,
): string {

  if (error instanceof Error && !isAxiosError(error)) {
    return error.message;
  }

  if (!isAxiosError(error)) {
    return "خطایی رخ داده است. لطفاً دوباره تلاش کنید.";
  }

  if (!error.response) {
    return "خطا در برقراری ارتباط با سرور. لطفاً اتصال اینترنت خود را بررسی کنید.";
  }

  const { status, data } = error.response;

  if (
    typeof data === "object" &&
    data !== null
  ) {
    const responseData = data as {
      message?: unknown;
      messages?: unknown;
    };

    // Backend Persian message
    if (
      typeof responseData.message === "string" &&
      responseData.message.trim()
    ) {
      return responseData.message;
    }

    // Backend validation messages
    if (
      responseData.messages &&
      typeof responseData.messages === "object"
    ) {
      const messages = Object.values(
        responseData.messages as Record<string, unknown>,
      )
        .flatMap((value) =>
          Array.isArray(value) ? value : [value],
        )
        .filter(
          (value): value is string =>
            typeof value === "string" && Boolean(value.trim()),
        );

      if (messages.length) {
        return messages.join("، ");
      }
    }
  }

  switch (status) {
    case 400:
      return "اطلاعات وارد شده معتبر نیست.";

    case 401:
      return "نام کاربری یا رمز عبور صحیح نیست.";

    case 429:
      return "تعداد تلاش‌های ورود بیش از حد مجاز است. لطفاً پس از مدتی دوباره تلاش کنید.";

    case 500:
      return "خطای داخلی سرور. لطفاً بعداً دوباره تلاش کنید.";

    default:
      return "ورود انجام نشد. لطفاً دوباره تلاش کنید.";
  }
}

// --------------------------------------------------
// Job Seeker Error Handler
// --------------------------------------------------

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
