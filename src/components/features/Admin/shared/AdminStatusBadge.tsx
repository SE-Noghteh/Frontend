type AdminStatus =
  | "pending"
  | "pending_review"
  | "approved"
  | "rejected"
  | "all";

interface AdminStatusBadgeProps {
  status: AdminStatus;
  label?: string;
}

const statusConfig: Record<
  AdminStatus,
  {
    label: string;
    className: string;
    dotClassName: string;
  }
> = {
  pending: {
    label: "در انتظار بررسی",
    className: "bg-warning-soft text-status-warning",
    dotClassName: "bg-status-warning",
  },
  pending_review: {
    label: "در انتظار بررسی",
    className: "bg-warning-soft text-status-warning",
    dotClassName: "bg-status-warning",
  },
  approved: {
    label: "تأیید شده",
    className: "bg-success-soft text-status-success",
    dotClassName: "bg-status-success",
  },
  rejected: {
    label: "رد شده",
    className: "bg-error-soft text-status-error",
    dotClassName: "bg-status-error",
  },
  all: {
    label: "همه",
    className: "bg-ocean-8 text-ocean-3",
    dotClassName: "bg-ocean-4",
  },
};

export function AdminStatusBadge({
  status,
  label,
}: AdminStatusBadgeProps) {
  const config = statusConfig[status] ?? statusConfig.all;

  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-caption font-semibold ${config.className}`}
    >
      <span className={`size-2 rounded-full ${config.dotClassName}`} />
      {label ?? config.label}
    </span>
  );
}