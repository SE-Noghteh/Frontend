import { ArrowLeftRight, FileText } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { Button } from "@/components/ui/Button";
import { SectionCard } from "@/components/ui/SectionCard";
import { StepTimeline } from "@/components/ui/StepTimeline";
import { StatusChip } from "@/components/ui/StatusChip";
import { Notice } from "@/components/ui/Notice";
import { formatToman } from "@/utils/formatToman";
import { amounts, childName, contractAmount, financeDate, heldAmount, isInternship, moneyTimeline, paymentModeLabel, releasedAmount, statusLabel } from "./parentFinanceView";
import type { FinanceRow } from "@/types/Parent/finance";
import type { ParentChild } from "@/services/Parent/dashboardApi";
import type { ReactNode } from "react";

const money = (value: unknown) => amounts(value) === undefined ? undefined : formatToman(value as number);
function SummaryRow({ label, value }: { label: string; value?: ReactNode }) {
  if (value === undefined || value === null || value === "") return null;
  return <div className="flex items-start justify-between gap-4 py-2.5 text-label"><dt className="text-text-secondary">{label}</dt><dd className="min-w-0 break-words text-end font-semibold">{value}</dd></div>;
}
function DateRow({ label, value }: { label: string; value?: string }) { return <SummaryRow label={label} value={financeDate(value)}/>; }
export function ParentFinanceDetail({ row, child, backHref, onBack }: { row: FinanceRow; child?: ParentChild; backHref: string; onBack: () => void }) {
  const c = row.contract, a = c.agreement, part = row.installment, s = c.settlement;
  const steps = moneyTimeline(row);
  const heading = row.transaction ? (row.transaction.type === "withdrawal" ? "جزئیات برداشت" : "جزئیات واریز") : row.filter === "simulated" ? "جزئیات پرداخت آزمایشی" : row.kind === "release" ? "جزئیات آزادسازی" : row.kind === "installment" ? "جزئیات قسط" : row.kind === "held" ? "جزئیات امانت" : row.kind === "shortfall" ? "جزئیات تأمین اعتبار" : row.kind === "settlement" ? "جزئیات تسویه" : "جزئیات پرداخت";
  return <div className="flex min-w-0 flex-col gap-5">
    <PageHeader breadcrumb={[{label:"مالی", to:backHref},{label:heading}]} title={heading} subtitle={a.title + " · " + childName(child)}
      action={<Button color="green" variant="text" onClick={onBack}>بازگشت به مالی</Button>}/>
    {c.incomplete && <Notice tone="warning">بخشی از اطلاعات این قرارداد در دسترس نبود. فقط داده‌های دریافت‌شده نمایش داده می‌شوند.</Notice>}
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
      <SectionCard title="خلاصه مالی" icon={<FileText size={17}/>}>
        <div className="mb-3"><StatusChip tone={row.tone}>{row.status}</StatusChip></div>
        <dl className="divide-y divide-border-soft">
          <SummaryRow label="فرزند" value={childName(child)}/>
          <SummaryRow label="همکاری" value={a.title}/>
          <SummaryRow label="نوع همکاری" value={isInternship(c) ? "کارآموزی" : a.opportunity_type === "work" ? "کاری" : undefined}/>
          <SummaryRow label="مبلغ قرارداد" value={money(contractAmount(c))}/>
          <SummaryRow label="وضعیت قرارداد" value={statusLabel(a.status)}/>
          <SummaryRow label="وضعیت پرداخت قرارداد" value={a.payment_status ? statusLabel(a.payment_status) : undefined}/>
          {row.transaction && <><SummaryRow label="نوع تراکنش" value={row.transaction.type === "withdrawal" ? "برداشت" : "واریز"}/><DateRow label="تاریخ ثبت" value={row.transaction.created_at}/><DateRow label="تاریخ تسویه" value={row.transaction.settled_at}/></>}
          {row.kind==="simulated" && <><DateRow label="تاریخ ایجاد قرارداد" value={a.created_at}/><DateRow label="آخرین به‌روزرسانی قرارداد" value={a.updated_at}/></>}
          {row.release && <><SummaryRow label="مرحله تحویل" value={row.release.version.toLocaleString("fa-IR")}/><DateRow label="تاریخ تأیید مرحله" value={row.release.approved_at}/></>}
          {part && <>
            <SummaryRow label="شماره قسط" value={Number.isSafeInteger(part.number) ? part.number.toLocaleString("fa-IR") : undefined}/>
            <SummaryRow label="وضعیت تأمین" value={part.funding_status ? statusLabel(part.funding_status) : undefined}/>
            <SummaryRow label="وضعیت پرداخت" value={part.payout_status ? statusLabel(part.payout_status) : undefined}/>
            <DateRow label="موعد تأمین" value={part.due_at}/><DateRow label="تاریخ تأمین" value={part.funded_at}/>
            <DateRow label="موعد پرداخت" value={part.payout_due_at}/><DateRow label="تاریخ ثبت پرداخت" value={part.paid_out_at}/>
            <SummaryRow label="مرجع پرداخت" value={part.payout_reference ? <bdi>{part.payout_reference}</bdi> : undefined}/>
          </>}
          {row.kind==="held" && <DateRow label="تاریخ تأمین اعتبار" value={a.funded_at}/>}
          {(row.kind==="shortfall" || row.kind==="funding") && <DateRow label="مهلت پرداخت" value={a.payment_deadline}/>}
          {row.kind==="settlement" && s && <>
            <SummaryRow label="وضعیت تسویه" value={statusLabel(s.status)}/>
            <DateRow label="تاریخ ثبت تسویه" value={s.recorded_at}/>
            <SummaryRow label="مرجع تسویه" value={s.reference ? <bdi>{s.reference}</bdi> : undefined}/>
          </>}
        </dl>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border-soft pt-4"><span className="text-label font-bold">{row.kind==="simulated" ? "مبلغ قرارداد" : "مبلغ "+row.label}</span><strong className="text-card-title text-green-2">{money(row.amount) ?? "نامشخص"}</strong></div>
        {row.transaction && <p className="mt-3 text-caption leading-6 text-text-secondary">این وضعیت از داده ثبت‌شده در سرویس مالی است و تأیید انتقال بانکی واقعی محسوب نمی‌شود.</p>}
        {row.filter==="simulated" && <p className="mt-3 text-caption leading-6 text-text-secondary">این رکورد آزمایشی است و مبلغ آن به مجموع پرداخت‌های واقعی اضافه نمی‌شود.</p>}
      </SectionCard>
      <SectionCard title="مسیر مبلغ" icon={<ArrowLeftRight size={17}/>}>
        {steps.length ? <StepTimeline steps={steps}/> : <p className="text-label text-text-secondary">زمان‌بندی بیشتری برای این رکورد ثبت نشده است.</p>}
      </SectionCard>
    </div>
    <SectionCard title="اطلاعات مالی قرارداد">
      <dl className="grid gap-x-8 md:grid-cols-2">
        <SummaryRow label="مبلغ فعلی در امانت" value={money(heldAmount(c))}/>
        {c.statement && <>
          <SummaryRow label="مبلغ تأمین‌شده" value={money(c.statement.funded_toman)}/>
          <SummaryRow label="مبلغ تأییدشده" value={money(c.statement.approved_amount_toman)}/>
          <SummaryRow label="مبلغ عودت داده‌شده" value={money(c.statement.refunded_toman)}/>
          <SummaryRow label="کسری تأمین اعتبار" value={money(c.statement.remaining_to_fund_toman)}/>
          <SummaryRow label="وضعیت تأمین مالی" value={c.statement.funding_status ? statusLabel(c.statement.funding_status) : undefined}/>
          <SummaryRow label="وضعیت تسویه مالی" value={c.statement.settlement_status ? statusLabel(c.statement.settlement_status) : undefined}/>
        </>}
        {!isInternship(c) && <SummaryRow label="جمع آزادشده همکاری" value={money(releasedAmount(c))}/>}
        {c.schedule && row.kind!=="simulated" && <>
          <SummaryRow label="شیوه پرداخت کمک‌هزینه" value={paymentModeLabel(c.schedule.mode)}/>
          <SummaryRow label="کل کمک‌هزینه" value={money(c.schedule.total_toman)}/>
          <SummaryRow label="مبلغ تأمین‌شده کارآموزی" value={money(c.schedule.funded_toman)}/>
          <SummaryRow label="مبلغ پرداخت‌شده کارآموزی" value={money(c.schedule.paid_out_toman)}/>
        </>}
        {row.kind!=="simulated" && <>
          {s?.status && <SummaryRow label="وضعیت تسویه" value={statusLabel(s.status)}/>}
          {s && <SummaryRow label="سهم کارجو در تسویه" value={money(s.seeker_amount_toman)}/>}
          {s?.reference && <SummaryRow label="مرجع تسویه" value={<bdi>{s.reference}</bdi>}/>}
          <DateRow label="تاریخ ثبت تسویه" value={s?.recorded_at}/>
        </>}
      </dl>
      {row.kind==="release" && !row.release && !!a.work?.deliveries?.length && <div className="mt-4 space-y-2 border-t border-border-soft pt-4">
        <h3 className="text-label font-bold">آزادسازی‌های مرحله‌ای ثبت‌شده</h3>
        {a.work.deliveries.filter(item=>(amounts(item.released_toman)??0)>0).map(item=><div key={item.version} className="flex flex-wrap justify-between gap-2 rounded-lg bg-background-page p-3 text-label"><span>مرحله {item.version.toLocaleString("fa-IR")} {financeDate(item.approved_at) ? " · " + financeDate(item.approved_at) : ""}</span><strong>{money(item.released_toman)}</strong></div>)}
      </div>}
      {row.kind==="release" && <p className="mt-3 text-caption leading-6 text-text-secondary">آزادسازی ثبت‌شده در همکاری به معنی تأیید واریز بانکی یا موجودی قابل برداشت نیست.</p>}
    </SectionCard>
  </div>;
}
