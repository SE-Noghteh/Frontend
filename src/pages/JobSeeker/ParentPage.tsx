
import { useState } from "react";

import { ParentRegistrationForm } from "@/components/features/SeekerParent/ParentRegistrationForm";
import { ParentInvitationCode } from "@/components/features/SeekerParent/ParentInvitationCode";

import { useSignupReview } from "@/hooks/JobSeeker/useRegistrationReview";
import { calculatePersianAge } from "@/utils/calculatePersianAge";

import type { ParentInviteResponse } from "@/types/Auth/jobSeekerRegister";

export default function ParentPage() {
  const {
    data: signupReview,
    isLoading,
    isError,
  } = useSignupReview();

  const [invitation, setInvitation] =
    useState<ParentInviteResponse | null>(null);

  if (isLoading) {
    return (
      <div className="rounded-xl border border-border-decorative bg-surface-card p-6 text-center">
        در حال دریافت اطلاعات کاربری...
      </div>
    );
  }

  if (isError || !signupReview?.data) {
    return (
      <div className="rounded-xl border border-border-decorative bg-surface-card p-6 text-center text-status-error">
        دریافت اطلاعات کاربری با خطا مواجه شد. لطفاً صفحه را دوباره بارگذاری کنید.
      </div>
    );
  }

  const age = calculatePersianAge(signupReview.data.birth_date);

  if (age === null) {
    return (
      <div className="rounded-xl border border-border-decorative bg-surface-card p-6">
        <h1 className="mb-3 text-lg font-bold text-text-primary">
          اطلاعات والد
        </h1>

        <p className="text-sm text-text-secondary">
          تاریخ تولد شما کامل یا معتبر نیست. لطفاً ابتدا اطلاعات تاریخ تولد
          خود را در پروفایل تکمیل کنید.
        </p>
      </div>
    );
  }

  if (age >= 18) {
    return (
      <div className="rounded-xl border border-border-decorative bg-surface-card p-6">
        <div className="mb-3 flex items-center gap-2">
          <span className="text-xl">✓</span>
          <h1 className="text-lg font-bold text-text-primary">
            ثبت اطلاعات والد
          </h1>
        </div>

        <p className="text-sm leading-7 text-text-secondary">
          شما ۱۸ سال یا بیشتر دارید و نیازی به ثبت اطلاعات والد ندارید.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border-decorative bg-surface-card p-5 md:p-8">
        <h1 className="mb-3 text-xl font-bold text-text-primary">
          ثبت اطلاعات والد
        </h1>

        <p className="mb-6 text-sm leading-7 text-text-secondary">
          با توجه به اینکه سن شما کمتر از ۱۸ سال است، لازم است اطلاعات یکی
          از والدین خود را ثبت کنید.
        </p>

        {invitation ? (
          <ParentInvitationCode response={invitation} />
        ) : (
          <ParentRegistrationForm
            userPhone={signupReview.data.phone}
            onSuccess={setInvitation}
          />
        )}
      </div>
    </div>
  );
}
