import {
  Link,
  Navigate,
} from "react-router-dom";

import { AuthNotice } from "@/components/features/Auth/Parent/AuthNotice";
import { ParentAuthLayout } from "@/components/features/Auth/Parent/ParentAuthLayout";
import { ParentCaseCorrectionForm } from "@/components/features/Auth/Parent/ParentCaseCorrectionForm";
import { SectionCard } from "@/components/ui/SectionCard";
import {
  useParentProfile,
  useParentSignupForm,
} from "@/hooks/useParentProfile";
import { getRoleToken, loginDestination } from "@/services/api/session";

export default function ParentCaseEditPage() {
  const parentQuery = useParentProfile();
  const signupQuery = useParentSignupForm();
  const parent = parentQuery.data;
  const signupForm = signupQuery.data;

  if (!getRoleToken("parent")) return <Navigate to={loginDestination("parent")} replace />;

  const isPending = parentQuery.isPending || signupQuery.isPending;
  const isError = parentQuery.isError || signupQuery.isError;

  if (isPending) {
    return (
      <ParentAuthLayout activeTab="login" hideTabs>
        <div className="mx-auto w-full max-w-[680px]">
          <SectionCard>
            <p className="text-label text-text-secondary">
              در حال دریافت پرونده و وضعیت فرصت‌های اصلاح...
            </p>
          </SectionCard>
        </div>
      </ParentAuthLayout>
    );
  }

  if (isError || !parent || !signupForm) {
    return (
      <ParentAuthLayout activeTab="login" hideTabs>
        <div className="mx-auto w-full max-w-[680px] space-y-4">
          <AuthNotice tone="warning">
            دریافت پرونده یا وضعیت اصلاحات انجام نشد. تا زمانی که وضعیت معتبر از سرور دریافت نشود، امکان ارسال اصلاحات وجود ندارد.
          </AuthNotice>
          <Link
            to="/parent/case"
            className="btn w-full"
            data-variant="secondary"
            data-size="md"
            data-color="blue"
          >
            بازگشت به پیگیری پرونده
          </Link>
        </div>
      </ParentAuthLayout>
    );
  }

  if (
    signupForm.status !== "needs_correction" ||
    (signupForm.corrections_remaining ?? 0) <= 0
  ) {
    return <Navigate to="/parent/case" replace />;
  }

  return (
    <ParentAuthLayout activeTab="login" hideTabs>
      <div className="mx-auto w-full max-w-[680px]">
        <ParentCaseCorrectionForm
          parent={parent}
          signupForm={signupForm}
        />
      </div>
    </ParentAuthLayout>
  );
}
