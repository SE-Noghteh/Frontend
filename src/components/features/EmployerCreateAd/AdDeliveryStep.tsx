import { InternshipAdPlan } from "@/features/internship/InternshipAdPlan";
import { formatJalaliDate } from "@/utils/formatToman";
import { CheckCircle2, Layers, Wallet } from "lucide-react";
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
  return <div dir="rtl" className="flex min-w-0 flex-col gap-4">
    <h2 className="text-card-title font-bold">نسخه‌بندی پروژه</h2>
    <p className="text-label leading-7 text-text-secondary">با نسخه‌بندی می‌توانید پروژه را به چند خروجی مشخص تقسیم کنید و هر خروجی را جداگانه بررسی و تأیید کنید. اگر فقط یک خروجی نهایی نیاز دارید، نسخه‌بندی لازم نیست.</p>
    <div className="grid gap-3 rounded-xl border border-border-soft bg-background-page p-3 sm:grid-cols-2 text-label">
      <div>بودجه کل پروژه: <strong>{budget.toLocaleString("fa-IR")} تومان</strong></div>
      <div>مهلت نهایی پروژه: <strong>{formatJalaliDate(form.deliveryDate)}</strong></div>
    </div>
    <DeliveryPlanEditor
      value={form.deliverables}
      onChange={value => updateField("deliverables", value)}
      error={errors.deliverables}
      budget={budget}
      start={form.startDate}
      end={form.deliveryDate}
      showPlainOutput={!form.deliverables.trim() || Boolean(errors.deliverables)}
      versionedPayment={
        <div className="flex flex-col gap-2">
          <strong className="text-label">زمان آزادسازی مبلغ پروژه</strong>
          <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="زمان آزادسازی مبلغ پروژه">
            {(["end", "milestones"] as const).map(mode => {
              const selected = (form.releaseMode ?? "milestones") === mode;
              const Icon = mode === "end" ? Wallet : Layers;
              return <button type="button" key={mode} aria-pressed={selected} onClick={() => updateField("releaseMode", mode)}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-start ${selected ? "border-green-2 bg-green-7 text-green-2" : "border-border-soft bg-white"}`}>
                <Icon size={21} className="shrink-0"/>
                <span className="flex-1">
                  <strong className="block text-label">{mode === "end" ? "پرداخت کامل در پایان" : "پرداخت مرحله‌ای"}</strong>
                  <small className="text-caption text-text-secondary">{mode === "end" ? "پس از تأیید نهایی پروژه" : "پس از تأیید هر نسخه"}</small>
                </span>
                {selected && <CheckCircle2 size={18}/>}
              </button>;
            })}
          </div>
          <p className="text-caption text-text-secondary">در هر دو روش، سهم نسخه‌ها برای محاسبه و داوری مالی تعیین می‌شود.</p>
        </div>
      }
    />
  </div>;
}
