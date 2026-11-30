import {
  ExternalLink,
  FileCheck2,
  Phone,
  UserRound,
  UsersRound,
  Video,
} from "lucide-react";

import type {
  ParentAccount,
  ParentSignupForm,
} from "@/types/Auth/parentAuth";

const RELATION_LABEL: Record<string, string> = {
  father: "پدر",
  mother: "مادر",
  guardian: "سرپرست",
};

interface ParentCaseSummaryProps {
  parent: ParentAccount;
  signupForm?: ParentSignupForm;
}

export function ParentCaseSummary({
  parent,
  signupForm,
}: ParentCaseSummaryProps) {
  const formData = signupForm?.data;
  const firstName = formData?.first_name || parent.first_name;
  const lastName = formData?.last_name || parent.last_name;
  const phone = formData?.phone || parent.phone;
  const relationship =
    formData?.relationship || parent.relationship;

  const rows = [
    {
      label: "نام و نام خانوادگی",
      value: `${firstName} ${lastName}`.trim(),
      icon: UserRound,
    },
    {
      label: "شماره موبایل",
      value: phone,
      icon: Phone,
      ltr: true,
    },
    {
      label: "نسبت با کارجو",
      value: RELATION_LABEL[relationship] ?? relationship,
      icon: UsersRound,
    },
  ];

  const identityUrl = signupForm?.document_urls?.identity_document;
  const consentVideoUrl = signupForm?.document_urls?.consent_video;

  return (
    <div className="mt-5 border-t border-border-decorative pt-4">
      <dl className="space-y-3">
        {rows.map((row) => {
          const Icon = row.icon;

          return (
            <div
              key={row.label}
              className="flex items-center justify-between gap-4"
            >
              <dt className="flex items-center gap-2 text-caption text-text-secondary">
                <Icon size={15} aria-hidden="true" />
                {row.label}
              </dt>
              <dd
                dir={row.ltr ? "ltr" : undefined}
                className="text-label font-bold text-text-primary"
              >
                {row.value || "—"}
              </dd>
            </div>
          );
        })}
      </dl>

      <div className="mt-5 space-y-3 border-t border-border-decorative pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-caption text-text-secondary">
            <FileCheck2 size={15} aria-hidden="true" />
            تصویر مدرک هویتی
          </span>
          {identityUrl ? (
            <a
              href={identityUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-caption font-bold text-action-primary hover:underline"
            >
              مشاهده مدرک
              <ExternalLink size={13} aria-hidden="true" />
            </a>
          ) : (
            <span className="text-caption text-text-secondary">
              لینک موقت مدرک در دسترس نیست
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-caption text-text-secondary">
            <Video size={15} aria-hidden="true" />
            ویدئوی رضایت والد
          </span>
          {consentVideoUrl ? (
            <a
              href={consentVideoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-caption font-bold text-action-primary hover:underline"
            >
              مشاهده ویدئو
              <ExternalLink size={13} aria-hidden="true" />
            </a>
          ) : (
            <span className="text-caption text-text-secondary">
              لینک موقت ویدئو در دسترس نیست
            </span>
          )}
        </div>

        {signupForm?.document_urls ? (
          <p className="text-[11px] leading-5 text-text-secondary">
            لینک مشاهده مدارک موقت است و پس از پنج دقیقه منقضی می‌شود. برای دریافت لینک تازه، وضعیت پرونده را به‌روزرسانی کن.
          </p>
        ) : null}
      </div>
    </div>
  );
}
