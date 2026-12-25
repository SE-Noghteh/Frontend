import RealWorkList from "@/components/features/Agreement/RealWorkList";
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
  return <main dir="rtl" className="flex min-w-0 flex-col gap-5">
    <PageHeader breadcrumb={[{label:"تنظیم قراردادها"}]} title="تنظیم قراردادها" subtitle="شرایط همکاری را پیش از شروع کار بررسی و نهایی کنید."/>
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-blue p-5 text-white"><div className="flex gap-3 items-center"><span className="grid size-12 place-items-center rounded-xl bg-white/15"><FileCheck size={26}/></span><div><h2 className="font-bold">شرایط روشن، همکاری مطمئن</h2><p className="mt-1 text-caption text-white/80">زمان و مبلغ، برنامه تحویل و تأیید نهایی</p></div></div></div>
    <h2 className="font-bold">قراردادهای کاری</h2><RealWorkList role={role} phase="agreements"/><h2 className="font-bold">قراردادهای کارآموزی</h2>
    {pending&&<p role="status">در حال دریافت قراردادها...</p>}{error&&<div role="alert" className="rounded-xl border border-border-soft bg-white p-4">دریافت قراردادها ناموفق بود. <button className="cursor-pointer font-bold text-blue underline" onClick={retry}>تلاش مجدد</button></div>}
    {!pending&&!error&&!entries.length&&<div className="rounded-2xl border border-dashed border-border-soft bg-white p-8 text-center text-text-secondary">هنوز قرارداد کارآموزی در حال تنظیم ندارید.</div>}
    <div className="grid gap-4 lg:grid-cols-2">{entries.map(e=><article key={e.id} className="rounded-2xl border border-border-soft bg-white p-5"><div className="flex justify-between gap-2"><FileCheck className={role==="seeker"?"text-peach-3":"text-green-3"}/><span className="rounded-full bg-amber-50 px-3 py-1 text-caption text-amber-800">{e.status==="awaiting_parent_approval"?"منتظر تأیید والد":"در حال تنظیم"}</span></div><h2 className="mt-3 text-card-title font-bold">{e.title}</h2>{e.internship&&<span className="inline-block rounded-md bg-green-7 px-2 py-1 text-caption text-blue">کارآموزی</span>}<p className="mt-1 text-caption text-text-secondary">{e.name}</p><Link className="mt-5 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-blue p-3 text-label font-bold text-blue" to={e.url}>بررسی قرارداد <ArrowLeft size={16}/></Link></article>)}</div>
  </main>;
}
function EmployerList(){useLocalWorkflowRevision();const token=getEmployerAccessToken();const q=useQuery({queryKey:["employer-agreements",token],queryFn:getEmployerAgreements,enabled:!!token,retry:false,refetchInterval:8000});return <AgreementList role="employer" entries={[...(q.data??[]).filter(a=>a.opportunityType==="internship"&&isNegotiating(a.status)&&a.adId).map(a=>({id:a.id,title:a.title,name:a.applicantName,status:a.status,internship:true,url:`/employer/agreements/${encodeURIComponent(a.adId!)}?source=backend&kind=${a.opportunityType??"work"}&contractId=${encodeURIComponent(a.id)}`}))]} pending={q.isPending} error={q.isError} retry={()=>void q.refetch()}/>;}
function SeekerList(){useLocalWorkflowRevision();const q=useSeekerCollaborationCards();return <AgreementList role="seeker" entries={[...(q.data?.data??[]).filter(a=>a.opportunity_type==="internship"&&isNegotiating(a.status)).map(a=>({id:String(a.contract_id),title:a.title,name:a.employer_name,status:a.status,internship:true,url:`/seeker/agreements/${a.contract_id}`}))]} pending={q.isPending} error={q.isError} retry={()=>void q.refetch()}/>;}
export default function AgreementsPage({role}:{role:Role}){return role==="employer"?<EmployerList/>:<SeekerList/>;}
