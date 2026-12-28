import { DeliveryPlanSummary } from "@/components/features/Agreement/DeliveryPlanSummary";
import { internshipPerStage } from "@/features/internship/adPlan";
import { serverInternshipModeLabels } from "@/services/Employer/internshipPlan";
import type { ReactNode } from "react";
import { Bell, UserRound, ClipboardList, ArrowLeft } from "lucide-react";
import { SKILL_LEVEL_LABELS, formatWeeklyHours, downloadAttachment } from "@/utils/employerAdFields";
import { formatAdDeadline, normalizeAdDeadline } from "@/utils/employerAdStatus";
import { getTodayISO } from "@/utils/dateValidation";
import { Button } from "@/components/ui/Button";
import { SectionCard } from "@/components/ui/SectionCard";
import type { EmployerAd } from "@/types/Employer/employer";
import type { PostingAttachment } from "@/services/Employer/postingApi";

interface AdOverviewProps {
  ad: EmployerAd; applicantsCount: number; newApplicantsCount: number; onViewApplicants: () => void;
  applicantsAvailable?: boolean;
  managementActions?: ReactNode;
  remoteAttachments?: PostingAttachment[]; onDownloadRemoteAttachment?: (file: PostingAttachment) => void;
}
const formatNumber = (value: number) => value.toLocaleString("fa-IR");
function getRemainingDays(deadline?: string): number | null {
  const iso = normalizeAdDeadline(deadline);
  if (!iso) return null;
  return Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${getTodayISO()}T00:00:00Z`)) / 86400000);
}
export function AdOverview({ ad, applicantsCount, newApplicantsCount, onViewApplicants, applicantsAvailable = ad.source !== "backend", remoteAttachments = [], onDownloadRemoteAttachment, managementActions }: AdOverviewProps) {
  const isInternship = ad.kind === "internship";
  const isBackend = ad.source === "backend";
  const remainingDays = getRemainingDays(ad.deadline);
  const deadlineLabel = remainingDays === null ? "نامشخص" : remainingDays < 0 ? "مهلت به پایان رسیده" : remainingDays === 0 ? "آخرین روز درخواست" : `${formatNumber(remainingDays)} روز مانده`;
  const skills = ad.skills ?? [];
  const dateRows = [
    { label: "مهلت درخواست", value: formatAdDeadline(ad.deadline) },
    ...(!isInternship ? [{ label: "تاریخ شروع همکاری", value: formatAdDeadline(ad.startDate) }] : []),
    { label: isInternship ? "تاریخ شروع دوره" : "مهلت تحویل", value: formatAdDeadline(ad.deliveryDate) },
    ...(isInternship ? [{ label: "مدت دوره", value: ad.internshipDuration ? `${Number(ad.internshipDuration).toLocaleString("fa-IR")} ماه` : "—" }, {label: "ساعت کار هفتگی", value: formatWeeklyHours(ad.weeklyHours)}] : []),
  ];
  const conditionRows = [
    ...(isInternship && ad.hasAllowance && ad.internshipPaymentMode ? [{label:"روش پرداخت کمک‌هزینه",value:internshipPerStage(ad.deliverables??"",!!ad.hasAllowance)?"به ازای هر مرحله":serverInternshipModeLabels[ad.internshipPaymentMode]}] : []),
    {label: isInternship ? "کل کمک‌هزینه" : "بودجه", value: isInternship && ad.hasAllowance === false ? "بدون کمک‌هزینه" : ad.budget != null ? `${formatNumber(Number(ad.budget))} تومان` : "—"},
    {label: "بازه سنی", value: ad.ageRange},
  ];
  return <div dir="rtl" className="grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
    <div className="flex min-w-0 flex-col gap-4">
      <SectionCard title={isInternship ? "شرح کارآموزی" : "شرح کار"}>
        <p className="whitespace-pre-wrap break-words text-label leading-8 text-text-primary">{ad.description || "—"}</p>
        {skills.length > 0 && <div className="mt-5 flex flex-col gap-3">
          <h3 className="text-label font-bold">مهارت‌های موردنیاز</h3>
          {ad.overallSkillLevel && <p className="text-caption text-text-secondary">سطح کلی موردنیاز: {SKILL_LEVEL_LABELS[ad.overallSkillLevel]}</p>}
          <ul className="flex flex-wrap gap-2">{skills.map(skill => <li key={skill} className="rounded-lg bg-green-7 px-3 py-1.5 text-caption text-text-primary">{skill}{ad.skillLevels?.[skill] ? ` (${SKILL_LEVEL_LABELS[ad.skillLevels[skill]!]})` : ""}</li>)}</ul>
        </div>}
      </SectionCard>
      <SectionCard title={isInternship ? "اهداف یادگیری" : "خروجی‌های مورد انتظار"}>
        <DeliveryPlanSummary value={ad.deliverables} format={ad.deliveryFormat} internship={isInternship}/>
      </SectionCard>
      {!isInternship && ((ad.attachments?.length ?? 0) > 0 || remoteAttachments.length > 0) && <SectionCard title="پیوست‌های آگهی"><ul className="flex flex-col gap-2">
        {remoteAttachments.map((file,index) => <li key={`remote-${index}-${file.name}`} className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-border-soft p-3"><span className="min-w-0 break-all text-label">{file.name}</span><Button variant="secondary" size="sm" onClick={() => onDownloadRemoteAttachment?.(file)}>دانلود</Button></li>)}
        {ad.attachments?.map((file,index) => <li key={`${index}-${file.name}`} className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-border-soft p-3"><span className="min-w-0 break-all text-label">{file.name}</span><Button variant="secondary" size="sm" onClick={() => downloadAttachment(file)}>دانلود</Button></li>)}
      </ul></SectionCard>}
      <SectionCard title="زمان و شرایط"><div className="grid min-w-0 grid-cols-1 gap-5 md:grid-cols-2">{[dateRows,conditionRows].map((rows,index) => <dl key={index} className="flex min-w-0 flex-col gap-3">{rows.map(({label,value}) => <div key={label} className="grid min-w-0 grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-3 text-caption"><dt className="break-words text-text-secondary">{label}</dt><dd className="min-w-0 break-words font-medium text-text-primary">{value || "—"}</dd></div>)}</dl>)}</div></SectionCard>
    </div>
    <div className="flex min-w-0 flex-col gap-3">
      <aside className="min-w-0 rounded-2xl border border-border-soft bg-white p-4 shadow-[0_3px_14px_#1d35570a] xl:sticky xl:top-4">
        <div className="mb-4 flex items-center gap-2.5 border-b border-border-soft pb-3 font-bold text-blue"><span className="grid size-9 place-items-center rounded-xl bg-green-8 text-green-2"><ClipboardList size={19}/></span>مدیریت آگهی</div>
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-green-8 p-3">
          <div className="flex items-center justify-center gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-green-7"><Bell size={20} className="text-blue"/></span><div className="flex flex-col gap-1"><strong className="text-2xl font-bold">{!applicantsAvailable ? "—" : formatNumber(newApplicantsCount)}</strong><span className="text-caption text-text-secondary">{isBackend ? "در انتظار تصمیم" : "جدید"}</span></div></div>
          <div className="flex items-center justify-center gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-green-7"><UserRound size={20} className="text-blue"/></span><div className="flex flex-col gap-1"><strong className="text-2xl font-bold">{!applicantsAvailable ? "—" : formatNumber(applicantsCount)}</strong><span className="text-caption text-text-secondary">درخواست</span></div></div>
        </div>
        {isBackend && !applicantsAvailable && <p className="mt-3 text-caption text-text-secondary">تعداد متقاضیان هنوز دریافت نشده است.</p>}
        <div className="my-5 border-t border-border-soft"/>
        <div className="mb-5"><div className="flex flex-wrap items-center justify-between gap-2 text-caption"><span className="text-text-secondary">مهلت درخواست</span><strong className="text-blue">{deadlineLabel}</strong></div></div>
        <button type="button" onClick={onViewApplicants} className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl bg-blue px-4 py-3 text-label font-bold text-white transition hover:opacity-90"><span>مشاهده متقاضیان</span><ArrowLeft size={18}/></button>
        {managementActions && <div className="mt-4 border-t border-border-soft pt-3">{managementActions}</div>}
      </aside>
    </div>
  </div>;
}
