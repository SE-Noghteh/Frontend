import { readCourses } from "@/features/internship/storage";
import { needsAgreement, phaseLabel, internshipRoute } from "@/features/internship/model";
import { useLocalWorkflowRevision } from "@/hooks/useLocalAgreementWorkflow";
import { useEmployerStore } from "@/store/employer/useEmployerStore";
import { readWorkflow } from "@/services/Employer/agreementWorkflow";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { FileCheck, ArrowLeft, FlaskConical } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { getEmployerAgreements } from "@/services/Employer/agreementApi";
import { getEmployerAccessToken } from "@/services/Employer/postingApi";
import { useSeekerCollaborationCards } from "@/hooks/useSeekerCollaboration";
import { readDemoDraft } from "@/components/features/Agreement/demoDraftStorage";
import { canCollaborate, isNegotiating, type Role } from "@/components/features/Agreement/model";

type Entry={id:string;title:string;name?:string;status:string;url:string;internship?:boolean};
function previewStatus(role:Role,entry:Entry) {
  if(entry.internship)return entry.status;
  const id=entry.id.startsWith("mock-")?"mock-agreement-"+entry.id:entry.id;
  const draft=readDemoDraft(role,"contract-"+id);
  if(!draft)return entry.status==="awaiting_parent_approval"?"منتظر تأیید والد":"منتظر تأیید کارجو";
  if(draft.cancelled)return "پیش‌نمایش لغو شده";
  if(canCollaborate(draft))return "پیش‌نمایش نهایی شده";
  if(draft.stage===2)return "آزمایشی · در انتظار امضا";
  return draft.turn==="parent"?"آزمایشی · منتظر والد":draft.turn==="employer"?"آزمایشی · منتظر کارفرما":"آزمایشی · منتظر کارجو";
}
function internshipEntries(role:Role):Entry[]{return readCourses(role).flatMap(c=>c.enrollments.filter(needsAgreement).map(e=>({id:"internship:"+e.id,title:c.title,name:role==="employer"?e.name:"قرارداد دوره",status:phaseLabel[e.phase],url:internshipRoute(role,c.id,e),internship:true})));}
function AgreementList({role,entries,pending,error,retry}:{role:Role;entries:Entry[];pending:boolean;error:boolean;retry:()=>void}) {
  return <main dir="rtl" className="flex min-w-0 flex-col gap-5">
    <PageHeader breadcrumb={[{label:"تنظیم قراردادها"}]} title="تنظیم قراردادها" subtitle="شرایط همکاری را پیش از شروع کار بررسی و نهایی کنید."/>
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-blue p-5 text-white"><div className="flex gap-3 items-center"><span className="grid size-12 place-items-center rounded-xl bg-white/15"><FileCheck size={26}/></span><div><h2 className="font-bold">شرایط روشن، همکاری مطمئن</h2><p className="mt-1 text-caption text-white/80">زمان و مبلغ، برنامه تحویل و تأیید نهایی</p></div></div><Link className="flex cursor-pointer items-center gap-2 rounded-xl bg-white px-4 py-3 text-label font-bold text-blue" to={`/${role}/agreements/studio-demo`}><FlaskConical size={17}/> پیش‌نمایش گردش جدید <ArrowLeft size={16}/></Link></div>
    {pending&&<p role="status">در حال دریافت قراردادها...</p>}{error&&<div role="alert" className="rounded-xl border border-border-soft bg-white p-4">دریافت قراردادها ناموفق بود. <button className="cursor-pointer font-bold text-blue underline" onClick={retry}>تلاش مجدد</button></div>}
    {!pending&&!error&&!entries.length&&<div className="rounded-2xl border border-dashed border-border-soft bg-white p-8 text-center text-text-secondary">هنوز قرارداد در حال تنظیم ندارید.</div>}
    <div className="grid gap-4 lg:grid-cols-2">{entries.map(e=><article key={e.id} className="rounded-2xl border border-border-soft bg-white p-5"><div className="flex justify-between gap-2"><FileCheck className={role==="seeker"?"text-peach-3":"text-green-3"}/><span className="rounded-full bg-amber-50 px-3 py-1 text-caption text-amber-800">{previewStatus(role,e)}</span></div><h2 className="mt-3 text-card-title font-bold">{e.title}</h2>{e.internship&&<span className="inline-block rounded-md bg-green-7 px-2 py-1 text-caption text-blue">کارآموزی</span>}<p className="mt-1 text-caption text-text-secondary">{e.name}</p><Link className="mt-5 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-blue p-3 text-label font-bold text-blue" to={e.url}>بررسی قرارداد <ArrowLeft size={16}/></Link></article>)}</div>
  </main>;
}
function EmployerList(){useLocalWorkflowRevision();const ads=useEmployerStore(state=>state.ads);
const demos=ads.filter(a=>a.id.startsWith("mock-")).flatMap(a=>{const f=readWorkflow(a.id);if(!f||!["agreement","parent"].includes(f.phase))return [];return [{id:a.id,title:a.title,name:f.applicant?.name,status:f.phase==="parent"?"awaiting_parent_approval":"awaiting_job_seeker_approval",url:`/employer/agreements/${encodeURIComponent(a.id)}?flow=1`}];});const token=getEmployerAccessToken();const q=useQuery({queryKey:["employer-agreements",token],queryFn:getEmployerAgreements,enabled:!!token,retry:false,refetchInterval:8000});return <AgreementList role="employer" entries={[...internshipEntries("employer"),...demos,...(q.data??[]).filter(a=>isNegotiating(a.status)&&a.adId).map(a=>({id:a.id,title:a.title,name:a.applicantName,status:a.status,url:`/employer/agreements/${encodeURIComponent(a.adId!)}?source=backend&kind=${a.opportunityType??"work"}&contractId=${encodeURIComponent(a.id)}`}))]} pending={q.isPending} error={q.isError} retry={()=>void q.refetch()}/>;}
function SeekerList(){useLocalWorkflowRevision();const q=useSeekerCollaborationCards();return <AgreementList role="seeker" entries={[...internshipEntries("seeker"),...(q.data?.data??[]).filter(a=>isNegotiating(a.status)).map(a=>({id:String(a.contract_id),title:a.title,name:a.employer_name,status:a.status,url:`/seeker/agreements/${a.contract_id}`}))]} pending={q.isPending} error={q.isError} retry={()=>void q.refetch()}/>;}
export default function AgreementsPage({role}:{role:Role}){return role==="employer"?<EmployerList/>:<SeekerList/>;}
