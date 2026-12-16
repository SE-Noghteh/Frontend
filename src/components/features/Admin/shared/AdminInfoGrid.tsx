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
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((item, index) => (
        <div
          key={`${item.label}-${index}`}
          className="group min-w-0 rounded-lg border border-border-decorative bg-ocean-8/35 px-3 py-2.5 transition-colors duration-200 hover:border-ocean-6 hover:bg-brand-peach-pale"
        >
          <p className="mb-1 text-caption font-medium leading-5 text-ocean-3">
            {item.label}
          </p>

          <div className="break-words text-label font-bold leading-6 text-text-primary">
            {item.value ?? "—"}
          </div>
        </div>
      ))}
    </div>
  );
}