import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { StatusChip } from "@/components/ui/StatusChip";
import { SectionCard } from "@/components/ui/SectionCard";
import { TabPills } from "@/components/ui/TabPills";
import { AdKindTag } from "@/components/features/SeekerAds/AdKindTag";
import { useSeekerCollaborationCards } from "@/hooks/useSeekerCollaboration";
import { formatJalaliDate } from "@/utils/formatToman";
import { agreementView } from "@/services/Seeker/seekerAgreementView";
import { seekerApiError, type CollaborationTab } from "@/services/Seeker/seekerCollaborationApi";
import { toPersianDigits } from "@/utils/toPersianDigits";
const tabs:{value:CollaborationTab;label:string}[]=[{value:"all",label:"همه"},{value:"active",label:"فعال"},{value:"completed",label:"تکمیل‌شده"},{value:"cancelled",label:"لغوشده"}];
export default function SeekerCollabsPage() {
  const [tab,setTab]=useState<CollaborationTab>("all"); const query=useSeekerCollaborationCards(tab); const collabs=query.data?.data??[];
  return <div className="flex flex-col gap-4 lg:gap-5">
    <PageHeader breadcrumb={[{label:"همکاری‌ها",to:"/seeker/collabs"},{label:"فهرست"}]} title="همکاری‌ها" subtitle={query.data?`${toPersianDigits(query.data.active_count)} همکاری فعال · ${toPersianDigits(query.data.total)} همکاری در این دسته`:undefined} action={<Button variant="secondary" onClick={()=>void query.refetch()} loading={query.isFetching}>به‌روزرسانی</Button>}/>
    <TabPills tabs={tabs} value={tab} onChange={setTab} ariaLabel="وضعیت همکاری‌ها"/>
    {query.isPending?<SectionCard>در حال دریافت همکاری‌ها...</SectionCard>:null}
    {query.isError?<SectionCard><p role="alert" className="text-error">{seekerApiError(query.error)}</p><Button variant="secondary" onClick={()=>void query.refetch()}>تلاش مجدد</Button></SectionCard>:null}
    {query.isSuccess&&!collabs.length?<SectionCard>همکاری‌ای در این دسته ثبت نشده است.</SectionCard>:null}
    <ul className="flex flex-col gap-3">{collabs.map(a=>{const view=agreementView(a);const p=a.progress;const progress=p&&Number.isInteger(p.total_steps)&&p.total_steps>0&&Number.isInteger(p.completed_steps)&&p.completed_steps>=0&&p.completed_steps<=p.total_steps?p:undefined;return <li key={a.contract_id}><article className="rounded-2xl border border-border-soft bg-white p-4 shadow-[0_2px_10px_rgba(38,35,33,0.04)] md:px-5"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="text-body leading-7 font-bold text-text-primary md:text-card-title">{a.title}</h3><p className="mt-0.5 text-caption text-text-secondary">{a.employer_name||"—"} · تحویل {formatJalaliDate(a.delivery_deadline??"")}</p><AdKindTag kind={a.opportunity_type==="internship"?"internship":"work"}/></div><StatusChip tone={view.tone}>{view.label}</StatusChip></div>{progress&&<div className="mt-3 flex flex-col gap-1"><span className="text-caption text-text-secondary">{toPersianDigits(progress.completed_steps)} از {toPersianDigits(progress.total_steps)} مرحله تکمیل‌شده</span><progress className="h-2 w-full accent-ocean-3" max={progress.total_steps} value={progress.completed_steps}/></div>}<div className="mt-3 flex justify-end"><ButtonLink to={`/seeker/collabs/${a.contract_id}`} variant="secondary" size="sm" className="min-w-28">مشاهده</ButtonLink></div></article></li>;})}</ul>
  </div>;
}
