
import type { ReactNode } from "react";

interface AdminDetailSectionProps {
  title: string;
  description?: string;
  children: ReactNode;
  action?: ReactNode;
}

export function AdminDetailSection({
  title,
  description,
  children,
  action,
}: AdminDetailSectionProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border-decorative bg-surface-card shadow-sm transition-shadow duration-200 hover:shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-decorative bg-brand-peach-pale/60 px-5 py-4 sm:px-6">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-1 h-8 w-1 shrink-0 rounded-full bg-accent-default" />

          <div className="min-w-0">
            <h2 className="text-card-title font-bold leading-7 text-text-primary">
              {title}
            </h2>

            {description && (
              <p className="mt-1 text-label leading-6 text-text-secondary">
                {description}
              </p>
            )}
          </div>
        </div>

        {action && <div className="shrink-0">{action}</div>}
      </div>

      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}
