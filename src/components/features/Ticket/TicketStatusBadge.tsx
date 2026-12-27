import type { TicketStatus } from "@/types/Ticket/ticket";

interface TicketStatusBadgeProps {
  status: TicketStatus;
}

const STATUS_CONFIG: Record<
  TicketStatus,
  {
    label: string;
    className: string;
    dotClassName: string;
  }
> = {
  open: {
    label: "باز",
    className: "bg-warning-soft text-status-warning",
    dotClassName: "bg-status-warning",
  },

  answered: {
    label: "پاسخ داده شده",
    className: "bg-info-soft text-status-info",
    dotClassName: "bg-status-info",
  },

  closed: {
    label: "بسته شده",
    className: "bg-success-soft text-status-success",
    dotClassName: "bg-status-success",
  },
};

export function TicketStatusBadge({
  status,
}: TicketStatusBadgeProps) {
  const config = STATUS_CONFIG[status];

  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-caption font-semibold ${config.className}`}
    >
      <span
        className={`size-2 rounded-full ${config.dotClassName}`}
      />

      {config.label}
    </span>
  );
}