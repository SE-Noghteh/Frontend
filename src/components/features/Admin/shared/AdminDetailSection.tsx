import type { ReactNode } from "react";
import { SectionCard } from "@/components/ui/SectionCard";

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
    <SectionCard>
      <div className="-mx-3 mb-3 flex flex-wrap items-center justify-between gap-2 rounded-t-xl border-b border-border-decorative bg-brand-peach-pale/70 px-3 pb-2.5 pt-1 md:-mx-4 md:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <span className="h-6 w-1 shrink-0 rounded-full bg-brand-peach" />

          <div className="min-w-0">
            <h2 className="text-card-title font-bold leading-6 text-ocean-3">
              {title}
            </h2>

            {description && (
              <p className="mt-0.5 text-caption leading-5 text-text-secondary">
                {description}
              </p>
            )}
          </div>
        </div>

        {action && <div className="shrink-0">{action}</div>}
      </div>

      {children}
    </SectionCard>
  );
}