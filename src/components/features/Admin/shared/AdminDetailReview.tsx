
import {
    AlertCircle,
    CalendarDays,
    ClipboardCheck,
    MessageSquareText,
    RefreshCw,
  } from "lucide-react";
  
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
      <section className="overflow-hidden rounded-2xl border border-border-decorative bg-surface-card shadow-sm">
        <div className="flex items-center gap-3 border-b border-border-decorative bg-brand-peach-pale/60 px-5 py-4 sm:px-6">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-peach-soft text-charcoal">
            <ClipboardCheck size={21} />
          </div>
  
          <div>
            <h3 className="text-card-title font-bold text-text-primary">
              جزئیات بررسی مدیر
            </h3>
            <p className="mt-1 text-caption text-text-secondary">
              اطلاعات مربوط به آخرین بررسی و اصلاحات پروفایل
            </p>
          </div>
        </div>
  
        <div className="space-y-5 p-5 sm:p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-xl border border-border-decorative bg-background-page p-4">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-warning text-status-warning">
                <RefreshCw size={19} />
              </div>
  
              <div className="min-w-0">
                <p className="text-caption text-text-secondary">
                  تعداد دفعات اصلاح
                </p>
                <p className="mt-1 text-body font-bold tabular-nums text-text-primary">
                  {correctionAttempts}
                </p>
              </div>
            </div>
  
            <div className="flex items-center gap-3 rounded-xl border border-border-decorative bg-background-page p-4">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-info text-status-info">
                <CalendarDays size={19} />
              </div>
  
              <div className="min-w-0">
                <p className="text-caption text-text-secondary">
                  تاریخ آخرین بررسی
                </p>
                <p className="mt-1 break-words text-label font-semibold leading-6 text-text-primary">
                  {reviewedAt || "—"}
                </p>
              </div>
            </div>
          </div>
  
          <div className="rounded-xl border border-border-decorative bg-background-page p-4">
            <div className="mb-3 flex items-center gap-2">
              <MessageSquareText
                size={18}
                className="text-interface-secondary"
              />
              <h4 className="text-label font-bold text-text-primary">
                پیام مدیر
              </h4>
            </div>
  
            <p className="whitespace-pre-wrap break-words text-label leading-7 text-text-secondary">
              {message || "پیامی از طرف مدیر ثبت نشده است."}
            </p>
          </div>
  
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle
                  size={18}
                  className="text-status-warning"
                />
                <h4 className="text-label font-bold text-text-primary">
                  موارد نیازمند اصلاح
                </h4>
              </div>
  
              <span className="rounded-full bg-surface-warning px-3 py-1 text-caption font-semibold text-status-warning">
                {fieldIssues.length} مورد
              </span>
            </div>
  
            {fieldIssues.length === 0 ? (
              <div className="flex items-center gap-2 rounded-xl border border-border-subtle bg-surface-success p-4">
                <ClipboardCheck
                  size={18}
                  className="shrink-0 text-status-success"
                />
                <p className="text-label font-medium text-status-success">
                  موردی برای اصلاح ثبت نشده است.
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {fieldIssues.map((issue, index) => (
                  <li
                    key={`${issue.field}-${index}`}
                    className="rounded-xl border border-border-decorative bg-surface-warning p-4"
                  >
                    <p className="text-label font-bold text-text-primary">
                      {issue.field}
                    </p>
  
                    <p className="mt-2 break-words text-label leading-7 text-text-secondary">
                      {issue.message}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    );
  }
  