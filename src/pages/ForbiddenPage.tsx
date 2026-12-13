import { useNavigate } from "react-router-dom";
import { ErrorPage } from "@/components/features/Error/ErrorPage";
import { Icon403 } from "@/components/features/Error/ErrorIcons";

export function ForbiddenPage() {
  const navigate = useNavigate();
  return (
    <ErrorPage
      code="403"
      title="دسترسی غیرمجاز"
      description="شما اجازه دسترسی به این صفحه را ندارید. در صورت نیاز با پشتیبانی تماس بگیرید."
      icon={<Icon403 />}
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