import { useAccountProfilePhoto } from "@/hooks/useAccountProfilePhoto";
import { ChevronDown, LogOut, X, type LucideIcon } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

import {
  ACCOUNT_ROLE_STYLES,
  type AccountRole,
} from "@/constants/roles";
import { InitialAvatar } from "@/components/ui/InitialAvatar";

export interface AccountMenuItem {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
}

interface AccountDropdownProps {
  userName: string;
  role: AccountRole;
  roleLabel: string;
  statusLabel?: string;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  items: AccountMenuItem[];
  detail?: ReactNode;
  onLogout?: () => void | Promise<void>;
  loggingOut?: boolean;
  compact?: boolean;
}

/** Shared account trigger and panel, using the job-seeker dashboard design. */
export function AccountDropdown({ userName, role, roleLabel, statusLabel, open, onToggle, onClose, items, detail, onLogout, loggingOut = false, compact = false }: AccountDropdownProps) {
  const avatarUrl = useAccountProfilePhoto(role === "seeker" || role === "employer" ? role : undefined);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const menuHover =
    role === "seeker"
      ? "enabled:hover:bg-peach-8"
      : role === "admin"
        ? "enabled:hover:bg-background-page"
        : "enabled:hover:bg-green-8";

  const iconTone = ACCOUNT_ROLE_STYLES[role].chip;

  useEffect(() => {
    if (!open) return;

    const onOutside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !rootRef.current?.contains(event.target)
      ) {
        onClose();
      }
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
      <button ref={triggerRef} type="button" aria-label="منوی حساب کاربری" aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={onToggle} className="flex h-10 lg:h-[52px] items-center gap-2 rounded-xl border border-border-soft bg-white ps-2 pe-3 text-text-primary transition hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring">
        <InitialAvatar src={avatarUrl} name={userName || roleLabel} role={role} className="size-6 text-caption" />
        <span className="hidden text-start md:block">
          <span className="block max-w-36 truncate text-[12px] leading-4 font-bold text-text-primary">
            {userName}
          </span>

          <span className="block text-[10px] leading-3 text-text-secondary">
            {roleLabel}
          </span>
        </span>

        <ChevronDown
          size={14}
          aria-hidden="true"
          className={`text-text-secondary transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <section
          id={panelId}
          aria-label="حساب کاربری"
          className={`absolute left-0 top-full z-50 mt-2 max-h-[75dvh] overflow-y-auto border border-border-soft bg-white text-right text-text-primary shadow-[0_12px_40px_rgba(38,35,33,0.16)] ${
            compact
              ? "w-[min(245px,calc(100vw-2rem))] rounded-xl p-2"
              : "w-[min(232px,calc(100vw-2rem))] rounded-2xl p-3 sm:p-3"
          }`}
        >
          {!compact && (
            <div className="border-b border-border-decorative pb-2.5">
              <h2 className="break-words text-label font-bold">
                {userName}
              </h2>

              <p className="mt-1 text-caption text-text-secondary">
                {statusLabel || roleLabel}
              </p>
            </div>
          )}

          {detail ? (
            <div className="border-b border-border-decorative py-2.5">
              {detail}
            </div>
          ) : (
            items.map(({ label, icon: ItemIcon, onClick, disabled }) => (
              <button
                key={label}
                type="button"
                onClick={onClick}
                disabled={disabled}
                title={disabled ? "این بخش هنوز فعال نیست" : undefined}
                className={`flex w-full items-center gap-3 text-start text-label font-bold focus-visible:outline-2 focus-visible:outline-focus-ring disabled:cursor-not-allowed disabled:opacity-60 ${
                  compact
                    ? `rounded-lg px-2 py-2 ${menuHover}`
                    : "border-b border-border-decorative py-2.5 hover:bg-surface-hover"
                }`}
              >
                <span
                  className={`grid size-8 shrink-0 place-items-center rounded-lg ${
                    compact
                      ? iconTone
                      : "bg-background-page text-text-secondary"
                  }`}
                >
                  <ItemIcon size={16} aria-hidden="true" />
                </span>

                {label}
              </button>
            ))
          )}

          {onLogout && (
            <button
              type="button"
              disabled={loggingOut}
              onClick={() => void onLogout()}
              className="mt-2 flex w-full items-center gap-3 rounded-lg px-1.5 py-2 text-start text-label font-bold transition-colors hover:bg-error-soft hover:text-error focus-visible:outline-2 focus-visible:outline-focus-ring disabled:opacity-60"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-error-soft text-error">
                {compact ? (
                  <LogOut size={16} aria-hidden="true" />
                ) : (
                  <X size={16} aria-hidden="true" />
                )}
              </span>

              {loggingOut
                ? "در حال خروج..."
                : compact
                  ? "خروج از حساب کاربری"
                  : "خروج"}
            </button>
          )}
        </section>
      )}
    </div>
  );
}