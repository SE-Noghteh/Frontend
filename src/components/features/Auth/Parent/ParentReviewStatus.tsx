import {
  CheckCircle2,
  Clock3,
  XCircle,
} from "lucide-react";

import type { ParentAdminReviewStatus } from "@/types/Auth/parentAuth";
import { cn } from "@/utils/cn";

interface ParentReviewStatusProps {
  status?: ParentAdminReviewStatus;
}

const STATUS = {
  pending: {
    label: "در حال بررسی",
    icon: Clock3,
    className:
      "border-info/20 bg-info-soft text-info",
  },
  approved: {
    label: "تأیید شده",
    icon: CheckCircle2,
    className:
      "border-success/20 bg-success-soft text-success",
  },
  rejected: {
    label: "نیاز به اصلاح",
    icon: XCircle,
    className:
      "border-warning/25 bg-warning-soft text-warning",
  },
} as const;

export function ParentReviewStatus({
  status = "pending",
}: ParentReviewStatusProps) {
  const item = STATUS[status];
  const Icon = item.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-caption font-bold",
        item.className,
      )}
    >
      <Icon size={14} aria-hidden="true" />
      {item.label}
    </span>
  );
}
