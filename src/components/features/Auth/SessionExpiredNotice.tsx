import { Clock } from "lucide-react";
import { useSearchParams } from "react-router-dom";

export function SessionExpiredNotice() {
  const [params] = useSearchParams();
  if (params.get("session") !== "expired") return null;

  return (
    <div
      role="status"
      dir="rtl"
      className="flex w-full min-w-0 items-start gap-3 rounded-xl border border-status-warning/20 bg-surface-warning px-4 py-3.5 text-right"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-status-warning/10 text-status-warning">
        <Clock size={21} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-label font-bold leading-6 text-status-warning">
          اعتبار ورود به پایان رسیده است
        </span>
        <p className="text-caption leading-6 text-text-secondary">
          برای ادامه، لطفاً دوباره وارد حساب کاربری خود شوید.
        </p>
      </div>
    </div>
  );
}
