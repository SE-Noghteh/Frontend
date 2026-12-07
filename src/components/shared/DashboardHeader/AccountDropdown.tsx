import { ChevronDown, X, type LucideIcon } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

import { InitialAvatar } from "@/components/ui/InitialAvatar";
import type { UserRole } from "@/types/Landing/landing";

export interface AccountMenuItem {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
}

interface AccountDropdownProps {
  userName: string;
  role: UserRole;
  roleLabel: string;
  statusLabel?: string;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  items: AccountMenuItem[];
  detail?: ReactNode;
  onLogout?: () => void | Promise<void>;
  loggingOut?: boolean;
}

/** Shared account trigger and panel, using the job-seeker dashboard design. */
export function AccountDropdown({ userName, role, roleLabel, statusLabel, open, onToggle, onClose, items, detail, onLogout, loggingOut = false }: AccountDropdownProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  useEffect(() => {
    if (!open) return;
    const onOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) onClose();
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      onClose();
      triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("keydown", onEscape);
    };
  }, [open, onClose]);

  return (
    <div ref={rootRef} dir="rtl" className="relative shrink-0">
      <button ref={triggerRef} type="button" aria-label="منوی حساب کاربری" aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={onToggle} className="flex h-10 items-center gap-2 rounded-xl border border-border-soft bg-white ps-2 pe-3 text-text-primary transition hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring">
        <InitialAvatar name={userName || roleLabel} role={role} className="size-7 text-caption" />
        <span className="hidden text-start md:block">
          <span className="block max-w-36 truncate text-[12px] leading-4 font-bold text-text-primary">{userName}</span>
          <span className="block text-[10px] leading-3 text-text-secondary">{roleLabel}</span>
        </span>
        <ChevronDown size={14} aria-hidden="true" className={`text-text-secondary transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <section id={panelId} aria-label="حساب کاربری" className="absolute left-0 top-full z-50 mt-2 max-h-[75dvh] w-[min(264px,calc(100vw-2rem))] overflow-y-auto rounded-[24px] border border-border-soft bg-white p-4 text-right text-text-primary shadow-[0_12px_40px_rgba(38,35,33,0.16)] sm:p-5">
          <div className="border-b border-border-decorative pb-4">
            <h2 className="break-words text-body font-bold">{userName}</h2>
            <p className="mt-1 text-caption text-text-secondary">{statusLabel || roleLabel}</p>
          </div>
          {detail ? (
            <div className="border-b border-border-decorative py-4">{detail}</div>
          ) : items.map(({ label, icon: ItemIcon, onClick }) => (
            <button key={label} type="button" onClick={onClick} className="flex w-full items-center gap-3 border-b border-border-decorative py-4 text-start text-label font-bold hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus-ring">
              <span className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-background-page text-text-secondary"><ItemIcon size={20} aria-hidden="true" /></span>
              {label}
            </button>
          ))}
          {onLogout && (
            <button type="button" disabled={loggingOut} onClick={() => void onLogout()} className="flex w-full items-center gap-3 pt-4 text-start text-label font-bold hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus-ring disabled:opacity-60">
              <span className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-error-soft text-error"><X size={20} aria-hidden="true" /></span>
              {loggingOut ? "در حال خروج..." : "خروج"}
            </button>
          )}
        </section>
      )}
    </div>
  );
}
