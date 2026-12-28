import { useSearchParams } from "react-router-dom";
import { SharedAuthLayout } from "@/components/features/Auth/Shared/SharedAuthLayout";
import { SignupFrame } from "@/components/features/Auth/Shared/SignupFrame";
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
    <SharedAuthLayout role="employer" activeTab={activeTab} onTabChange={setActiveTab}>
      <div className="w-full">
        {activeTab === "login" ? (
          <EmployerLoginForm />
        ) : (
          <SignupFrame>
            <EmployerSignupProvider><EmployerSignupForm /></EmployerSignupProvider>
          </SignupFrame>
        )}
      </div>
    </SharedAuthLayout>
  );
}