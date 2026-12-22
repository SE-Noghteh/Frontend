
import { useState } from "react";

import { ParentRegistrationForm } from "./ParentRegistrationForm";
import { ParentInvitationCode } from "./ParentInvitationCode";

import { SectionCard } from "@/components/ui/SectionCard";
import { useSignupReview, useParentApprovalRequest } from "@/hooks/JobSeeker/useRegistrationReview";
import { calculatePersianAge } from "@/utils/calculatePersianAge";

import type { ParentInviteResponse } from "@/types/Auth/jobSeekerRegister";
import { ParentStepsCard } from "./ParentStepsCard";

export function ParentContent() {
  const { data: signupReview, isLoading, isError } = useSignupReview();

  const [invitation, setInvitation] =
    useState<ParentInviteResponse | null>(null);

  if (isLoading) {
    return (
      <SectionCard>
        <div className="py-8 text-center text-text-secondary">
          در حال دریافت اطلاعات کاربری...
        </div>
      </SectionCard>
    );
  }

  if (isError || !signupReview?.data) {
    return (
      <SectionCard>
        <div className="py-8 text-center text-status-error">
          دریافت اطلاعات کاربری با خطا مواجه شد. لطفاً صفحه را دوباره
          بارگذاری کنید.
        </div>
      </SectionCard>
    );
  }

  const age = calculatePersianAge(signupReview.data.birth_date);
  const {
    data: parentApprovalRequest,
  } = useParentApprovalRequest(age !== null && age < 18);

  if (age === null) {
    return (
      <SectionCard title="اطلاعات والد">
        <p className="text-sm leading-7 text-text-secondary">
          تاریخ تولد شما کامل یا معتبر نیست. لطفاً ابتدا اطلاعات تاریخ تولد
          خود را در پروفایل تکمیل کنید.
        </p>
      </SectionCard>
    );
  }

  if (age >= 18) {
    return (
      <SectionCard title="ثبت اطلاعات والد">
        <p className="text-sm leading-7 text-text-secondary">
          شما ۱۸ سال یا بیشتر دارید و نیازی به ثبت اطلاعات والد ندارید.
        </p>
      </SectionCard>
    );
  }

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">

      <div className="min-w-0 lg:col-span-8">
        <SectionCard title="اطلاعات والد">
          {invitation ? (
            <ParentInvitationCode response={invitation} />
          ) : (
            <ParentRegistrationForm
              userPhone={signupReview.data.phone}
              onSuccess={setInvitation}
            />
          )}
        </SectionCard>
      </div>

      <aside className="min-w-0 lg:col-span-4">
        <ParentStepsCard
        status={parentApprovalRequest ?? invitation}
        />
      </aside>
    </div>
  );
}
