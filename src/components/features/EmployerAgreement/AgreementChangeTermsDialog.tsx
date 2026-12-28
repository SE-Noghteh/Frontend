import { TOMAN_STEP } from "@/utils/stepToman";
import { useState, useRef, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { AdFormField } from "@/components/features/EmployerCreateAd/AdFormField";
import { useToastStore } from "@/store/ui/useToastStore";
import type { EmployerAgreement } from "@/types/Agreement/agreement";
import type { AgreementChangeRequest, AgreementChangeTerms } from "@/services/Employer/agreementChangeRequests";
import { isValidISODate } from "@/utils/dateValidation";
import { normalizeAdDeadline } from "@/utils/employerAdStatus";

function agreementChangeDefaults(agreement: EmployerAgreement): AgreementChangeTerms {
  return { amount: agreement.amount, deliveryDate: normalizeAdDeadline(agreement.deliveryDate), deliverables: agreement.deliverables === "—" ? "" : agreement.deliverables };
}

const normalizeAmount = (value: string) => value.replace(/[۰-۹]/g, char => String(char.charCodeAt(0) - 1776)).replace(/[٠-٩]/g, char => String(char.charCodeAt(0) - 1632)).replace(/[٬,\s]/g, "");

interface Props {
  agreement: EmployerAgreement;
  previous: AgreementChangeRequest | null;
  onClose: () => void;
  onSubmit: (terms: AgreementChangeTerms, reason: string) => void | boolean | Promise<void | boolean>;
}

// Mounted only while open, so a new request starts from the current active terms.
export function AgreementChangeTermsDialog({ agreement, previous, onClose, onSubmit }: Props) {
  const original = agreementChangeDefaults(agreement);
  const initial = previous?.terms ?? original;
  const [amount, setAmount] = useState(String(initial.amount));
  const startDate = normalizeAdDeadline(agreement.startDate);
  const [deliveryDate, setDeliveryDate] = useState(initial.deliveryDate);
  const deliverables = original.deliverables;
  const [reason, setReason] = useState(previous?.reason ?? "");
  const showToast = useToastStore(state => state.showToast);

  const [submitted, setSubmitted] = useState(false);
  function validate() {
    const normalized = normalizeAmount(amount);
    const nextAmount = Number(normalized);
    const min = agreement.amount === 0 ? 0 : 1;
    const amountError = !normalized ? "مبلغ توافق را وارد کنید." : !/^\d+$/.test(normalized) || !Number.isSafeInteger(nextAmount) || nextAmount < min ? (min === 0 ? "مبلغ باید عدد صحیح و نامنفی باشد." : "مبلغ باید عدد صحیح و بزرگ‌تر از صفر باشد.") : undefined;
    const deliveryError = !deliveryDate ? "تاریخ تحویل را انتخاب کنید." : !isValidISODate(deliveryDate) ? "تاریخ تحویل معتبر نیست." : isValidISODate(startDate) && deliveryDate < startDate ? "تاریخ تحویل نمی‌تواند قبل از تاریخ شروع باشد." : undefined;
    return { amount: amountError, deliveryDate: deliveryError, deliverables: !deliverables.trim() ? "خروجی مورد انتظار را وارد کنید." : undefined, reason: reason.length > 1000 ? "توضیحات تغییر نباید بیشتر از ۱۰۰۰ نویسه باشد." : undefined };
  }
  const errors: Partial<ReturnType<typeof validate>> = submitted ? validate() : {};

  const [busy,setBusy]=useState(false);
  const lock=useRef(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(lock.current)return;
    setSubmitted(true);
    if (Object.values(validate()).some(Boolean)) return;
    const terms = { amount: Number(normalizeAmount(amount)), deliveryDate, deliverables: deliverables.trim() };
    if (Object.keys(terms).every(key => terms[key as keyof AgreementChangeTerms] === original[key as keyof AgreementChangeTerms])) { showToast({tone:"error",title:"حداقل یکی از شرایط توافق را تغییر دهید."}); return; }
    lock.current=true;setBusy(true);
    try { await onSubmit(terms, reason.trim()); }
    catch(e) { showToast({tone:"error",title:e instanceof Error?e.message:"ثبت درخواست انجام نشد. لطفاً دوباره تلاش کنید."}); }
    finally {lock.current=false;setBusy(false);}
  }

  return <Dialog showCloseButton={false} isOpen title="درخواست تغییر شرایط توافق" onClose={onClose} isDismissible={!busy}>
    <form noValidate dir="rtl" className="flex flex-col gap-4" onSubmit={submit}>
      <div className="text-label leading-7 text-text-secondary">شرایط پیشنهادی را وارد کنید. تا زمان تأیید تغییرات، شرایط فعلی توافق برقرار می‌ماند.</div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <AdFormField
          label="مبلغ توافق (تومان)"
          type="number"
          inputMode="numeric"
          min={0}
          step={TOMAN_STEP}
          value={amount}
          onChange={setAmount}
          error={errors.amount}
          required
        />
        <AdFormField label="تاریخ تحویل" type="date" value={deliveryDate} onChange={setDeliveryDate} error={errors.deliveryDate} />
      </div>
      {errors.deliverables && <p role="alert" className="text-caption text-error">خروجی‌های قرارداد از سرور دریافت نشده‌اند؛ ابتدا قرارداد را دوباره بررسی کنید.</p>}
      <AdFormField label="توضیحات تغییر (اختیاری)" type="textarea" rows={3} maxLength={1000} value={reason} onChange={setReason} error={errors.reason} />
      <div className="flex gap-3"><Button variant="secondary" className="flex-1" disabled={busy} onClick={onClose}>انصراف</Button><Button type="submit" className="flex-1" disabled={busy} loading={busy}>{previous ? "ذخیره تغییرات" : "ثبت درخواست تغییر"}</Button></div>
    </form>
  </Dialog>;
}
