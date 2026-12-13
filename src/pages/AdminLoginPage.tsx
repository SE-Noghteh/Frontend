import { SharedAuthLayout } from "@/components/features/Auth/Shared/SharedAuthLayout";
import { AdminLoginForm } from "@/components/features/Auth/Admin/AdminLoginForm";

export function AdminLoginPage() {
  return (
    <SharedAuthLayout
      role="admin"
      hideTabs
    >
      <div className="w-full">
        <AdminLoginForm />
      </div>
    </SharedAuthLayout>
  );
}