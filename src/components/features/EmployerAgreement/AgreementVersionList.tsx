import { History, UserRound } from "lucide-react";
import { SectionCard } from "@/components/ui/SectionCard";
import { StatusChip } from "@/components/ui/StatusChip";
import type { EmployerAgreement } from "@/types/Agreement/agreement";
import { formatToman } from "@/utils/formatToman";

export function AgreementVersionList({ agreement }: { agreement: EmployerAgreement }) {
  return <SectionCard title="تاریخچه نسخه‌ها" icon={<History size={15} aria-hidden="true" />}>
    <div className="flex flex-col gap-3">{agreement.versions.map((version) => <article key={version.id} className="rounded-2xl border border-border-soft p-4"><div className="flex items-start justify-between gap-3"><div><p className="font-bold">نسخه {version.number} · پیشنهاد {version.actor === "employer" ? "شما" : "کارجو"}</p><p className="mt-1 text-caption text-text-secondary">{version.deliveryDate} · {formatToman(version.amount)}</p></div>{version.isCurrent ? <StatusChip tone="info">فعلی</StatusChip> : <StatusChip tone="neutral">قبلی</StatusChip>}</div></article>)}</div>
    <p className="mt-3 flex items-center gap-2 text-caption text-text-secondary"><UserRound size={14} /> هر تغییر مهم، یک نسخه مستقل و قابل‌پیگیری می‌سازد.</p>
  </SectionCard>;
}
