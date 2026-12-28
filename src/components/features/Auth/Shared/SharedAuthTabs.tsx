import { Link } from "react-router-dom";
import { cn } from "@/utils/cn";

export type AuthTab = "login" | "signup";
export type AuthRole = "parent" | "jobseeker" | "employer";

const ROUTES: Record<AuthRole, Record<AuthTab, string>> = {
  parent: { login: "/parent/login", signup: "/parent/signup" },
  jobseeker: { login: "/jobseekerlogin?mode=login", signup: "/jobseekerlogin?mode=signup" },
  employer: { login: "/employerlogin?mode=login", signup: "/employerlogin?mode=signup" },
};

export function SharedAuthTabs({ active, role, onTabChange }: {
  active: AuthTab;
  role: AuthRole;
  onTabChange?: (tab: AuthTab) => void;
}) {
  return (
    <nav aria-label="ورود و ثبت‌نام" className="grid grid-cols-2 border-b border-border-decorative">
      {(["login", "signup"] as const).map((tab) => (
        <Link key={tab} to={ROUTES[role][tab]} aria-current={active === tab ? "page" : undefined}
          onClick={onTabChange ? (event) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            onTabChange(tab);
          } : undefined}
          className={cn("border-b-2 px-4 py-3 text-center text-label font-medium transition",
            active === tab ? "border-action-primary text-action-primary" : "border-transparent text-text-secondary hover:text-text-primary")}>
          {tab === "login" ? "ورود" : "ساخت حساب"}
        </Link>
      ))}
    </nav>
  );
}
