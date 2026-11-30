import { useSearchParams } from "react-router-dom";
import { AuthLayout } from "@/components/features/Auth/AuthLayout";
import { JobSeekerLoginForm } from "@/components/features/Auth/JobSeeker/JobSeekerLoginForm";
import { JobSeekerRegisterForm } from "@/components/features/Auth/JobSeeker/JobSeekerRegisterForm";

export function JobSeekerLoginPage() {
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
    <AuthLayout activeTab={activeTab} onTabChange={setActiveTab}>
      <div className="w-full ">
        {activeTab === "login" ? (
          <JobSeekerLoginForm />
        ) : (
          <JobSeekerRegisterForm />
        )}
      </div>
    </AuthLayout>
  );
}