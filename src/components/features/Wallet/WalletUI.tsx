import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Info } from "lucide-react";
import { cn } from "@/utils/cn";

export type WalletStat = {
  label: string;
  amount: string;
  caption?: string;
  icon: LucideIcon;
  tone: "pink" | "ocean" | "gray" | "slate" | "green" | "olive" | "peachLight";
};

const statColors = {
  peachLight: ["bg-peach-8", "var(--color-peach-3)"],
  pink: ["bg-peach-7", "var(--color-peach-3)"],
  ocean: ["bg-[#D8E5EB]", "#36617A"],
  gray: ["bg-charcoal-4", "var(--color-charcoal-2)"],
  slate: ["bg-[#D1D6DD]", "#455B76"],
  green: ["bg-[#D1DEB7]", "#6B8056"],
  olive: ["bg-[#E0E8CF]", "#6B8056"],
};

const surface = "rounded-2xl bg-white p-4 shadow-sm sm:p-5";

export function WalletStats({ stats }: { stats: WalletStat[] }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map(({ label, amount, caption, icon: Icon, tone }) => {
        const [background, stroke] = statColors[tone];
        return (
          <article className={cn("flex min-h-36 min-w-0 flex-col justify-between gap-4 rounded-2xl p-4", background)} key={label}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-caption font-bold">{label}</h2>
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white" style={{ color: stroke }}><Icon size={19} /></span>
            </div>
            <strong className="break-words text-xl font-bold sm:text-2xl">{amount}</strong>
            <div className="flex items-end justify-between gap-2">
              <span className="text-caption text-text-secondary">{caption}</span>
              <svg aria-hidden="true" viewBox="0 0 90 26" className="h-7 w-20 max-w-[35%] shrink-0" fill="none">
                <path d="M2 24 L19 16 L35 20 L51 8 L69 12 L88 2" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export function WalletViewTabs<T extends string>({ tabs, value, onChange, palette = "green" }: {
  palette?: "green" | "peach";
  tabs: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="w-fit max-w-full overflow-x-auto" role="group" aria-label="بخش مالی">
      <div className={cn("relative flex w-max items-center gap-5 border-b sm:gap-7", palette === "peach" ? "border-peach-7" : "border-green-7")}>
        {tabs.map(tab => (
          <button type="button" key={tab.value} aria-pressed={tab.value === value} onClick={() => onChange(tab.value)}
            className={cn(
              "relative min-h-11 shrink-0 whitespace-nowrap px-1.5 pt-2 pb-3 text-label font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring",
              tab.value === value
                ? cn("font-bold", palette === "peach" ? "text-peach-2" : "text-green-2")
                : cn("text-text-secondary", palette === "peach" ? "hover:text-peach-3" : "hover:text-green-3"),
            )}>
            {tab.label}
            {tab.value === value && <span aria-hidden="true" className={cn("absolute inset-x-0 bottom-0 h-[3px] rounded-full", palette === "peach" ? "bg-peach-3" : "bg-green-3")} />}
          </button>
        ))}
      </div>
    </div>
  );
}

export function WalletEntry({ title, badge, tone = "info", description, amount, action }: {
  title: string;
  badge: string;
  tone?: "info" | "success" | "warning";
  description?: ReactNode;
  amount: string;
  action?: ReactNode;
}) {
  return (
    <article className={`${surface} flex min-w-0 flex-col gap-3`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn("inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-caption leading-5", {
          info: "bg-ocean-8 text-blue",
          success: "bg-success-soft text-success",
          warning: "bg-warning-soft text-warning",
        }[tone])}><Info size={12} />{badge}</span>
        <h3 className="min-w-0 break-words text-label font-bold">{title}</h3>
      </div>
      {description && <p className="text-caption text-text-secondary">{description}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <strong className="text-label">{amount}</strong>
        {action && <div className="ms-auto">{action}</div>}
      </div>
    </article>
  );
}

export function WalletEmpty({ icon: Icon, title, children, palette = "green" }: {
  palette?: "green" | "peach";
  icon: LucideIcon;
  title: string;
  children?: ReactNode;
}) {
  return (
    <section className={`${surface} flex min-h-60 flex-col items-center justify-center gap-4 text-center`}>
      <span className={cn("grid size-16 place-items-center rounded-xl", palette === "peach" ? "bg-peach-7 text-peach-2" : "bg-green-7 text-green-2")}><Icon size={28} /></span>
      <h2 className="font-bold">{title}</h2>
      {children}
    </section>
  );
}

export function WalletBankPanel({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <section className={`${surface} min-w-0`}>
      <h2 className="mb-4 flex items-center gap-2 font-bold"><Icon size={20} />کارت‌ها و حساب‌های بانکی</h2>
      <div className="grid gap-4 md:grid-cols-2">{children}</div>
    </section>
  );
}

export function WalletBankCard({ bankName, holder, number, kind, isDefault, status, actions }: {
  bankName?: string;
  holder: string;
  number: string;
  kind: "card" | "iban";
  isDefault: boolean;
  status: string;
  actions: ReactNode;
}) {
  const kindLabel = kind === "iban" ? "شماره شبا" : "کارت بانکی";

  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border border-border-soft">
      <div className={cn(
        "flex min-h-36 flex-col justify-between gap-4 p-4",
        isDefault ? "bg-blue text-white" : "bg-green-8 text-text-primary",
      )}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="break-words text-label font-bold">{bankName || kindLabel}</h3>
            {bankName && <p className="mt-1 text-caption">{kindLabel}</p>}
          </div>
          {isDefault && <span className="rounded-md bg-green-8 px-2 py-1 text-caption font-medium text-green-2">پیش‌فرض</span>}
        </div>
        <bdi dir="ltr" className="self-end break-all text-base font-bold tracking-wider tabular-nums">{number}</bdi>
        <p className="break-words text-caption">{holder}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3">
        <span className="text-caption text-text-secondary">{status}</span>
        <div className="flex flex-wrap items-center gap-1">{actions}</div>
      </div>
    </article>
  );
}
