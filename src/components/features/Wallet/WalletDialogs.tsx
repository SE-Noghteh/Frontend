import { stepToman } from "@/utils/stepToman";
import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { financeInput } from "@/components/features/EmployerWallet/WalletTopUpDialog";
import { destinationNumber } from "@/components/features/SeekerWallet/WalletDialogs";
import type { Destination } from "@/components/features/SeekerWallet/model";
import { formatToman } from "@/utils/formatToman";
import { amountInput, formatAmount, isAmount } from "@/utils/mockFinance";



export type FinanceDetails = {
  title: string;
  description: string;
  rows: [string, string][];
  steps?: { label: string; description: string }[];
  to?: string;
};

export function FinanceDetailsDialog({ detail, onClose }: { detail: FinanceDetails; onClose: () => void }) {
  return (
    <Dialog isOpen title="جزئیات تراکنش" onClose={onClose} className="md:max-w-2xl">
      <div className="flex flex-col gap-4">
        <div><h3 className="font-bold">{detail.title}</h3><p className="text-caption text-text-secondary">{detail.description}</p></div>
        <dl className="grid gap-3 rounded-2xl border border-border-soft p-4 sm:grid-cols-2">
          {detail.rows.map(([label, value]) => (
            <div className="grid gap-1" key={label}>
              <dt className="text-caption text-text-secondary">{label}</dt>
              <dd className="break-words text-label font-bold">{value}</dd>
            </div>
          ))}
        </dl>
        {Boolean(detail.steps?.length) && <section>
          <h3 className="mb-2 font-bold">مسیر پول</h3>
          <ol className="grid gap-2">{detail.steps?.map(step => (
            <li key={step.label} className="flex flex-wrap justify-between gap-2 rounded-xl bg-background-page p-3 text-label">
              <strong>{step.label}</strong><span>{step.description}</span>
            </li>
          ))}</ol>
        </section>}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>بستن</Button>
          {detail.to && <ButtonLink to={detail.to}>مشاهده همکاری</ButtonLink>}
        </div>
      </div>
    </Dialog>
  );
}

export function WalletAmountDialog({ kind, balance, destinations, presets, initialAmount, busy, serverError, onClose, onSubmit }: {
  kind: "topup" | "withdraw";
  balance: number;
  destinations: (Destination & { isDefault?: boolean })[];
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
          <label className="grid gap-2 text-label font-medium">به حساب
            <select className={financeInput} value={selected} onChange={event => { setSelected(event.target.value); setError(""); }}>
              <option value="">بدون مقصد مشخص</option>
              {destinations.map(destination => <option key={destination.id} value={destination.id}>{destination.label} · {destinationNumber(destination)}</option>)}
            </select>
          </label>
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
