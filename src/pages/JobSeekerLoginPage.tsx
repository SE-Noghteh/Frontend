import { useSearchParams } from "react-router-dom";
import { SharedAuthLayout } from "@/components/features/Auth/Shared/SharedAuthLayout";
import { SignupFrame } from "@/components/features/Auth/Shared/SignupFrame";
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
    <SharedAuthLayout role="jobseeker" activeTab={activeTab} onTabChange={setActiveTab}>
      <div className="w-full ">
        {activeTab === "login" ? (
          <JobSeekerLoginForm />
        ) : (
          <SignupFrame><JobSeekerRegisterForm /></SignupFrame>
        )}
      </div>
    </SharedAuthLayout>
  );
}