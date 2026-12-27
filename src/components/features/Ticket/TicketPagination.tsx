import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/Button";

interface TicketPaginationProps {
  offset: number;
  limit: number;
  currentCount: number;
  nextOffset: number | null;
  onPageChange: (offset: number) => void;
  onLimitChange: (limit: number) => void;
}

export function TicketPagination({
  offset,
  limit,
  currentCount,
  nextOffset,
  onPageChange,
  onLimitChange,
}: TicketPaginationProps) {
  const hasPrevious = offset > 0;

  const hasNext =
    nextOffset !== null && nextOffset > offset;

  const start = currentCount > 0 ? offset + 1 : 0;
  const end = offset + currentCount;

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
          className="rounded-lg border border-border-decorative bg-surface-card px-3 py-2 text-caption text-text-primary outline-none focus:ring-2 focus:ring-focus-ring"
        >
          {[10, 20, 50, 100].map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>

        <span className="text-caption text-text-secondary">
          نمایش {start} تا {end} رکورد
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
          onClick={() => {
            if (nextOffset !== null) {
              onPageChange(nextOffset);
            }
          }}
        >
          بعدی
        </Button>
      </div>
    </div>
  );
}