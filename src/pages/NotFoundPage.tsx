import { useNavigate } from "react-router-dom";
import { ErrorPage } from "@/components/features/Error/ErrorPage";
import { Icon404 } from "@/components/features/Error/ErrorIcons";

export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <ErrorPage
      code="404"
      title="صفحه پیدا نشد"
      description="صفحه مورد نظر شما یافت نشد. لطفاً آدرس را بررسی کرده و دوباره تلاش کنید."
      icon={<Icon404 />}
      primaryAction={{
        label: "بازگشت به خانه",
        onClick: () => navigate("/"),
        icon: (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
        ),
      }}
      secondaryAction={{
        label: "تماس با پشتیبانی",
        onClick: () => navigate("/support"),
        icon: (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
          </svg>
        ),
      }}
    />
  );
}