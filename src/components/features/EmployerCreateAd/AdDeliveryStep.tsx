import { InternshipAdPlan } from "@/features/internship/InternshipAdPlan";
import { formatJalaliDate } from "@/utils/formatToman";
import { DeliveryPlanEditor } from "@/components/features/Agreement/DeliveryPlanEditor";
import type { CreateAdForm, CreateAdErrors } from "@/types/Employer/createAd";
import { normalizeDigits } from "@/utils/normalizeDigits";

interface Props {
  form: CreateAdForm;
  errors: CreateAdErrors;
  updateField: <K extends keyof CreateAdForm>(key: K, value: CreateAdForm[K]) => void;
}
export function AdDeliveryStep({form, errors, updateField}: Props) {
  if(form.kind==="internship") return <InternshipAdPlan form={form} errors={errors} onChange={value=>updateField("deliverables",value)}/>;
  const budget = Number(normalizeDigits(form.budget)) || 0;
  return <div dir="rtl" className="flex min-w-0 flex-col gap-5">
    <h2 className="text-card-title font-bold">نسخه‌بندی پروژه</h2>
    <p className="text-label leading-7 text-text-secondary">با نسخه‌بندی می‌توانید پروژه را به چند خروجی مشخص تقسیم کنید و هر خروجی را جداگانه بررسی و تأیید کنید. اگر فقط یک خروجی نهایی نیاز دارید، نسخه‌بندی لازم نیست.</p>
    <div className="grid gap-3 rounded-xl border border-border-soft bg-background-page p-3 sm:grid-cols-2 text-label">
      <div>بودجه کل پروژه: <strong>{budget.toLocaleString("fa-IR")} تومان</strong></div>
      <div>مهلت نهایی پروژه: <strong>{formatJalaliDate(form.deliveryDate)}</strong></div>
    </div>
    <DeliveryPlanEditor value={form.deliverables} onChange={value=>updateField("deliverables",value)} error={errors.deliverables} budget={budget} showPlainOutput={!form.deliverables.trim() || Boolean(errors.deliverables)}/>
  </div>;
}
