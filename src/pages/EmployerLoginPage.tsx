import { useSearchParams } from "react-router-dom";
import { AuthLayout } from "@/components/features/Auth/EmployerAuthLayout";
import { EmployerLoginForm } from "@/components/features/Auth/Employer/EmployerLoginForm";
import { EmployerSignupForm } from "@/components/features/Auth/Employer/EmployerSignupForm";
import { EmployerSignupProvider } from "@/providers/EmployerSignupProvider";

export function EmployerLoginPage() {
  const [params, setParams] = useSearchParams();

  const activeTab =
    params.get("mode") === "signup"
      ? "signup"
      : "login";

  function setActiveTab(tab: "login" | "signup") {
    const next = new URLSearchParams(params);
    next.set("mode", tab);
    setParams(next, { replace: true });
  }

  return (
    <AuthLayout activeTab={activeTab} onTabChange={setActiveTab} userType="employer">
      <div className="w-full">
        {activeTab === "login" ? (
          <EmployerLoginForm />
        ) : (
          <EmployerSignupProvider>
            <EmployerSignupForm />
          </EmployerSignupProvider>
        )}
      </div>
    </AuthLayout>
  );
}