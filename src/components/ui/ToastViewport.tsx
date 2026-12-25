/** Renders the current toast from `useToastStore` and hides it after a few seconds. */

import { AlertCircle, Check, Info, X } from "lucide-react";
import { useEffect } from "react";

import { useToastStore } from "@/store/ui/useToastStore";
import { cn } from "@/utils/cn";

const AUTO_HIDE_MS = 4500;

interface ToastViewportProps {
  placement?: "top" | "bottom" | "bottom-right";
  theme?: "default" | "seeker";
}

export function ToastViewport({ placement = "bottom", theme = "default" }: ToastViewportProps = {}) {
  const toast = useToastStore((state) => state.toast);
  const hideToast = useToastStore((state) => state.hideToast);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(hideToast, AUTO_HIDE_MS);
    return () => window.clearTimeout(timer);
  }, [toast, hideToast]);

  if (!toast) return null;

  const isError = toast.tone === "error";
  const isInfo = toast.tone === "info";
  const top = placement === "top";
  const bottomRight = placement === "bottom-right";
  const seeker = theme === "seeker";
  // Preserve the employer toast appearance and close button when repositioning it.
  const boxed = top || bottomRight;

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      className={cn("fixed z-[60] flex lg:right-8", bottomRight ? "right-4 w-[calc(100%-2rem)] max-w-sm" : "inset-x-4 justify-center lg:inset-x-auto", top ? "top-[max(1rem,env(safe-area-inset-top))] lg:top-6" : "bottom-24 lg:bottom-8")}
    >
      <div className={cn(
        "flex w-full max-w-sm items-center gap-3 px-4 py-3 text-start shadow-lg",
        boxed ? "rounded-xl border" : "rounded-2xl",
        seeker ? "border-peach-6 bg-peach-8" : boxed ? "border-border-soft bg-white" : "bg-disabled-surface",
      )}>
        <span
          className={cn(
            "grid size-8 shrink-0 place-items-center",
            boxed ? "rounded-lg" : "rounded-full",
            isError ? "bg-error-soft text-error" : seeker ? "bg-peach-7 text-peach-2" : isInfo ? "bg-info-soft text-info" : "bg-green-6 text-success",
          )}
        >
          {isError ? (bottomRight ? <AlertCircle size={18} aria-hidden="true" /> : <X size={16} aria-hidden="true" />) : isInfo ? <Info size={18} aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-label font-bold text-text-primary">{toast.title}</p>
          {toast.description ? <p className="text-caption text-text-secondary">{toast.description}</p> : null}
        </div>
        {boxed && <button type="button" aria-label="بستن پیام" onClick={hideToast} className="grid size-8 shrink-0 place-items-center rounded-lg text-text-secondary hover:bg-background-page focus-visible:outline-2 focus-visible:outline-focus-ring"><X size={17} aria-hidden="true" /></button>}
      </div>
    </div>
  );
}
