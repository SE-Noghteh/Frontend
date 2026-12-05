import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { AdFormField } from "@/components/features/EmployerCreateAd/AdFormField";
import { Notice } from "@/components/ui/Notice";
import type { EmployerAgreement } from "@/types/Agreement/agreement";
import type { AgreementChangeRequest, AgreementChangeTerms } from "@/services/Employer/agreementChangeRequests";
import { tehranDay } from "@/services/Employer/internshipPlan";
import { isValidISODate, toISODate } from "@/utils/dateValidation";
import { jalaliToDate } from "@/utils/jalali";

function normalizeAgreementDate(value?: string): string {
  if (!value) return "";
  const iso = value.slice(0, 10);
  if (isValidISODate(iso)) return iso;
  if (/^14\d{2}\/\d{2}\/\d{2}$/.test(value)) {
    const [year, month, day] = value.split("/").map(Number);
    return toISODate(jalaliToDate({ year, month, day }));
  }
  return "";
}

function agreementChangeDefaults(agreement: EmployerAgreement): AgreementChangeTerms {
  return { amount: agreement.amount, startDate: normalizeAgreementDate(agreement.startDate), deliveryDate: normalizeAgreementDate(agreement.deliveryDate), deliverables: agreement.deliverables === "—" ? "" : agreement.deliverables };
}

const normalizeAmount = (value: string) => value.replace(/[۰-۹]/g, char => String(char.charCodeAt(0) - 1776)).replace(/[٠-٩]/g, char => String(char.charCodeAt(0) - 1632)).replace(/[٬,\s]/g, "");

interface Props {
  agreement: EmployerAgreement;
  previous: AgreementChangeRequest | null;
  earlyStart?: boolean;
  onClose: () => void;
  onSubmit: (terms: AgreementChangeTerms, reason: string) => void;
}

// Mounted only while open, so a new request starts from the current active terms.
export function AgreementChangeTermsDialog({ agreement, previous, earlyStart = false, onClose, onSubmit }: Props) {
  const original = agreementChangeDefaults(agreement);
  const initial = earlyStart ? {...original,startDate:tehranDay()} : previous?.terms ?? original;
  const [amount, setAmount] = useState(String(initial.amount));
  const [startDate, setStartDate] = useState(initial.startDate);
  const [deliveryDate, setDeliveryDate] = useState(initial.deliveryDate);
  const [deliverables, setDeliverables] = useState(initial.deliverables);
  const [reason, setReason] = useState(earlyStart ? "پیشنهاد شروع زودتر همکاری" : previous?.reason ?? "");
  const [error, setError] = useState("");

  const [submitted, setSubmitted] = useState(false);
  function validate() {
    const normalized = normalizeAmount(amount);
    const nextAmount = Number(normalized);
    const min = agreement.amount === 0 ? 0 : 1;
    const amountError = earlyStart ? undefined : !normalized ? "مبلغ توافق را وارد کنید." : !/^\d+$/.test(normalized) || !Number.isSafeInteger(nextAmount) || nextAmount < min ? (min === 0 ? "مبلغ باید عدد صحیح و نامنفی باشد." : "مبلغ باید عدد صحیح و بزرگ‌تر از صفر باشد.") : undefined;
    const startError = !startDate ? "تاریخ شروع را انتخاب کنید." : !isValidISODate(startDate) ? "تاریخ شروع معتبر نیست." : earlyStart && (startDate < tehranDay() || startDate >= original.startDate) ? "تاریخ پیشنهادی باید از امروز تا پیش از تاریخ شروع فعلی باشد." : earlyStart && (!isValidISODate(deliveryDate) || deliveryDate <= startDate) ? "تاریخ شروع باید قبل از تاریخ تحویل فعلی باشد. در صورت نیاز، از فرم تغییر شرایط توافق استفاده کنید." : undefined;
    const deliveryError = earlyStart ? undefined : !deliveryDate ? "تاریخ تحویل را انتخاب کنید." : !isValidISODate(deliveryDate) ? "تاریخ تحویل معتبر نیست." : isValidISODate(startDate) && deliveryDate <= startDate ? "تاریخ تحویل باید بعد از تاریخ شروع باشد." : undefined;
    return { amount: amountError, startDate: startError, deliveryDate: deliveryError, deliverables: !earlyStart && !deliverables.trim() ? "خروجی مورد انتظار را وارد کنید." : undefined, reason: reason.length > 1000 ? "توضیحات تغییر نباید بیشتر از ۱۰۰۰ نویسه باشد." : undefined };
  }
  const errors = submitted ? validate() : {};

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    setError("");
    if (Object.values(validate()).some(Boolean)) return;
    const terms = { amount: earlyStart ? original.amount : Number(normalizeAmount(amount)), startDate, deliveryDate, deliverables: deliverables.trim() };
    if (Object.keys(terms).every(key => terms[key as keyof AgreementChangeTerms] === original[key as keyof AgreementChangeTerms])) { setError("حداقل یکی از شرایط توافق را تغییر دهید."); return; }
    try { onSubmit(terms, reason.trim()); }
    catch { setError("ثبت درخواست انجام نشد. لطفاً دوباره تلاش کنید."); }
  }

  return <Dialog isOpen title={earlyStart?"درخواست شروع زودتر":"درخواست تغییر شرایط توافق"} onClose={onClose}>
    <form noValidate dir="rtl" className="flex flex-col gap-4" onSubmit={submit}>
      <div className="text-label leading-7 text-text-secondary">شرایط پیشنهادی را وارد کنید. تا زمان تأیید تغییرات، شرایط فعلی توافق برقرار می‌ماند.</div>
      {!earlyStart && (
        <AdFormField
          label="مبلغ توافق (تومان)"
          type="number"
          inputMode="numeric"
          min={agreement.amount === 0 ? 0 : 1}
          step={1}
          value={amount}
          onChange={setAmount}
          error={errors.amount}
          required
        />
      )}
      <div className={earlyStart ? "grid gap-4" : "grid grid-cols-2 gap-4"}>
        <AdFormField label="تاریخ شروع" type="date" value={startDate} onChange={setStartDate} error={errors.startDate} />
        {!earlyStart && <AdFormField label="تاریخ تحویل" type="date" value={deliveryDate} onChange={setDeliveryDate} error={errors.deliveryDate} />}
      </div>
      {!earlyStart && <AdFormField label="خروجی‌های مورد انتظار" type="textarea" rows={2} value={deliverables} onChange={setDeliverables} error={errors.deliverables} required />}
      <AdFormField label="توضیحات تغییر (اختیاری)" type="textarea" rows={3} maxLength={1000} value={reason} onChange={setReason} error={errors.reason} />
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex gap-3"><Button variant="secondary" className="flex-1" onClick={onClose}>انصراف</Button><Button type="submit" className="flex-1">ثبت درخواست تغییر</Button></div>
    </form>
  </Dialog>;
}
