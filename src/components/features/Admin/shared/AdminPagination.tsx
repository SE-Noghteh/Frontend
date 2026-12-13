
import { ChevronLeft, ChevronRight } from "lucide-react";

interface AdminPaginationProps {
  total: number;
  limit: number;
  offset: number;
  onPageChange: (offset: number) => void;
  onLimitChange: (limit: number) => void;
}

export default function AdminPagination({
  total,
  limit,
  offset,
  onPageChange,
  onLimitChange,
}: AdminPaginationProps) {
  const start = total === 0 ? 0 : offset + 1;
  const end = Math.min(offset + limit, total);

  const hasPrevious = offset > 0;
  const hasNext = offset + limit < total;

  return (
    <div className="flex flex-col gap-4 border-t border-border-decorative px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-text-secondary">
          تعداد در هر صفحه
        </span>

        <select
          value={limit}
          onChange={(event) =>
            onLimitChange(Number(event.target.value))
          }
          className="rounded-lg border border-border-decorative bg-surface-card px-3 py-2 text-sm text-text-primary outline-none focus:ring-2 focus:ring-focus-ring"
        >
          {[10, 20, 50, 100].map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>

        <span className="text-sm text-text-secondary">
          نمایش {start} تا {end} از {total} رکورد
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={!hasPrevious}
          onClick={() =>
            onPageChange(Math.max(0, offset - limit))
          }
          className="inline-flex items-center gap-1 rounded-lg border border-border-decorative px-3 py-2 text-sm text-text-primary transition-colors hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight size={16} />
          قبلی
        </button>

        <button
          type="button"
          disabled={!hasNext}
          onClick={() => onPageChange(offset + limit)}
          className="inline-flex items-center gap-1 rounded-lg border border-border-decorative px-3 py-2 text-sm text-text-primary transition-colors hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-40"
        >
          بعدی
          <ChevronLeft size={16} />
        </button>
      </div>
    </div>
  );
}
