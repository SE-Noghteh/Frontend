import {
  AlertCircle,
  CalendarDays,
  ClipboardCheck,
  MessageSquareText,
} from "lucide-react";

import { SectionCard } from "@/components/ui/SectionCard";
import type { AdminFieldIssue } from "@/types/Admin/adminJobSeeker";

interface AdminDetailReviewProps {
  message?: string | null;
  reviewedAt?: string | null;
  correctionAttempts?: number;
  fieldIssues?: AdminFieldIssue[];
}

export function AdminDetailReview({
  message,
  reviewedAt,
  correctionAttempts = 0,
  fieldIssues = [],
}: AdminDetailReviewProps) {
  return (
    <SectionCard>
      <div className="mb-4 flex items-center gap-2.5 border-b border-border-decorative pb-3">
        <ClipboardCheck size={19} className="shrink-0 text-ocean-3" />
        <h2 className="text-card-title font-bold leading-7 text-text-primary">
          سابقه بررسی
        </h2>
      </div>

      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-lg border border-border-decorative bg-background-page px-3 py-2.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-ocean-8 text-ocean-3">
              <ClipboardCheck size={18} />
            </div>

            <div>
              <p className="text-caption text-text-secondary">
                تعداد دفعات درخواست اصلاح
              </p>
              <p className="text-label font-bold text-text-primary">
                {correctionAttempts}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-lg border border-border-decorative bg-background-page px-3 py-2.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-peach-pale text-peach-3">
              <CalendarDays size={18} />
            </div>

            <div className="min-w-0">
              <p className="text-caption text-text-secondary">
                آخرین زمان بررسی
              </p>
              <p className="break-words text-label font-bold text-text-primary">
                {reviewedAt || "هنوز بررسی نشده است"}
              </p>
            </div>
          </div>
        </div>

        {message && (
          <div className="rounded-lg border border-status-info/20 bg-surface-info p-3">
            <div className="mb-1.5 flex items-center gap-2">
              <MessageSquareText
                size={17}
                className="shrink-0 text-status-info"
              />
              <h3 className="text-label font-bold text-status-info">
                پیام مدیر
              </h3>
            </div>

            <p className="whitespace-pre-wrap text-label leading-6 text-text-primary">
              {message}
            </p>
          </div>
        )}

        {fieldIssues.length > 0 && (
          <div className="rounded-lg border border-status-warning/20 bg-surface-warning p-3">
            <div className="mb-2 flex items-center gap-2">
              <AlertCircle
                size={17}
                className="shrink-0 text-status-warning"
              />
              <h3 className="text-label font-bold text-status-warning">
                موارد نیازمند اصلاح
              </h3>
            </div>

            <ul className="space-y-2">
              {fieldIssues.map((issue, index) => (
                <li
                  key={`${issue.field}-${index}`}
                  className="rounded-md border border-status-warning/10 bg-surface-card/70 px-3 py-2"
                >
                  <p className="text-caption font-semibold text-text-primary">
                    {issue.field}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-label leading-6 text-text-secondary">
                    {issue.message}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}

        {!message && fieldIssues.length === 0 && (
          <p className="rounded-lg bg-background-page px-3 py-3 text-caption leading-6 text-text-secondary">
            هنوز پیام یا مورد اصلاحی در سابقه بررسی ثبت نشده است.
          </p>
        )}
      </div>
    </SectionCard>
  );
}