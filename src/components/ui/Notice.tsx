import { AlertCircle, AlertTriangle, CheckCircle, Info, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

type NoticeTone = "info" | "success" | "warning" | "error";
const styles = {
  info: { icon: Info, color: "border-info/20 bg-info-soft text-info" },
  success: { icon: CheckCircle, color: "border-success/20 bg-success-soft text-success" },
  warning: { icon: AlertTriangle, color: "border-warning/20 bg-warning-soft text-warning" },
  error: { icon: AlertCircle, color: "border-error/20 bg-error-soft text-error" },
};

/** Persistent messages that need to remain visible while the user works. */
export function Notice({ children, tone = "info", className, icon }: {
  children: ReactNode;
  tone?: NoticeTone;
  className?: string;
  icon?: LucideIcon;
}) {
  const { icon: defaultIcon, color } = styles[tone];
  const Icon = icon ?? defaultIcon;
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn(
      "ui-notice flex w-full min-w-0 items-start gap-3 rounded-lg border px-4 py-3.5 text-label leading-7",
      color, className,
    )}>
      <span className="ui-notice-icon contents" aria-hidden="true">
        <Icon size={19} className="mt-1 shrink-0" />
      </span>
      <div className="min-w-0 flex-1 break-words">{children}</div>
    </div>
  );
}
