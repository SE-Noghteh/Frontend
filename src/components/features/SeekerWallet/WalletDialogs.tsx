import { useState } from "react";
import { CreditCard, Clock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Notice } from "@/components/ui/Notice";
import { cn } from "@/utils/cn";
import { formatToman } from "@/utils/formatToman";
import { amountInput, asciiDigits, formatAmount } from "@/utils/mockFinance";
import { parseDestination, withdrawalError, type Destination } from "./model";

export function destinationNumber(destination: Destination) {
  return `${destination.type === "iban" ? "IR " : ""}•••• •••• ${destination.last4.replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[Number(d)])}`;
}

export function WithdrawDialog({ balance, destinations, selected, raw, busy, onSelect, onAmount, onAdd, onClose, onSubmit }: {
  balance: number;
  destinations: Destination[];
  selected: string;
  raw: string;
  busy: boolean;
  onSelect: (id: string) => void;
  onAmount: (value: string) => void;
  onAdd: () => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const [submitted, setSubmitted] = useState(false);
  const error = raw || submitted ? withdrawalError(raw, balance) : "";
  return (
    <Dialog isOpen title="برداشت از کیف پول" onClose={onClose} isDismissible={!busy}>
      <form className="flex flex-col gap-6" onSubmit={event => {
        event.preventDefault();
        if (busy) return;
        setSubmitted(true);
        if (!withdrawalError(raw, balance) && destinations.some(d => d.id === selected)) onSubmit();
      }}>
        <p className="text-caption text-text-secondary">موجودی قابل برداشت: <strong>{formatToman(balance)}</strong></p>
        <Input label="مبلغ برداشت (تومان)" aria-label="مبلغ برداشت (تومان)" inputMode="numeric"
          value={/^\d+$/.test(raw) && Number.isSafeInteger(Number(raw)) ? formatAmount(Number(raw)) : raw}
          onChange={event => onAmount(amountInput(event.target.value))} placeholder="۰" error={error || undefined}
          aria-invalid={Boolean(error)} disabled={busy} className="min-h-11" />
        <fieldset className="flex flex-col gap-3" disabled={busy}>
          <legend className="mb-3 text-label font-bold">مقصد برداشت</legend>
          {destinations.map(destination => (
            <label key={destination.id} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border p-4", selected === destination.id ? "border-blue bg-peach-8" : "border-border-soft bg-white")}>
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-info-soft text-info"><CreditCard size={20} /></span>
              <span className="min-w-0 flex-1"><strong className="block text-label">{destination.label}</strong><span dir="ltr" className="block text-right text-caption text-text-secondary">{destinationNumber(destination)}</span></span>
              <input type="radio" name="withdrawal-destination" checked={selected === destination.id} onChange={() => onSelect(destination.id)} className="size-4 shrink-0 accent-blue" />
            </label>
          ))}
          {!destinations.length && <p className="text-caption text-text-secondary">برای برداشت، ابتدا کارت یا شبا اضافه کنید.</p>}
          <Button className="self-start" variant="text" disabled={busy} onClick={onAdd}>افزودن کارت یا شبا</Button>
        </fieldset>
        <div className="flex items-center gap-3 rounded-xl bg-info-soft p-3 text-label text-info"><Clock size={20} className="shrink-0" /><span>برداشت‌ها طی ۱ تا ۳ روز کاری واریز می‌شوند. (آزمایشی)</span></div>
        <Button type="submit" className="self-end min-w-44" loading={busy} disabled={Boolean(error) || !raw || !selected}>
          {busy ? "در حال ثبت..." : "ثبت درخواست برداشت"}
        </Button>
      </form>
    </Dialog>
  );
}

export function AddDestinationDialog({ destinations, holderName, holderHint = "باید با نام خودت یا والدت یکی باشد.", onSave, onClose }: {
  destinations: Destination[];
  holderName: string;
  holderHint?: string;
  onSave: (destination: Destination) => void;
  onClose: () => void;
}) {
  const [holder, setHolder] = useState(holderName);
  const [number, setNumber] = useState("");
  const [error, setError] = useState("");
  return (
    <Dialog isOpen title="افزودن کارت یا شبا" onClose={onClose}>
      <form className="flex flex-col gap-5" onSubmit={event => {
        event.preventDefault();
        if (!holder.trim()) { setError("نام صاحب حساب را وارد کنید."); return; }
        const parsed = parseDestination(asciiDigits(number));
        if (!parsed) { setError("شماره کارت ۱۶ رقمی یا شبای ۲۴ رقمی معتبر وارد کنید."); return; }
        if (destinations.some(d => d.type === parsed.type && d.last4 === parsed.last4)) { setError("این مقصد یا مقصدی با چهار رقم پایانی یکسان قبلاً اضافه شده است."); return; }
        onSave({ ...parsed, id: crypto.randomUUID(), label: parsed.type === "card" ? "کارت بانکی" : "شماره شبا", holder: holder.trim() });
      }}>
        <Input label="نام صاحب حساب" aria-label="نام صاحب حساب" value={holder} onChange={event => { setHolder(event.target.value); setError(""); }}
          helperText={holderHint} className="min-h-11" autoComplete="off" />
        <Input label="شماره کارت یا شبا" aria-label="شماره کارت یا شبا" value={number} dir="ltr" autoComplete="off" maxLength={35}
          onChange={event => { setNumber(event.target.value); setError(""); }} className="min-h-11" />
        <p className="text-caption text-text-secondary">فقط اطلاعات نمونه وارد کنید؛ در نسخه آزمایشی صرفاً چهار رقم آخر نگه داشته می‌شود و مالکیت حساب بررسی نمی‌شود.</p>
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" className="self-end min-w-44">ذخیره</Button>
      </form>
    </Dialog>
  );
}
