
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";

import type { ParentInviteResponse } from "@/types/Auth/jobSeekerRegister";

interface ParentInvitationCodeProps {
  response: ParentInviteResponse;
  firstName?: string;
  lastName?: string;
  phone?: string;
  onResend?: () => void;
  isResending?: boolean;
}

export function ParentInvitationCode({
  response,
  firstName,
  lastName,
  phone,
  onResend,
  isResending = false,
}: ParentInvitationCodeProps) {
  const [toast, setToast] = useState("");

  const invitationCode = response.invitation_code;
  const expiresAt = response.expires_at;

  const expirationDate = expiresAt ? new Date(expiresAt) : null;

  const isValidExpirationDate =
    expirationDate !== null &&
    !Number.isNaN(expirationDate.getTime());

  const isExpired =
    !isValidExpirationDate ||
    expirationDate.getTime() <= Date.now();

  const formattedExpirationDate = isValidExpirationDate
    ? expirationDate.toLocaleString("fa-IR", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  const parentFullName = [firstName, lastName]
    .filter(Boolean)
    .join(" ");

  const handleCopyCode = async () => {
    if (!invitationCode || isExpired) return;

    try {
      await navigator.clipboard.writeText(invitationCode);
      setToast("کد دعوت با موفقیت کپی شد.");
    } catch {
      setToast("کپی کد انجام نشد. لطفاً کد را دستی کپی کنید.");
    }
  };

  return (
    <>
      <div className="flex flex-col gap-5" dir="rtl">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface-info">
            <span className="text-xl text-action-primary">✓</span>
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-section font-bold text-text-primary">
              {isExpired ? "دعوت‌نامه منقضی شده است" : "دعوت والد ارسال شد"}
            </h2>

            <p className="mt-1 text-sm leading-7 text-text-secondary">
              {isExpired
                ? "مهلت اعتبار دعوت‌نامه به پایان رسیده است. برای ادامه، دعوت جدیدی برای والد ارسال کنید."
                : "دعوت‌نامه برای والد شما ثبت شده است و پذیرش دعوت در انتظار انجام است."}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-border-decorative bg-surface-card p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-text-secondary">
              وضعیت دعوت
            </span>

            <span
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                isExpired
                  ? "bg-surface-card text-status-error"
                  : "bg-surface-info text-action-primary"
              }`}
            >
              {isExpired ? "منقضی شده" : "پذیرش دعوت در انتظار"}
            </span>
          </div>

          <div className="my-4 h-px bg-border-decorative" />

          <div className="flex flex-col gap-3">
            {parentFullName && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-text-secondary">
                  نام والد
                </span>

                <span className="text-sm font-semibold text-text-primary">
                  {parentFullName}
                </span>
              </div>
            )}

            {phone && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-text-secondary">
                  شماره موبایل
                </span>

                <span
                  dir="ltr"
                  className="text-sm font-semibold text-text-primary"
                >
                  {phone}
                </span>
              </div>
            )}
          </div>
        </div>

        {!isExpired && invitationCode && (
          <div className="rounded-xl border border-border-decorative bg-surface-card p-4">
            <p className="text-sm font-semibold text-text-primary">
              کد دعوت والد
            </p>

            <p className="mt-3 text-caption leading-6 text-text-secondary">
              در صورت نیاز می‌توانید کد دعوت را به‌صورت دستی در اختیار والد قرار دهید.
            </p>

            <div className="mt-4 flex flex-col items-center gap-3 rounded-lg bg-surface-info p-4">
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
                onClick={handleCopyCode}
              >
                کپی کد دعوت
              </Button>
            </div>
          </div>
        )}

        {typeof response.invitation_sms_sent === "boolean" && (
          <div
            className={`rounded-xl border p-4 ${
              response.invitation_sms_sent
                ? "border-border-decorative bg-surface-info"
                : "border-border-decorative bg-surface-card"
            }`}
          >
            <div className="flex items-start gap-3">
              <span
                className={
                  response.invitation_sms_sent
                    ? "text-action-primary"
                    : "text-status-error"
                }
              >
                {response.invitation_sms_sent ? "✓" : "!"}
              </span>

              <div>
                <p className="text-sm font-semibold text-text-primary">
                  وضعیت ارسال پیامک
                </p>

                <p
                  className={`mt-1 text-caption leading-6 ${
                    response.invitation_sms_sent
                      ? "text-text-secondary"
                      : "text-status-error"
                  }`}
                >
                  {response.invitation_sms_sent
                    ? "پیامک دعوت برای والد ارسال شده است."
                    : "ارسال پیامک دعوت ناموفق بود. می‌توانید کد دعوت را به‌صورت دستی در اختیار والد قرار دهید."}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="rounded-xl border border-border-decorative p-4">
          <p className="text-sm font-semibold text-text-primary">
            مراحل بعدی
          </p>

          <div className="mt-4 flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-info text-xs font-semibold text-action-primary">
                ۱
              </span>

              <p className="pt-1 text-caption leading-6 text-text-secondary">
                پیامک دعوت برای والد ارسال می‌شود.
              </p>
            </div>

            <div className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border-decorative text-xs font-semibold text-text-secondary">
                ۲
              </span>

              <p className="pt-1 text-caption leading-6 text-text-secondary">
                والد با استفاده از کد دعوت، حساب کاربری خود را ایجاد می‌کند.
              </p>
            </div>

            <div className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border-decorative text-xs font-semibold text-text-secondary">
                ۳
              </span>

              <p className="pt-1 text-caption leading-6 text-text-secondary">
                والد وارد پنل خود می‌شود و درخواست‌های تأیید را بررسی می‌کند.
              </p>
            </div>
          </div>
        </div>

        {isValidExpirationDate && (
          <div className="flex flex-col gap-1">
            <p className="text-caption text-text-secondary">
              {isExpired ? "تاریخ انقضای دعوت‌نامه" : "اعتبار دعوت‌نامه تا"}
            </p>

            <p className="text-sm font-semibold text-text-primary">
              {formattedExpirationDate}
            </p>
          </div>
        )}

        {onResend && (
          <Button
            type="button"
            fullWidth
            loading={isResending}
            disabled={isResending}
            onClick={onResend}
          >
            {isExpired ? "ارسال دعوت‌نامه جدید" : "ارسال مجدد دعوت‌نامه"}
          </Button>
        )}
      </div>

      <Toast
        message={toast}
        onClose={() => setToast("")}
      />
    </>
  );
}
