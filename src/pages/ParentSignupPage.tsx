import { SignupFrame } from "@/components/features/Auth/Shared/SignupFrame";
import { ParentAuthLayout } from "@/components/features/Auth/Parent/ParentAuthLayout";
import { ParentSignupFlow } from "@/components/features/Auth/Parent/ParentSignupFlow";

export default function ParentSignupPage() {
  return (
    <ParentAuthLayout activeTab="signup">
      <SignupFrame><ParentSignupFlow /></SignupFrame>
    </ParentAuthLayout>
  );
}
