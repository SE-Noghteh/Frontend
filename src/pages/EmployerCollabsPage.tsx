import DemoCollaborationLink from "@/components/features/Agreement/DemoCollaborationLink";
import { isNegotiating } from "@/components/features/Agreement/model";
import { settlementPreview, previewLabel } from "@/services/Collaboration/settlementPreview";
import { useLocalWorkflowRevision } from "@/hooks/useLocalAgreementWorkflow";
import { readWorkflow, workflowScenario } from "@/services/Employer/agreementWorkflow";
import { useEmployerStore } from "@/store/employer/useEmployerStore";
import { mockEmployerAgreement } from "@/data/mockEmployerAgreements";
import { ArrowLeft, BriefcaseBusiness, Clock3, GraduationCap, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { StatusChip } from "@/components/ui/StatusChip";
import { getEmployerAgreements } from "@/services/Employer/agreementApi";
import { getEmployerAccessToken } from "@/services/Employer/postingApi";
import { formatToman, formatJalaliDate } from "@/utils/formatToman";
import type { AgreementStatus, EmployerAgreement } from "@/types/Agreement/agreement";

const labels: Record<AgreementStatus, string> = {
  awaiting_work_terms: "در انتظار تعیین شرایط همکاری",
  awaiting_work_terms_approval: "در انتظار تأیید شرایط",
  awaiting_work_delivery_plan: "در انتظار برنامه تحویل",
  awaiting_work_delivery_plan_review: "در انتظار بررسی برنامه تحویل",
  awaiting_work_final_approval: "در انتظار تأیید نهایی",
  awaiting_work_funding: "در انتظار تأمین مبلغ",
  awaiting_job_seeker_approval: "منتظر تأیید کارجو", awaiting_parent_approval: "منتظر تأیید والد", awaiting_employer_payment: "منتظر پرداخت", scheduled: "منتظر شروع", in_progress: "در حال انجام", job_seeker_rejected: "رد توسط کارجو", parent_rejected: "رد توسط والد", cancelled_by_employer: "لغو توسط کارفرما", cancelled_by_job_seeker: "لغو توسط کارجو", expired: "منقضی شده", completed: "تمام‌شده", cancelled: "لغو شده",
};
function AgreementCard({ agreement }: { agreement: EmployerAgreement }) {
  const url = agreement.adId?.startsWith("mock-") ? `/employer/ads/${encodeURIComponent(agreement.adId)}/collaboration?flow=1` : `/employer/ads/${encodeURIComponent(agreement.adId ?? "")}/collaboration?source=backend&kind=${agreement.opportunityType??"work"}&contractId=${encodeURIComponent(agreement.id)}`;
  const TypeIcon = agreement.opportunityType === "internship" ? GraduationCap : BriefcaseBusiness;
  const preview=settlementPreview(agreement);
  const label = preview ? previewLabel : agreement.scenario === "delivery-review" ? "در انتظار بررسی تحویل" : agreement.scenario === "revision-progress" ? "در حال اصلاح" : agreement.scenario === "payout" ? "در انتظار تسویه" : agreement.scenario === "dispute-review" ? "در حال بررسی اختلاف" : labels[agreement.status];
  return <article className="rounded-2xl border border-border-soft bg-white p-5 shadow-[0_2px_10px_rgba(38,35,33,0.04)]"><div className="flex items-start justify-between gap-3"><span className="grid size-10 place-items-center rounded-xl bg-green-7 text-green-2" title={agreement.opportunityType === "internship" ? "کارآموزی" : "کاری"}><TypeIcon size={20} aria-hidden="true" /></span><StatusChip tone={preview?"success":agreement.status === "in_progress" ? "info" : agreement.status === "completed" ? "success" : "warning"}>{label}</StatusChip></div><h2 className="mt-4 text-card-title font-bold">{agreement.title}</h2><p className="mt-1 text-label text-text-secondary">{agreement.applicantName}</p><div className="mt-5 grid grid-cols-2 gap-3 border-y border-border-soft py-4 text-caption"><span className="flex items-center gap-2 text-text-secondary"><ShieldCheck size={15} />{formatToman(agreement.amount)}</span><span className="flex items-center gap-2 text-text-secondary"><Clock3 size={15} />تحویل {formatJalaliDate(agreement.deliveryDate)}</span></div><Link to={url} className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-blue px-4 py-2.5 text-label font-bold text-blue hover:bg-green-7">مشاهده همکاری <ArrowLeft size={16} /></Link></article>;
}
export default function EmployerCollabsPage() {
  useLocalWorkflowRevision();
  const ads=useEmployerStore(state=>state.ads);
  const localAgreements = ads.filter(ad=>ad.id.startsWith("mock-")).flatMap(ad=>{const flow=readWorkflow(ad.id); if(!flow)return [];const agreement=mockEmployerAgreement(workflowScenario(flow,"awaiting-jobseeker"));return [{...agreement,id:`mock-agreement-${ad.id}`,adId:ad.id,opportunityType:ad.kind,title:ad.title,applicantName:flow.applicant?.name??agreement.applicantName,amount:flow.internship?.total??ad.budget??agreement.amount,deliveryDate:flow.internship?.endDate??ad.deliveryDate??agreement.deliveryDate,startDate:flow.internship?.startDate??flow.startDate??ad.startDate}];});
  const token = getEmployerAccessToken();
  const query = useQuery({queryKey:["employer-agreements",token],queryFn:getEmployerAgreements,enabled:!!token,retry:false,refetchOnMount:"always",refetchOnWindowFocus:"always",refetchInterval:8000});
  return <main dir="rtl" className="flex min-w-0 flex-col gap-5"><PageHeader breadcrumb={[{label:"همکاری‌ها"}]} title="همکاری‌ها" subtitle="پرداخت‌ها و پیشرفت همکاری‌های تأییدشده را پیگیری کنید." />
    <DemoCollaborationLink role="employer"/>
    {!token ? <p className="text-caption text-text-secondary">برای مشاهده همکاری‌ها وارد حساب کارفرما شوید.</p> : query.isPending ? <p role="status">در حال دریافت توافق‌ها...</p> : query.isError ? <p role="alert" className="text-error text-label">{query.error.message}</p> : !query.data?.length && !localAgreements.length ? <p className="text-caption text-text-secondary">هنوز توافقی ثبت نشده است.</p> : null}
    <div className="grid gap-4 lg:grid-cols-2">{[...(query.data??[]),...localAgreements].filter(a=>!isNegotiating(a.status)).map(agreement => <AgreementCard key={agreement.id} agreement={agreement} />)}</div>
  </main>;
}
