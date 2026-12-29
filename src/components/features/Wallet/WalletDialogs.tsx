import { stepToman } from "@/utils/stepToman";
import { useState } from "react";
import { ArrowDownUp, ReceiptText } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { ValueDropdown } from "@/components/ui/ValueDropdown";
import type { DropdownColors } from "@/types/Dropdown/dropdown";
import { financeInput } from "@/components/features/EmployerWallet/WalletTopUpDialog";
import { destinationNumber } from "@/components/features/SeekerWallet/WalletDialogs";
import type { Destination } from "@/components/features/SeekerWallet/model";
import { formatToman } from "@/utils/formatToman";
import { amountInput, formatAmount, isAmount } from "@/utils/mockFinance";
import { cn } from "@/utils/cn";



export type FinanceDetails = {
  title: string;
  description: string;
  rows: [string, string][];
  steps?: { label: string; description: string }[];
  to?: string;
};

export function FinanceDetailsDialog({ detail, onClose, palette }: {
  detail: FinanceDetails;
  onClose: () => void;
  palette: "green" | "peach";
}) {
  const [amount, ...metadata] = detail.rows;
  const accent = palette === "peach"
    ? "[--detail-text:var(--color-peach-2)] [--detail-tint:var(--color-peach-7)] [--detail-soft:var(--color-peach-8)]"
    : "[--detail-text:var(--color-green-2)] [--detail-tint:var(--color-green-7)] [--detail-soft:var(--color-green-8)]";
  return (
    <Dialog isOpen title="جزئیات تراکنش" onClose={onClose} className="md:max-w-lg">
      <div className={cn("flex flex-col gap-4", accent)}>
        <section className="grid gap-3 rounded-2xl border border-border-soft p-3 sm:p-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--detail-soft) text-(--detail-text)">
              <ReceiptText size={18} aria-hidden="true" />
            </span>
            <h3 className="min-w-0 flex-1 break-words text-label font-bold">{detail.title}</h3>
            <span className="rounded-md bg-(--detail-tint) px-2 py-1 text-caption text-(--detail-text)">{detail.description}</span>
          </div>
          <dl className="grid gap-3">
            {amount && <div className="grid gap-1 rounded-xl bg-(--detail-soft) px-3 py-2.5 text-(--detail-text)">
              <dt className="text-caption">{amount[0]}</dt>
              <dd className="break-words text-xl font-bold tabular-nums">{amount[1]}</dd>
            </div>}
            {metadata.map(([label, value]) => (
              <div className="grid min-w-0 grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-2 border-b border-border-soft pb-2 last:border-b-0 last:pb-0" key={label}>
                <dt className="break-words text-caption text-text-secondary">{label}</dt>
                <dd className="min-w-0 text-end text-label font-medium [overflow-wrap:anywhere]"><bdi>{value}</bdi></dd>
              </div>
            ))}
          </dl>
        </section>
        {Boolean(detail.steps?.length) && <section className="rounded-2xl border border-border-soft p-3 sm:p-4">
          <h3 className="mb-3 flex items-center gap-2 text-label font-bold">
            <ArrowDownUp size={16} className="text-(--detail-text)" aria-hidden="true" />مسیر پول
          </h3>
          <ol className="grid gap-2">{detail.steps?.map((step, index) => (
            <li key={`${step.label}-${index}`} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg bg-(--detail-soft) px-3 py-2">
              <strong className="min-w-0 break-words text-caption text-(--detail-text)">{step.label}</strong>
              <span className="min-w-0 break-words text-caption text-text-secondary">{step.description}</span>
            </li>
          ))}</ol>
        </section>}
        {detail.to && <div className="flex justify-end"><ButtonLink to={detail.to}>مشاهده همکاری</ButtonLink></div>}
      </div>
    </Dialog>
  );
}

export function WalletAmountDialog({ kind, balance, destinations, dropdownColors, presets, initialAmount, busy, serverError, onClose, onSubmit }: {
  kind: "topup" | "withdraw";
  balance: number;
  destinations: (Destination & { isDefault?: boolean })[];
  dropdownColors: DropdownColors;
  presets: number[];
  initialAmount?: number;
  busy: boolean;
  serverError: string;

  onClose: () => void;
  onSubmit: (amount: number, destination?: Destination) => void;
}) {
  const topup = kind === "topup";
  const [raw, setRaw] = useState(topup && initialAmount ? String(initialAmount) : topup && presets.length ? String(presets[0]) : "");
  const [selected, setSelected] = useState(destinations.find(item => item.isDefault)?.id ?? "");
  const [error, setError] = useState("");

  return (
    <Dialog isOpen title={topup ? "شارژ کیف پول" : "برداشت از کیف پول"} onClose={onClose} isDismissible={!busy} showCloseButton={false}
      className="md:max-w-[600px] md:p-8">
      <form className="grid gap-5" onSubmit={event => {
        event.preventDefault();
        if (busy) return;
        const amount = Number(raw);
        const destination = destinations.find(item => item.id === selected);
        if (!isAmount(raw) || !Number.isSafeInteger(amount)) { setError("مبلغ معتبر وارد کنید."); return; }
        if (!topup && amount > balance) { setError("مبلغ برداشت بیشتر از موجودی قابل برداشت است."); return; }
        onSubmit(amount, topup ? undefined : destination);
      }}>
        {!topup && <div className="flex justify-between gap-2 text-label">
          <span className="text-text-secondary">حداکثر قابل برداشت</span><strong>{formatToman(balance)}</strong>
        </div>}
        <label className="grid gap-2 text-label font-medium">
          {topup ? "مبلغ شارژ (تومان)" : "مبلغ برداشت (تومان)"}
          <input autoFocus className={financeInput} inputMode="numeric" autoComplete="off"
            onKeyDown={event => stepToman(event, value => { setRaw(value); setError(""); })} value={raw && isAmount(raw) ? formatAmount(Number(raw)) : raw} onChange={event => {
              const next = amountInput(event.target.value);
              if (!/^\d{0,15}$/.test(next)) {
                setError("مبلغ را به صورت عدد صحیح وارد کنید.");
                return;
              }
              setRaw(next);
              setError("");
            }} />
        </label>
        {topup ? <div className="flex flex-wrap gap-2" role="group" aria-label="مبالغ پیشنهادی شارژ">
          {presets.map(amount => (
            <button type="button" key={amount} aria-pressed={Number(raw) === amount}
              className={`rounded-lg border px-3 py-2 text-caption ${Number(raw) === amount ? "border-green-3 bg-green-7" : "border-border-soft bg-white"}`}
              onClick={() => { setRaw(String(amount)); setError(""); }}>{formatAmount(amount)}</button>
          ))}
        </div> : <div className="grid gap-2">
          <span className="text-label font-medium">به حساب</span>
          <ValueDropdown label="به حساب" value={selected} colors={dropdownColors}
            options={[
              { value: "", label: "بدون مقصد مشخص" },
              ...destinations.map(destination => ({ value: destination.id, label: `${destination.label} · ${destinationNumber(destination)}` })),
            ]}
            onChange={value => { setSelected(value); setError(""); }} />
        </div>}
        <p className="text-caption leading-6 text-text-secondary">{topup
          ? "شارژ آزمایشی در سامانه ثبت می‌شود."
          : "ثبت برداشت در سامانه آزمایشی است."}</p>
        {(error || serverError) && <p role="alert" className="text-caption text-error">{error || serverError}</p>}
        <div className="flex gap-2.5">
          <Button variant="secondary" disabled={busy} onClick={onClose}>انصراف</Button>
          <Button type="submit" loading={busy} className="flex-1">{topup ? "ادامه و شارژ کیف پول" : "ثبت درخواست برداشت"}</Button>
        </div>
      </form>
    </Dialog>
  );
}
