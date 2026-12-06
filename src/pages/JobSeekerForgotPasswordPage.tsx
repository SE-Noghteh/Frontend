
import { SharedAuthLayout } from "@/components/features/Auth/Shared/SharedAuthLayout";
import { JobSeekerForgotPassword } from "@/components/features/Auth/JobSeeker/JobSeekerForgotPassword";

export function JobSeekerForgotPasswordPage() {
  return (
    <SharedAuthLayout role="jobseeker" activeTab="login">
      <div className="w-full">
        <JobSeekerForgotPassword />
      </div>
    </SharedAuthLayout>
  );
}
