
import type { ReactNode } from "react";

interface AdminInfoItem {
  label: string;
  value: ReactNode;
}

interface AdminInfoGridProps {
  items: AdminInfoItem[];
}

export function AdminInfoGrid({ items }: AdminInfoGridProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item, index) => (
        <div
          key={`${item.label}-${index}`}
          className="group min-w-0 rounded-xl border border-border-decorative bg-background-page p-4 transition-all duration-200 hover:border-ocean-6 hover:bg-surface-hover"
        >
          <p className="mb-2 text-caption font-medium leading-5 text-text-secondary">
            {item.label}
          </p>

          <div className="break-words text-body font-semibold leading-7 text-text-primary">
            {item.value ?? "—"}
          </div>
        </div>
      ))}
    </div>
  );
}
