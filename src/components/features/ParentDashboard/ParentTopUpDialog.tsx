import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToastStore } from "@/store/ui/useToastStore";
import { amountInput, formatAmount, isAmount } from "@/utils/mockFinance";
import { formatToman } from "@/utils/formatToman";

interface ParentTopUpDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onTopUp: (amount:number) => number | null;
}

// Also used by the existing bank-card and withdrawal dialogs.
export const financeInput = "w-full rounded-lg border border-border-soft bg-white px-3 py-2.5 text-label text-text-primary outline-none focus:border-blue focus-visible:ring-1 focus-visible:ring-blue disabled:opacity-60";
const PRESETS = [500000, 1000000, 2000000, 5000000];

export function ParentTopUpDialog(props: ParentTopUpDialogProps) {
  return props.isOpen ? <TopUpContent {...props} /> : null;
}

function TopUpContent({ onClose, onTopUp }: ParentTopUpDialogProps) {
  const toast = useToastStore(s => s.showToast);
  const [raw, setRaw] = useState("1000000");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const valid = isAmount(raw);

  function submitTopUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    if (!valid) { setError("مبلغ شارژ را به‌درستی وارد کنید."); return; }
    lock.current = true;
    setLoading(true);
    setError("");
    try {
      const balance = onTopUp(Number(raw));
      if (balance === null) throw new Error("مبلغ شارژ معتبر نیست.");
      toast({ tone: "success", title: "اطلاعات کیف پول به‌روز شد", description: `موجودی فعلی: ${formatToman(balance)}` });
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "شارژ انجام نشد.");
    } finally {
      lock.current = false;
      setLoading(false);
    }
  }

  return (
    <Dialog isOpen title="شارژ کیف پول" onClose={() => { if (!lock.current) onClose(); }}
      isDismissible={!loading} className="md:max-w-[480px]! md:p-[26px]! [&>div:first-child>button]:hidden!">
      <form dir="rtl" className="flex min-w-0 flex-col gap-4" onSubmit={submitTopUp}>
        <label className="flex flex-col gap-2 text-label font-medium">
          مبلغ شارژ (تومان)
          <input autoFocus inputMode="numeric" autoComplete="off" disabled={loading}
            className={`${financeInput} h-11 text-right`}
            value={valid ? formatAmount(Number(raw)) : raw}
            onChange={event => { setRaw(amountInput(event.target.value).replace(/\D/g, "").slice(0, 15)); setError(""); }}
            aria-invalid={Boolean(error) || (raw !== "" && !valid)} />
        </label>
        <div className="flex flex-wrap gap-2" aria-label="مبالغ پیشنهادی شارژ">
          {PRESETS.map(amount => <button key={amount} type="button" disabled={loading}
            aria-pressed={valid && Number(raw) === amount}
            onClick={() => { setRaw(String(amount)); setError(""); }}
            className={`rounded-lg border px-3 py-1.5 text-caption transition-colors focus-visible:outline-2 focus-visible:outline-blue disabled:opacity-50 ${valid && Number(raw) === amount ? "border-green-3 bg-green-7 text-text-primary" : "border-border-soft bg-white text-text-secondary hover:bg-green-7"}`}>
            {formatAmount(amount)}
          </button>)}
        </div>
        {error && <p role="alert" className="rounded-lg bg-error-soft p-3 text-caption text-error">{error}</p>}
        <div className="flex gap-2.5">
          <Button variant="secondary" disabled={loading} onClick={onClose}>انصراف</Button>
          <Button type="submit" className="flex-1" loading={loading} disabled={loading || !valid}>ادامه و شارژ کیف پول</Button>
        </div>
      </form>
    </Dialog>
  );
}
