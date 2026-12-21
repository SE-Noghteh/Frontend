
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";

import type { ParentInviteResponse } from "@/types/Auth/jobSeekerRegister";

interface ParentInvitationCodeProps {
  response: ParentInviteResponse;
}

export function ParentInvitationCode({
  response,
}: ParentInvitationCodeProps) {
  const [toast, setToast] = useState("");

  const invitationCode = response.invitation_code;

  const handleCopyCode = async () => {
    if (!invitationCode) return;

    try {
      await navigator.clipboard.writeText(invitationCode);
      setToast("کد دعوت با موفقیت کپی شد.");
    } catch {
      setToast("کپی کد انجام نشد. لطفاً کد را دستی کپی کنید.");
    }
  };

  return (
    <>
      <div
        className="flex flex-col gap-5 text-center"
        dir="rtl"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-surface-info">
          <span className="text-2xl text-action-primary">✓</span>
        </div>

        <div>
          <h2 className="text-section font-bold text-text-primary">
            اطلاعات والد ثبت شد
          </h2>

          <p className="mt-2 text-body leading-7 text-text-secondary">
            کد زیر را در اختیار والد خود قرار دهید. والد شما باید هنگام
            ثبت‌نام در سامانه این کد را وارد کند.
          </p>
        </div>

        {invitationCode ? (
          <div className="rounded-lg border border-border-decorative bg-surface-card p-5">
            <p className="mb-3 text-caption text-text-secondary">
              کد دعوت والد
            </p>

            <p
              dir="ltr"
              className="text-2xl font-bold tracking-[0.3em] text-text-primary"
            >
              {invitationCode}
            </p>

            <Button
              type="button"
              variant="secondary"
              fullWidth
              className="mt-4"
              onClick={handleCopyCode}
            >
              کپی کد دعوت
            </Button>
          </div>
        ) : (
          <p className="text-caption text-status-error">
            کد دعوت در پاسخ سرور دریافت نشد. لطفاً با پشتیبانی تماس بگیرید.
          </p>
        )}

        <p className="text-caption leading-6 text-text-secondary">
          توجه داشته باشید که والد برای ثبت‌نام باید ابتدا این کد را وارد کند.
        </p>
      </div>

      <Toast
        message={toast}
        onClose={() => setToast("")}
      />
    </>
  );
}
