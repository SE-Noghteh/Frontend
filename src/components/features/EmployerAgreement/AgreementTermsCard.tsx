import { FileText, Info } from "lucide-react";
import { SectionCard } from "@/components/ui/SectionCard";
import { StatusChip } from "@/components/ui/StatusChip";
import type { EmployerAgreement } from "@/types/Agreement/agreement";
import { formatToman } from "@/utils/formatToman";

interface AgreementTermsCardProps { agreement: EmployerAgreement; }

export function AgreementTermsCard({ agreement }: AgreementTermsCardProps) {
  const rows = [["مبلغ", formatToman(agreement.amount)], ["تحویل", agreement.deliveryDate], ["خروجی‌ها", agreement.deliverables]];
  return <SectionCard title="شرایط توافق‌شده" icon={<FileText size={15} aria-hidden="true" />}>
    <dl className="flex flex-col gap-3 text-caption">{rows.map(([label, value]) => <div key={label} className="flex items-start justify-between gap-4"><dt className="text-text-secondary">{label}</dt><dd className="text-end font-bold">{value}</dd></div>)}</dl>
    <div className="mt-4 flex items-center gap-2 border-t border-border-soft pt-3"><StatusChip tone="info" icon={<Info size={12} />}>نسخه {agreement.versions.find((item) => item.isCurrent)?.number ?? 1} فعال</StatusChip></div>
  </SectionCard>;
}
