import { useNavigate } from "react-router-dom";
import { ErrorPage } from "@/components/features/Error/ErrorPage";
import { Icon401 } from "@/components/features/Error/ErrorIcons";

export function UnauthorizedPage() {
  const navigate = useNavigate();
  return (
    <ErrorPage
      code="401"
      title="نیاز به احراز هویت"
      description="برای ادامه کار، لطفاً وارد حساب کاربری خود شوید."
      icon={<Icon401 />}
      primaryAction={{
        label: "ورود به حساب",
        onClick: () => navigate("/employerlogin"),
        icon: (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4" />
            <polyline points="10 17 15 12 10 7" />
            <line x1="15" y1="12" x2="3" y2="12" />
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