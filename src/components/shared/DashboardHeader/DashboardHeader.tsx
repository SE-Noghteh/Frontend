import { Bell, Check, ChevronDown, Pencil, Search, UserRound, Wallet, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { InitialAvatar } from "@/components/ui/InitialAvatar";
import type { UserRole } from "@/types/Landing/landing";

type HeaderPanel = "notifications" | "all-notifications" | "account" | "profile" | null;

interface DashboardHeaderProps {
  userName: string;
  userEmail?: string;
  userRoleLabel: string;
  role: UserRole;
  homeTo: string;
  onLogout?: () => void | Promise<void>;
}

// Design preview only. Replace with server notifications when their API is available.
const SAMPLE_NOTIFICATIONS = [
  { id: 1, title: "والد درخواست را تأیید کرد", detail: "تدوین ویدیوی معرفی · ۱۰ دقیقه پیش", icon: Check, unread: true },
  { id: 2, title: "کارفرما درخواست را پذیرفت", detail: "طراحی پست‌های پاییز · ۲ ساعت پیش", icon: UserRound, unread: true },
  { id: 3, title: "درخواست اصلاح از کارفرما", detail: "تدوین ویدیوی معرفی · دیروز", icon: Pencil, unread: false },
  { id: 4, title: "۲٬۱۶۰٬۰۰۰ تومان واریز شد", detail: "گزارش‌نویسی هفتگی · ۳ روز پیش", icon: Wallet, unread: false },
];

const TRIGGER = "rounded-xl border border-border-soft bg-white text-text-primary transition hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";
const PANEL = "absolute left-0 top-full z-50 mt-2 max-h-[75dvh] overflow-y-auto rounded-[24px] border border-border-soft bg-white p-4 text-right text-text-primary shadow-[0_12px_40px_rgba(38,35,33,0.16)] sm:p-5";

export function DashboardHeader({ userName, userEmail, userRoleLabel, role, homeTo, onLogout }: DashboardHeaderProps) {
  const [activePanel, setActivePanel] = useState<HeaderPanel>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const actionsRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLButtonElement>(null);
  const accountRef = useRef<HTMLButtonElement>(null);
  const notificationsOpen = activePanel === "notifications" || activePanel === "all-notifications";
  const accountOpen = activePanel === "account" || activePanel === "profile";

  useEffect(() => {
    if (!activePanel) return;
    const onOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !actionsRef.current?.contains(event.target)) setActivePanel(null);
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setActivePanel(null);
      if (activePanel === "notifications" || activePanel === "all-notifications") notificationsRef.current?.focus();
      else accountRef.current?.focus();
    };
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("keydown", onEscape);
    };
  }, [activePanel]);

  const handleLogout = async () => {
    if (!onLogout || loggingOut) return;
    setLoggingOut(true);
    try { await onLogout(); setActivePanel(null); }
    finally { setLoggingOut(false); }
  };

  return (
    <header dir="rtl" className="flex items-center gap-3 lg:gap-4">
      <Link to={homeTo} aria-label="صفحه اصلی زدلنسر" className="flex shrink-0 items-center self-center" onClick={() => setActivePanel(null)}>
        <img src="/images/ZedlancerLogo.svg" alt="زدلنسر" className="h-8 w-auto lg:h-9" />
      </Link>

      {role !== "seeker" && (
        <div className="hidden min-w-0 flex-1 md:block">
          <label htmlFor="dashboard-search" className="mb-1 block text-[11px] font-bold text-text-primary">جست‌وجوی آگهی</label>
          <div className="relative">
            <input id="dashboard-search" type="search" placeholder="جست‌وجو در آگهی‌ها، درخواست‌ها و گفت‌وگوها" className="h-10 w-full rounded-xl border border-ocean-blue bg-white ps-4 pe-10 text-label text-text-primary placeholder:text-text-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring" />
            <Search size={16} aria-hidden="true" className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-text-secondary" />
          </div>
        </div>
      )}

      {/* Both panels share the physical left edge of the actions group.
          In RTL this opens the panel towards the centre/right of the page. */}
      <div ref={actionsRef} className="relative ms-auto flex shrink-0 items-center gap-2 self-center">
        <button ref={notificationsRef} type="button" aria-label="اعلان‌ها" aria-expanded={notificationsOpen} aria-controls={notificationsOpen ? "dashboard-notifications" : undefined} onClick={() => setActivePanel(notificationsOpen ? null : "notifications")} className={`grid size-10 place-items-center ${TRIGGER}`}>
          <Bell size={18} aria-hidden="true" />
        </button>
        <button ref={accountRef} type="button" aria-label="منوی حساب کاربری" aria-expanded={accountOpen} aria-controls={accountOpen ? "dashboard-account" : undefined} onClick={() => setActivePanel(accountOpen ? null : "account")} className={`flex h-10 items-center gap-2 ps-2 pe-3 ${TRIGGER}`}>
          <InitialAvatar name={userName} role={role} className="size-7 text-caption" />
          <span className="hidden text-start md:block">
            <span className="block max-w-36 truncate text-[12px] leading-4 font-bold text-text-primary">{userName}</span>
            <span className="block text-[10px] leading-3 text-text-secondary">{userRoleLabel}</span>
          </span>
          <ChevronDown size={14} aria-hidden="true" className={`text-text-secondary transition-transform ${accountOpen ? "rotate-180" : ""}`} />
        </button>

        {notificationsOpen && (
          <section id="dashboard-notifications" aria-label="اعلان‌ها" className={`${PANEL} w-[min(400px,calc(100vw-2rem))]`}>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-body font-bold">{activePanel === "all-notifications" ? "همه اعلان‌ها" : "اعلان‌ها"}</h2>
              <span className="rounded-full bg-background-page px-2 py-1 text-[10px] text-text-secondary">نمونه نمایشی</span>
            </div>
            <ul className="space-y-2">
              {SAMPLE_NOTIFICATIONS.map(({ id, title, detail, icon: ItemIcon, unread }) => (
                <li key={id} className={`flex items-center gap-3 rounded-[14px] px-3 py-3 ${unread ? "bg-[#fff3f3]" : "bg-white"}`}>
                  <span className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-[#fbdede] text-[#704b4b]"><ItemIcon size={19} aria-hidden="true" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-label font-bold leading-6">{title}</p>
                    <p className="mt-1 text-caption leading-5 text-text-secondary">{detail}</p>
                  </div>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => setActivePanel(activePanel === "all-notifications" ? "notifications" : "all-notifications")} className="mt-4 w-full rounded-xl py-2 text-label font-bold text-action-primary hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus-ring">
              {activePanel === "all-notifications" ? "بازگشت به اعلان‌ها" : "مشاهده همه اعلان‌ها"}
            </button>
          </section>
        )}

        {accountOpen && (
          <section id="dashboard-account" aria-label="حساب کاربری" className={`${PANEL} w-[min(264px,calc(100vw-2rem))]`}>
            <div className="border-b border-border-decorative pb-4">
              <h2 className="break-words text-body font-bold">{userName}</h2>
              <p className="mt-1 text-caption text-text-secondary">{role === "seeker" ? "کارجوی تأییدشده" : userRoleLabel}</p>
            </div>
            {activePanel === "profile" ? (
              <div className="border-b border-border-decorative py-4">
                <p className="mb-1 text-label font-bold">اطلاعات پروفایل</p>
                <p className="break-all text-caption text-text-secondary">{userEmail || "نشانی ایمیل ثبت نشده است"}</p>
                <button type="button" onClick={() => setActivePanel("account")} className="mt-3 text-caption font-bold text-action-primary hover:underline">بازگشت به منو</button>
              </div>
            ) : (
              <button type="button" onClick={() => setActivePanel("profile")} className="flex w-full items-center gap-3 border-b border-border-decorative py-4 text-start text-label font-bold hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus-ring">
                <span className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-background-page text-text-secondary"><UserRound size={20} aria-hidden="true" /></span>
                پروفایل
              </button>
            )}
            {onLogout && (
              <button type="button" disabled={loggingOut} onClick={() => void handleLogout()} className="flex w-full items-center gap-3 pt-4 text-start text-label font-bold hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus-ring disabled:opacity-60">
                <span className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-[#faeeee] text-[#ae3935]"><X size={20} aria-hidden="true" /></span>
                {loggingOut ? "در حال خروج..." : "خروج"}
              </button>
            )}
          </section>
        )}
      </div>
    </header>
  );
}
