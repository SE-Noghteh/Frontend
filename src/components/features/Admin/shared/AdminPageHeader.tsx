import type { ReactNode } from "react";
import { SectionCard } from "@/components/ui/SectionCard";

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
    <div className="relative">
      <div className="absolute inset-y-3 right-0 w-1 rounded-full bg-brand-peach" />

      <SectionCard className="pr-5 sm:pr-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="w-fit rounded-full bg-brand-peach-pale px-2.5 py-1 text-caption font-medium text-ocean-3">
              پنل مدیریت
            </span>

            <h1 className="text-page-title font-bold leading-tight text-text-primary">
              {title}
            </h1>

            {description && (
              <p className="text-label leading-6 text-text-secondary">
                {description}
              </p>
            )}
          </div>

          {action && <div className="shrink-0">{action}</div>}
        </div>
      </SectionCard>
    </div>
  );
}