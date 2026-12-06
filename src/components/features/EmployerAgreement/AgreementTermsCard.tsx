import { FilePenLine, FileText, Info } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SectionCard } from "@/components/ui/SectionCard";
import { StatusChip } from "@/components/ui/StatusChip";
import type { EmployerAgreement } from "@/types/Agreement/agreement";
import type { AgreementChangeRequest } from "@/services/Employer/agreementChangeRequests";
import { internshipModeLabels, type InternshipPlan } from "@/services/Employer/internshipPlan";
import { formatToman, formatJalaliDate } from "@/utils/formatToman";

interface AgreementTermsCardProps {
  agreement: EmployerAgreement;
  internship?: InternshipPlan;
  proposalDraft?: boolean;
  changeRequest?: AgreementChangeRequest | null;
  onRequestChange?: () => void;
}

function TermsRows({ rows }: { rows: string[][] }) {
  return <dl dir="rtl" className="flex flex-col gap-3 text-caption">
    {rows.map(([label, value]) => <div key={label} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start gap-3">
      <dt className="min-w-0 text-right text-text-secondary">{label}</dt>
      <dd className="m-0 min-w-0 break-words text-right font-bold" dir="rtl">{value}</dd>
    </div>)}
  </dl>;
}

export function AgreementTermsCard({ agreement, internship, proposalDraft, changeRequest, onRequestChange }: AgreementTermsCardProps) {
  const isInternship=!!internship||agreement.opportunityType==="internship";
  const mode=internship?.mode??(agreement.paymentMode==="funded_monthly"?"upfront-monthly":agreement.paymentMode);
  const rows = [[isInternship?"کمک‌هزینه":"مبلغ", mode==="unpaid"?"بدون کمک‌هزینه":formatToman(agreement.amount)], ...(mode?[["روش پرداخت",internshipModeLabels[mode]]]:[]), ...(isInternship || agreement.paymentStatus === "simulated" ? [] : [["مبلغ در امانت", formatToman(agreement.heldAmount)]]), ...(agreement.startDate ? [["تاریخ شروع", formatJalaliDate(agreement.startDate)]] : []), [isInternship?"پایان دوره":"تحویل", formatJalaliDate(agreement.deliveryDate)], ["خروجی‌ها", agreement.deliverables], ["توضیحات", agreement.description || "—"]];
  return <SectionCard title="شرایط توافق‌شده" icon={<FileText size={15} aria-hidden="true" />}>
    <TermsRows rows={rows} />
    {agreement.versions.length > 0 && <div className="mt-4 flex items-center gap-2 border-t border-border-soft pt-3"><StatusChip tone="info" icon={<Info size={12} />}>نسخه {agreement.versions.find((item) => item.isCurrent)?.number ?? "—"} فعال</StatusChip></div>}
    {changeRequest && <div className="mt-4 flex flex-col gap-3 rounded-lg border border-border-soft bg-background-page p-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-label">شرایط پیشنهادی</b><StatusChip tone="warning">{proposalDraft?"پیش‌نویس پیشنهاد":"در انتظار تأیید"}</StatusChip></div>
      <TermsRows rows={[["مبلغ", formatToman(changeRequest.terms.amount)], ["تحویل", formatJalaliDate(changeRequest.terms.deliveryDate)], ["خروجی‌ها", changeRequest.terms.deliverables], ...(changeRequest.reason ? [["توضیحات", changeRequest.reason]] : [])]} />
    </div>}
    {onRequestChange && <Button variant="secondary" fullWidth className="mt-4" startIcon={<FilePenLine size={15} />} onClick={onRequestChange}>{changeRequest ? "ویرایش درخواست تغییر" : "درخواست تغییر قرارداد"}</Button>}
  </SectionCard>;
}
