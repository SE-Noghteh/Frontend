import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  XCircle,
} from "lucide-react";

import type { ParentSignupReviewStatus } from "@/types/Auth/parentAuth";
import { cn } from "@/utils/cn";

interface ParentReviewStatusProps {
  status?: ParentSignupReviewStatus;
  compact?: boolean;
}

const STATUS = {
  pending: {
    label: "در حال بررسی",
    icon: Clock3,
    className: "border-info/20 bg-info-soft text-info",
  },
  needs_correction: {
    label: "نیاز به اصلاح",
    icon: AlertCircle,
    className: "border-warning/25 bg-warning-soft text-warning",
  },
  approved: {
    label: "تأیید شده",
    icon: CheckCircle2,
    className: "border-success/20 bg-success-soft text-success",
  },
  rejected: {
    label: "رد نهایی",
    icon: XCircle,
    className: "border-error/20 bg-error-soft text-error",
  },
} as const;

export function ParentReviewStatus({
  status = "pending",
  compact = false,
}: ParentReviewStatusProps) {
  const item = STATUS[status];
  const Icon = item.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border font-bold",
        compact ? "px-2 py-1 text-[11px]" : "px-2.5 py-1.5 text-caption",
        item.className,
      )}
    >
      <Icon size={compact ? 12 : 14} aria-hidden="true" />
      {item.label}
    </span>
  );
}
