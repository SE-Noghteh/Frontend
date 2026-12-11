import type { ReactNode } from "react";

interface AdminPageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export function AdminPageHeader({
  title,
  description,
  action,
}: AdminPageHeaderProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border-decorative bg-surface-card px-6 py-7 shadow-sm sm:px-8">
      <div className="absolute inset-y-0 right-0 w-1.5 bg-brand-peach" />

      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <span className="w-fit rounded-full bg-brand-peach-pale px-3 py-1 text-caption font-medium text-ocean-3">
            پنل مدیریت
          </span>

          <h1 className="text-page-title font-bold leading-relaxed text-text-primary">
            {title}
          </h1>

          {description && (
            <p className="max-w-2xl text-body leading-7 text-text-secondary">
              {description}
            </p>
          )}
        </div>

        {action && <div className="shrink-0">{action}</div>}
      </div>
    </div>
  );
}