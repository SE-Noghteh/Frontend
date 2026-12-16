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
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border-decorative pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="h-7 w-1 shrink-0 rounded-full bg-accent-default" />

          <div className="min-w-0">
            <h2 className="text-card-title font-bold leading-7 text-text-primary">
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