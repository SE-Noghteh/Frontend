import { SharedAuthLayout } from "@/components/features/Auth/Shared/SharedAuthLayout";
import { SignupFrame } from "@/components/features/Auth/Shared/SignupFrame";
import { JobSeekerRegisterForm } from "@/components/features/Auth/JobSeeker/JobSeekerRegisterForm";

export function JobSeekerRegisterPage() {
  return (
    <SharedAuthLayout role="jobseeker" activeTab="signup">
      <SignupFrame><JobSeekerRegisterForm /></SignupFrame>
    </SharedAuthLayout>
  );
}