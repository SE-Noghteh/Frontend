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
          className="group min-w-0 rounded-lg border border-ocean-7/60 border-r-[3px] border-r-brand-peach bg-ocean-8/50 px-3 py-2 transition-colors duration-200 hover:border-ocean-5 hover:bg-brand-peach-soft"
        >
          <p className="mb-1 text-caption font-medium leading-5 text-ocean-2">
            {item.label}
          </p>

          <div className="break-words text-label font-bold leading-6 text-charcoal">
            {item.value ?? "—"}
          </div>
        </div>
      ))}
    </div>
  );
}