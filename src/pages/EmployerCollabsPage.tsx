import { ArrowLeft, BriefcaseBusiness, Clock3, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { StatusChip } from "@/components/ui/StatusChip";
import { mockEmployerAgreement } from "@/data/mockEmployerAgreements";
import { formatToman } from "@/utils/formatToman";

const agreements = [mockEmployerAgreement("awaiting-jobseeker"), mockEmployerAgreement("awaiting-parent"), mockEmployerAgreement("payment"), mockEmployerAgreement("in-progress")];

/** Employer collaboration index; it stays mock-backed until the API exposes applicant identity and all workspace states. */
export default function EmployerCollabsPage() {
  return <main dir="rtl" className="flex min-w-0 flex-col gap-5"><PageHeader breadcrumb={[{ label: "همکاری‌ها" }]} title="همکاری‌ها" subtitle="توافق‌ها، پرداخت‌ها و پیشرفت همکاری‌ها را در یک‌جا پیگیری کنید." />
    <div className="grid gap-4 lg:grid-cols-2">{agreements.map((agreement) => <article key={agreement.scenario} className="rounded-2xl border border-border-soft bg-white p-5 shadow-[0_2px_10px_rgba(38,35,33,0.04)]"><div className="flex items-start justify-between gap-3"><span className="grid size-10 place-items-center rounded-xl bg-ocean-8 text-ocean-3"><BriefcaseBusiness size={20} /></span><StatusChip tone={agreement.scenario === "in-progress" ? "info" : "warning"}>{agreement.scenario === "in-progress" ? "در حال انجام" : agreement.scenario === "payment" ? "منتظر پرداخت" : "در توافق"}</StatusChip></div><h2 className="mt-4 text-card-title font-bold">{agreement.title}</h2><p className="mt-1 text-label text-text-secondary">همکاری با {agreement.applicantName}</p><div className="mt-5 grid grid-cols-2 gap-3 border-y border-border-soft py-4 text-caption"><span className="flex items-center gap-2 text-text-secondary"><ShieldCheck size={15} />{formatToman(agreement.amount)}</span><span className="flex items-center gap-2 text-text-secondary"><Clock3 size={15} />تحویل {agreement.deliveryDate}</span></div><Link to={`/employer/ads/${agreement.adId}/collaboration?scenario=${agreement.scenario}`} className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-blue px-4 py-2.5 text-label font-bold text-blue hover:bg-green-7">مشاهده همکاری <ArrowLeft size={16} /></Link></article>)}</div>
  </main>;
}
