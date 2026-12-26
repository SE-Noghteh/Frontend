import DemoCollaborationLink from "@/components/features/Agreement/DemoCollaborationLink";
import { isNegotiating } from "@/components/features/Agreement/model";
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
import { isFinishedCollaboration, isRequestPhase } from "@/services/Seeker/seekerRequestLifecycle";
import { seekerApiError } from "@/services/Seeker/seekerCollaborationApi";
import { toPersianDigits } from "@/utils/toPersianDigits";
type Tab="active"|"finished";
const tabs:{value:Tab;label:string}[]=[{value:"active",label:"همکاری‌های فعال"},{value:"finished",label:"همکاری‌های پایان‌یافته"}];
export default function SeekerCollabsPage() {
  const [tab,setTab]=useState<Tab>("active"); const query=useSeekerCollaborationCards();
  const all=(query.data?.data??[]).filter(a=>!isRequestPhase(a.status)&&!isNegotiating(a.status));
  const active=all.filter(a=>!isFinishedCollaboration(a));
  const collabs=tab==="active"?active:all.filter(isFinishedCollaboration);
  return <div className="flex flex-col gap-4 lg:gap-5">
    <PageHeader breadcrumb={[{label:"همکاری‌ها",to:"/seeker/collabs"},{label:"فهرست"}]} title="همکاری‌ها" subtitle={query.data?`${toPersianDigits(active.length)} همکاری فعال · ${toPersianDigits(collabs.length)} همکاری در این دسته`:undefined}/>
    <DemoCollaborationLink role="seeker"/>
    <SectionCard><p className="text-label leading-7 text-text-secondary">همکاری‌ها بعد از تأیید شرایط توسط شما در این بخش نمایش داده می‌شوند. برای بررسی درخواست‌های جدید به <ButtonLink to="/seeker/agreements" variant="text" size="sm">تنظیم قراردادها</ButtonLink> بروید.</p></SectionCard>
    <TabPills tabs={tabs} value={tab} onChange={setTab} ariaLabel="وضعیت همکاری‌ها"/>
    {query.isPending?<SectionCard>در حال دریافت همکاری‌ها...</SectionCard>:null}
    {query.isError?<SectionCard><p role="alert" className="text-error">{seekerApiError(query.error)}</p><Button variant="secondary" onClick={()=>void query.refetch()}>تلاش مجدد</Button></SectionCard>:null}
    {query.isSuccess&&!collabs.length?<SectionCard>همکاری‌ای در این دسته ثبت نشده است.</SectionCard>:null}
    <ul className="flex flex-col gap-3">{collabs.map(a=>{const view=agreementView(a,!!a.settlementPreview);const p=a.progress;const progress=p&&Number.isInteger(p.total_steps)&&p.total_steps>0&&Number.isInteger(p.completed_steps)&&p.completed_steps>=0&&p.completed_steps<=p.total_steps?p:undefined;return <li key={a.contract_id}><article className="rounded-2xl border border-border-soft bg-white p-4 shadow-[0_2px_10px_rgba(38,35,33,0.04)] md:px-5"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="text-body leading-7 font-bold text-text-primary md:text-card-title">{a.title}</h3><p className="mt-0.5 text-caption text-text-secondary">{a.employer_name||"—"} · تحویل {formatJalaliDate(a.delivery_deadline??"")}</p><AdKindTag kind={a.opportunity_type==="internship"?"internship":"work"}/></div><StatusChip tone={a.pendingParentChange?"warning":view.tone} className="max-w-[60%] whitespace-normal leading-5">{a.status==="parent_rejected"?"تأییدنشده توسط والد":a.pendingParentChange?"در انتظار تأیید والد برای تغییر شرایط":view.label}</StatusChip></div>{progress&&<div className="mt-3 flex flex-col gap-1"><span className="text-caption text-text-secondary">{toPersianDigits(progress.completed_steps)} از {toPersianDigits(progress.total_steps)} مرحله تکمیل‌شده</span><progress className="h-2 w-full accent-ocean-3" max={progress.total_steps} value={progress.completed_steps}/></div>}<div className="mt-3 flex justify-end"><ButtonLink to={`/seeker/collabs/${a.contract_id}`} variant="secondary" size="sm" className="min-w-28">مشاهده</ButtonLink></div></article></li>;})}</ul>
  </div>;
}
