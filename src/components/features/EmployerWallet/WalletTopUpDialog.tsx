import { stepToman } from "@/utils/stepToman";
import { Notice } from "@/components/ui/Notice";
import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToastStore } from "@/store/ui/useToastStore";
import { useEmployerStore, PUBLISH_FEE, MIN_WALLET_TOP_UP } from "@/store/employer/useEmployerStore";
import { amountInput, formatAmount, isAmount } from "@/utils/mockFinance";
import { formatToman } from "@/utils/formatToman";
import { topUpEmployerWallet, postingApiErrorMessage } from "@/services/Employer/postingApi";

interface WalletTopUpDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  minimumNeeded?: number;
  demo?: boolean;
}

// Also used by the existing bank-card and withdrawal dialogs.
export const financeInput = "w-full rounded-lg border border-border-soft bg-white px-3 py-2.5 text-label text-text-primary outline-none focus:border-blue focus-visible:ring-1 focus-visible:ring-blue disabled:opacity-60";
const PRESETS = [500000, 1000000, 2000000, 5000000];

export function WalletTopUpDialog(props: WalletTopUpDialogProps) {
  return props.isOpen ? <TopUpContent {...props} /> : null;
}

function TopUpContent({ onClose, onSuccess, minimumNeeded, demo = false }: WalletTopUpDialogProps) {
  const toast = useToastStore(s => s.showToast);
  const [raw, setRaw] = useState(() => String(minimumNeeded ?? 1000000));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const retry = useRef<{ amount: number; key: string } | null>(null);
  const valid = isAmount(raw) && Number.isSafeInteger(Number(raw)) && Number(raw) > 0;

  async function submitTopUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    if (!valid) { setError("مبلغ شارژ را به‌درستی وارد کنید."); return; }
    lock.current = true;
    setLoading(true);
    setError("");
    try {
      let balance: number;
      if (demo) {
        // A demo republication must never credit the real account.
        const state = useEmployerStore.getState();
        const needed = Math.max(0, PUBLISH_FEE - state.walletBalance);
        if (needed > 0 && !state.topUpWallet(Math.max(MIN_WALLET_TOP_UP, needed))) {
          throw new Error("افزایش موجودی انجام نشد.");
        }
        balance = useEmployerStore.getState().walletBalance;
      } else {
        const amount = Number(raw);
        if (retry.current?.amount !== amount) {
          retry.current = { amount, key: crypto.randomUUID() };
        }
        balance = await topUpEmployerWallet(amount, retry.current.key);
      }
      // Report the returned balance, never the amount typed in the form.
      toast({ tone: "success", title: "موجودی کیف پول به‌روز شد", description: `موجودی فعلی: ${formatToman(balance)}` });
      onSuccess?.();
      onClose();
    } catch (reason) {
      setError(postingApiErrorMessage(reason));
    } finally {
      lock.current = false;
      setLoading(false);
    }
  }

  return (
    <Dialog showCloseButton={false} isOpen title="شارژ کیف پول" onClose={() => { if (!lock.current) onClose(); }}
      isDismissible={!loading} className="md:max-w-[480px]! md:p-[26px]! [&>div:first-child>button]:bg-transparent!">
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
        {!demo && <p className="text-caption text-text-secondary">شارژ کیف پول به‌صورت آزمایشی انجام می‌شود.</p>}
        {!!minimumNeeded && <p className="text-caption leading-6 text-text-secondary">
          کسری موجودی برای انتشار آگهی {formatToman(minimumNeeded)}
        </p>}
        {error && <Notice tone="error">{error}</Notice>}
        <div className="flex gap-2.5">
          <Button variant="secondary" disabled={loading} onClick={onClose}>انصراف</Button>
          <Button type="submit" className="flex-1" loading={loading} disabled={loading || !valid}>ادامه و شارژ کیف پول</Button>
        </div>
      </form>
    </Dialog>
  );
}
