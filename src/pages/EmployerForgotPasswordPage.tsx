import { SharedAuthLayout } from "@/components/features/Auth/Shared/SharedAuthLayout";
import { EmployerForgotPasswordForm } from "@/components/features/Auth/Employer/EmployerForgotPasswordForm";

export function EmployerForgotPasswordPage() {
  return (
    <SharedAuthLayout role="employer" activeTab="login">
      <div className="w-full">
        <EmployerForgotPasswordForm />
      </div>
    </SharedAuthLayout>
  );
}