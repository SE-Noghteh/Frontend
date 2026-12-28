
import { SharedAuthLayout } from "@/components/features/Auth/Shared/SharedAuthLayout";
import { JobSeekerResetPassword } from "@/components/features/Auth/JobSeeker/JobSeekerResetPassword";

export function JobSeekerResetPasswordPage() {
  return (
    <SharedAuthLayout role="jobseeker" activeTab="login">
      <div className="w-full">
        <JobSeekerResetPassword />
      </div>
    </SharedAuthLayout>
  );
}
