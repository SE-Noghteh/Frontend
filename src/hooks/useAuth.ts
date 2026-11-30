// src/hooks/useAuth.ts
import { useState } from "react";
import { useNavigate } from "react-router-dom"; // ← اضافه شد
import { isAxiosError } from "axios";
import { login as loginEmployerService } from "@/services/Auth/authService";
import { login as loginJobSeekerService } from "@/services/Auth/JobSeeker/jobSeekerAuthService";
import { useAuthStore } from "@/store/auth/useAuthStore";
import type { LoginFormValues } from "@/types/Auth/authTypes";
import { getBackendFieldErrors } from "@/services/Auth/employerAuthService";

export function useAuth() {
  const navigate = useNavigate(); // ← اضافه شد
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const setUser = useAuthStore((state) => state.setUser);
  const isLoading = useAuthStore((state) => state.isLoading);
  const setLoading = useAuthStore((state) => state.setLoading);

  const [globalError, setGlobalError] = useState<string | null>(null);

  const login = async (values: LoginFormValues, role: "employer" | "jobseeker" = "employer") => {
    setLoading(true);
    setGlobalError(null);

    try {
      let response;
      if (role === "jobseeker") {
        response = await loginJobSeekerService(values);
      } else {
        if (!values.mobile.trim() || !values.password?.trim()) {
          throw new Error("شماره موبایل و رمز عبور را وارد کنید");
        }
        response = await loginEmployerService(values);
      }
      
      setUser(response.user);
      
      // هدایت به صفحه وضعیت پرونده
      if (role === "employer") {
        navigate("/employer/status");
      }
      
    } catch (error: any) {
      if (role === "jobseeker") {
        setGlobalError(resolveLoginErrorMessage(error));
      } else {
        const translated = getBackendFieldErrors(error);
        setGlobalError(translated.message || error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("employerAccessToken");
    localStorage.removeItem("token");
    localStorage.removeItem("access_token");
    
    setUser(null);
    setGlobalError(null);
  };

  return { 
    user, 
    isAuthenticated, 
    login, 
    logout,
    isLoading, 
    globalError 
  };
}

function resolveLoginErrorMessage(error: unknown): string {
  if (!isAxiosError(error) || !error.response) {
    return "خطا در برقراری ارتباط با سرور. لطفا اتصال اینترنت خود را بررسی کنید.";
  }

  const { status, data } = error.response;
  const serverMessage =
    typeof data === "object" && data !== null && "message" in data
      ? String((data as { message?: unknown }).message ?? "")
      : "";

  switch (status) {
    case 400:
    case 422:
      return serverMessage || "اطلاعات وارد شده معتبر نیست.";
    case 401:
      return "اطلاعات ورود نادرست است، شماره موبایل یا رمز عبور را دوباره بررسی کن.";
    case 404:
      return "حساب کاربری با این مشخصات پیدا نشد.";
    case 429:
      return "تعداد تلاش‌های شما برای ورود بیش از حد مجاز بوده است. لطفاً ۱۵ دقیقه دیگر دوباره تلاش کنید.";
    default:
      return serverMessage || "خطایی رخ داده است، لطفا دوباره تلاش کنید.";
  }
}