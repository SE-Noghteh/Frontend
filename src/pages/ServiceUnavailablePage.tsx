import { useNavigate } from "react-router-dom";
import { ErrorPage } from "@/components/features/Error/ErrorPage";
import { Icon503 } from "@/components/features/Error/ErrorIcons";

export function ServiceUnavailablePage() {
  const navigate = useNavigate();
  return (
    <ErrorPage
      code="503"
      title="سرویس در دسترس نیست"
      description="سرویس موقتاً در دسترس نیست. لطفاً کمی بعد دوباره تلاش کنید."
      icon={<Icon503 />}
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