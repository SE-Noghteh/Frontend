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
  if(form.kind==="internship") return <InternshipAdPlan form={form} errors={errors} onChange={value=>updateField("deliverables",value)} onPayment={mode=>updateField("internshipReleaseMode",mode)}/>;
  const budget = Number(normalizeDigits(form.budget)) || 0;
  return <div dir="rtl" className="flex min-w-0 flex-col gap-5">
    <h2 className="text-card-title font-bold">نسخه‌بندی پروژه</h2>
    <p className="text-label leading-7 text-text-secondary">با نسخه‌بندی می‌توانید پروژه را به چند خروجی مشخص تقسیم کنید و هر خروجی را جداگانه بررسی و تأیید کنید. اگر فقط یک خروجی نهایی نیاز دارید، نسخه‌بندی لازم نیست.</p>
    <div className="grid gap-3 rounded-xl border border-border-soft bg-background-page p-3 sm:grid-cols-2 text-label">
      <div>بودجه کل پروژه: <strong>{budget.toLocaleString("fa-IR")} تومان</strong></div>
      <div>مهلت نهایی پروژه: <strong>{formatJalaliDate(form.deliveryDate)}</strong></div>
    </div>
    <div className="grid gap-2 sm:grid-cols-2">{(["milestones","end"] as const).map(mode=><button type="button" key={mode} aria-pressed={(form.releaseMode??"milestones")===mode} onClick={()=>updateField("releaseMode",mode)} className={"rounded-xl border p-3 text-start "+((form.releaseMode??"milestones")===mode?"border-green-2 bg-green-7":"border-border-soft bg-white")}><strong>{mode==="end"?"پرداخت کامل در پایان":"پرداخت پس از تأیید هر نسخه"}</strong><p className="text-caption">سهم همه نسخه‌ها برای محاسبه و داوری مشخص می‌شود.</p></button>)}</div>
    <DeliveryPlanEditor value={form.deliverables} onChange={value=>updateField("deliverables",value)} error={errors.deliverables} budget={budget} showPlainOutput={!form.deliverables.trim() || Boolean(errors.deliverables)}/>
  </div>;
}
