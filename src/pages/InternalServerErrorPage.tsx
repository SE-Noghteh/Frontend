import { useNavigate } from "react-router-dom";
import { ErrorPage } from "@/components/features/Error/ErrorPage";
import { Icon500 } from "@/components/features/Error/ErrorIcons";

export function InternalServerErrorPage({ routeError = false }: { routeError?: boolean }) {
  const navigate = useNavigate();
  return (
    <ErrorPage
      code="500"
      title={routeError ? "خطا در نمایش صفحه" : "خطای داخلی سرور"}
      description={routeError
        ? "نمایش این صفحه با خطا روبه‌رو شد. لطفاً دوباره تلاش کنید."
        : "متأسفانه مشکلی در سرور رخ داده است. لطفاً کمی بعد دوباره تلاش کنید."}
      icon={<Icon500 />}
      primaryAction={{
        label: "تلاش مجدد",
        onClick: () => window.location.reload(),
        icon: (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="23 4 23 10 17 10" />
            <path d="M20.49 15a9 9 0 11-2.12-9.36L23 10" />
          </svg>
        ),
      }}
      secondaryAction={{
        label: "بازگشت به خانه",
        onClick: () => navigate("/"),
        icon: (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
        ),
      }}
    />
  );
}
