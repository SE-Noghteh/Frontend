import {
  FileCheck2,
  Phone,
  UserRound,
  UsersRound,
  Video,
} from "lucide-react";

import type { ParentAccount } from "@/types/Auth/parentAuth";

const RELATION_LABEL: Record<string, string> = {
  father: "پدر",
  mother: "مادر",
  guardian: "سرپرست",
};

interface ParentCaseSummaryProps {
  parent: ParentAccount;
}

export function ParentCaseSummary({
  parent,
}: ParentCaseSummaryProps) {
  const rows = [
    {
      label: "نام و نام خانوادگی",
      value: `${parent.first_name} ${parent.last_name}`,
      icon: UserRound,
    },
    {
      label: "شماره موبایل",
      value: parent.phone,
      icon: Phone,
      ltr: true,
    },
    {
      label: "نسبت با کارجو",
      value:
        RELATION_LABEL[parent.relationship] ??
        parent.relationship,
      icon: UsersRound,
    },
  ];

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
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-caption text-text-secondary">
            <FileCheck2 size={15} aria-hidden="true" />
            تصویر شناسنامه
          </span>
          <span className="text-caption font-bold text-success">
            دریافت شده
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-caption text-text-secondary">
            <Video size={15} aria-hidden="true" />
            ویدیوی تأیید والد
          </span>
          <span className="text-caption font-bold text-success">
            دریافت شده
          </span>
        </div>
      </div>
    </div>
  );
}
