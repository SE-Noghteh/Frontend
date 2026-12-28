import { FileText, History } from "lucide-react";
import { SectionCard } from "@/components/ui/SectionCard";
import { StatusChip } from "@/components/ui/StatusChip";
import type { EmployerAgreement } from "@/types/Agreement/agreement";
import { formatJalaliDate, formatToman } from "@/utils/formatToman";

export function AgreementVersionList({ agreement }: { agreement: EmployerAgreement }) {
  return <SectionCard title="تاریخچه نسخه‌ها" icon={<History size={15} aria-hidden="true" />}>
    <div className="flex flex-col gap-2.5">
      {agreement.versions.map(version => <article key={version.id} className={`flex min-w-0 flex-wrap items-start gap-3 rounded-xl border p-3.5 ${version.isCurrent ? "border-green-6 bg-green-8/60" : "border-border-soft bg-white"}`}>
        <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${version.isCurrent ? "bg-green-7 text-green-2" : "bg-background-page text-text-secondary"}`}><FileText size={18} aria-hidden="true" /></span>
        <div className="min-w-[8rem] flex-1">
          <p className="text-label font-bold leading-6">نسخه {version.number.toLocaleString("fa-IR")}{version.actor === "unknown" ? "" : ` · پیشنهاد ${version.actor === "employer" ? "شما" : "کارجو"}`}</p>
          <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-caption leading-6">
            <div className="flex flex-wrap gap-1"><dt className="text-text-secondary">مبلغ:</dt><dd className="font-medium">{formatToman(version.amount)}</dd></div>
            <div className="flex flex-wrap gap-1"><dt className="text-text-secondary">تحویل:</dt><dd className="font-medium">{formatJalaliDate(version.deliveryDate)}</dd></div>
          </dl>
        </div>
        <StatusChip tone={version.isCurrent ? "employer" : "neutral"}>{version.isCurrent ? "نسخه فعلی" : "نسخه قبلی"}</StatusChip>
      </article>)}
    </div>
  </SectionCard>;
}
