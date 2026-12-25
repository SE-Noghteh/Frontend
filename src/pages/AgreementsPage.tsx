import { WorkflowHero } from "@/components/features/Agreement/WorkflowHero";
import { useState } from "react";
import { TabPills } from "@/components/ui/TabPills";
import { listWork, workKey, workLabel, workToken } from "@/services/Collaboration/workApi";
import { useLocalWorkflowRevision } from "@/hooks/useLocalAgreementWorkflow";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { FileCheck, ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { getEmployerAgreements } from "@/services/Employer/agreementApi";
import { getEmployerAccessToken } from "@/services/Employer/postingApi";
import { useSeekerCollaborationCards } from "@/hooks/useSeekerCollaboration";
import { isNegotiating, type Role } from "@/components/features/Agreement/model";

type Entry={id:string;title:string;name?:string;status:string;url:string;internship?:boolean};
function AgreementList({role,entries,pending,error,retry}:{role:Role;entries:Entry[];pending:boolean;error:boolean;retry:()=>void}) {
  const [tab,setTab]=useState<"all"|"work"|"internship">("all");
  const work=useQuery({queryKey:workKey(role,"agreements"),queryFn:()=>listWork(role,"agreements"),enabled:!!workToken(role),retry:false,refetchInterval:8000});
  const showWork=tab!=="internship", showInternship=tab!=="work";
  const workItems=showWork?(work.data??[]):[];
  const internshipItems=showInternship?entries:[];
  const loading=(showWork&&work.isPending&&!!workToken(role))||(showInternship&&pending);
  const failed=(showWork&&work.isError)||(showInternship&&error);
  return <main dir="rtl" className="flex min-w-0 flex-col gap-5">
    <PageHeader breadcrumb={[{label:"تنظیم قراردادها"}]} title="تنظیم قراردادها" subtitle="شرایط همکاری را پیش از شروع کار بررسی و نهایی کنید."/>
    <WorkflowHero kind="agreements" role={role}/>
    <TabPills tabs={[{value:"all",label:"همه"},{value:"work",label:"همکاری"},{value:"internship",label:"کارآموزی"}]} value={tab} onChange={setTab} ariaLabel="نوع قرارداد" variant="filter" filterColor={role==="seeker"?"peach":"green"}/>
    {loading&&<p role="status">در حال دریافت قراردادها...</p>}
    {showWork&&work.isError&&<div role="alert" className="rounded-xl border border-border-soft bg-white p-4">دریافت قراردادهای همکاری ناموفق بود. <button className="cursor-pointer font-bold text-blue underline" onClick={()=>void work.refetch()}>تلاش مجدد</button></div>}
    {showInternship&&error&&<div role="alert" className="rounded-xl border border-border-soft bg-white p-4">دریافت قراردادهای کارآموزی ناموفق بود. <button className="cursor-pointer font-bold text-blue underline" onClick={retry}>تلاش مجدد</button></div>}
    {!loading&&!failed&&!workItems.length&&!internshipItems.length&&<div className="rounded-2xl border border-dashed border-border-soft bg-white p-8 text-center text-text-secondary">{tab==="all"?"هنوز قراردادی در حال تنظیم ندارید.":tab==="work"?"هنوز قرارداد همکاری در حال تنظیم ندارید.":"هنوز قرارداد کارآموزی در حال تنظیم ندارید."}</div>}
    <div className="grid gap-4 lg:grid-cols-2">{workItems.map(a=><article key={`work-${a.id}`} className="rounded-2xl border border-border-soft bg-white p-5"><div className="flex justify-between gap-2"><FileCheck className={role==="seeker"?"text-peach-3":"text-green-3"}/><span className="rounded-full bg-background-page px-3 py-1 text-caption">{workLabel(a.status)}</span></div><h2 className="mt-4 font-bold">{a.title}</h2><span className="inline-block rounded-md bg-green-7 px-2 py-1 text-caption text-blue">همکاری</span><Link className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-blue p-3 text-label font-bold text-blue" to={`/${role}/agreements/work/${a.id}`}>بررسی قرارداد <ArrowLeft size={16}/></Link></article>)}{internshipItems.map(e=><article key={`internship-${e.id}`} className="rounded-2xl border border-border-soft bg-white p-5"><div className="flex justify-between gap-2"><FileCheck className={role==="seeker"?"text-peach-3":"text-green-3"}/><span className="rounded-full bg-amber-50 px-3 py-1 text-caption text-amber-800">{e.status==="awaiting_parent_approval"?"منتظر تأیید والد":"در حال تنظیم"}</span></div><h2 className="mt-3 text-card-title font-bold">{e.title}</h2>{e.internship&&<span className="inline-block rounded-md bg-green-7 px-2 py-1 text-caption text-blue">کارآموزی</span>}<p className="mt-1 text-caption text-text-secondary">{e.name}</p><Link className="mt-5 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-blue p-3 text-label font-bold text-blue" to={e.url}>بررسی قرارداد <ArrowLeft size={16}/></Link></article>)}</div>
  </main>;
}
function EmployerList(){useLocalWorkflowRevision();const token=getEmployerAccessToken();const q=useQuery({queryKey:["employer-agreements",token],queryFn:getEmployerAgreements,enabled:!!token,retry:false,refetchInterval:8000});return <AgreementList role="employer" entries={[...(q.data??[]).filter(a=>a.opportunityType==="internship"&&isNegotiating(a.status)&&a.adId).map(a=>({id:a.id,title:a.title,name:a.applicantName,status:a.status,internship:true,url:`/employer/agreements/${encodeURIComponent(a.adId!)}?source=backend&kind=${a.opportunityType??"work"}&contractId=${encodeURIComponent(a.id)}`}))]} pending={q.isPending} error={q.isError} retry={()=>void q.refetch()}/>;}
function SeekerList(){useLocalWorkflowRevision();const q=useSeekerCollaborationCards();return <AgreementList role="seeker" entries={[...(q.data?.data??[]).filter(a=>a.opportunity_type==="internship"&&isNegotiating(a.status)).map(a=>({id:String(a.contract_id),title:a.title,name:a.employer_name,status:a.status,internship:true,url:`/seeker/agreements/${a.contract_id}`}))]} pending={q.isPending} error={q.isError} retry={()=>void q.refetch()}/>;}
export default function AgreementsPage({role}:{role:Role}){return role==="employer"?<EmployerList/>:<SeekerList/>;}
