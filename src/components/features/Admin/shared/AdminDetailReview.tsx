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
      <div className="-mx-3 mb-3 flex items-center gap-2 rounded-t-xl border-b border-border-decorative bg-brand-peach-pale/70 px-3 pb-2.5 pt-1 md:-mx-4 md:px-4">
        <ClipboardCheck size={18} className="shrink-0 text-ocean-3" />
        <h2 className="text-card-title font-bold leading-6 text-ocean-3">
          سابقه بررسی
        </h2>
      </div>

      <div className="space-y-2.5">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="flex items-center gap-2.5 rounded-lg border border-ocean-7/60 bg-ocean-8/40 px-3 py-2">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-ocean-3 text-white">
              <ClipboardCheck size={16} />
            </div>

            <div>
              <p className="text-caption text-text-secondary">
                تعداد دفعات درخواست اصلاح
              </p>
              <p className="text-label font-bold text-ocean-3">
                {correctionAttempts}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-lg border border-peach-5/70 bg-brand-peach-pale px-3 py-2">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-peach text-peach-1">
              <CalendarDays size={16} />
            </div>

            <div className="min-w-0">
              <p className="text-caption text-text-secondary">
                آخرین زمان بررسی
              </p>
              <p className="break-words text-label font-bold text-charcoal">
                {reviewedAt || "هنوز بررسی نشده است"}
              </p>
            </div>
          </div>
        </div>

        {message && (
          <div className="rounded-lg border border-status-info/20 bg-surface-info p-2.5">
            <div className="mb-1 flex items-center gap-2">
              <MessageSquareText
                size={16}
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
          <div className="rounded-lg border border-status-warning/20 bg-surface-warning p-2.5">
            <div className="mb-1.5 flex items-center gap-2">
              <AlertCircle
                size={16}
                className="shrink-0 text-status-warning"
              />
              <h3 className="text-label font-bold text-status-warning">
                موارد نیازمند اصلاح
              </h3>
            </div>

            <ul className="space-y-1.5">
              {fieldIssues.map((issue, index) => (
                <li
                  key={`${issue.field}-${index}`}
                  className="rounded-md border border-status-warning/10 bg-surface-card/70 px-2.5 py-1.5"
                >
                  <p className="text-caption font-semibold text-text-primary">
                    {issue.field}
                  </p>
                  <p className="mt-0.5 whitespace-pre-wrap text-label leading-6 text-text-secondary">
                    {issue.message}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}

        {!message && fieldIssues.length === 0 && (
          <p className="rounded-lg bg-background-page px-3 py-2 text-caption leading-6 text-text-secondary">
            هنوز پیام یا مورد اصلاحی در سابقه بررسی ثبت نشده است.
          </p>
        )}
      </div>
    </SectionCard>
  );
}