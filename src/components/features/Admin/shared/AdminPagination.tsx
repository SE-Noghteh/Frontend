import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/Button";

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
    <div className="flex flex-col gap-3 border-t border-border-decorative px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="text-caption text-text-secondary">
          تعداد در هر صفحه
        </span>

        <select
          value={limit}
          onChange={(event) =>
            onLimitChange(Number(event.target.value))
          }
          className="rounded-lg border border-ocean-7/60 bg-surface-card px-2.5 py-1.5 text-caption text-text-primary outline-none focus:ring-2 focus:ring-ocean-4"
        >
          {[10, 20, 50, 100].map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>

        <span className="text-caption text-text-secondary">
          نمایش {start} تا {end} از {total} رکورد
        </span>
      </div>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          color="blue"
          size="sm"
          disabled={!hasPrevious}
          startIcon={<ChevronRight size={15} />}
          onClick={() =>
            onPageChange(Math.max(0, offset - limit))
          }
        >
          قبلی
        </Button>

        <Button
          type="button"
          variant="secondary"
          color="blue"
          size="sm"
          disabled={!hasNext}
          endIcon={<ChevronLeft size={15} />}
          onClick={() => onPageChange(offset + limit)}
        >
          بعدی
        </Button>
      </div>
    </div>
  );
}