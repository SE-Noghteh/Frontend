import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Clock3, FileText, GraduationCap, RotateCcw } from "lucide-react";
import { getEmployerAgreement } from "@/services/Employer/agreementApi";
import { listDeliveries, type ServerDelivery } from "@/services/Employer/agreementWorkflowApi";
import { getEmployerApplications, applicationToApplicant } from "@/services/Employer/applicationApi";
import { getSeekerAgreement, getWorkflow } from "@/services/Seeker/seekerCollaborationApi";
import { workLabel, workToken } from "@/services/Collaboration/workApi";
import { formatJalaliDate } from "@/utils/formatToman";
import { isNegotiating } from "@/components/features/Agreement/model";

type Role = "employer" | "seeker";
const validId = (id: string) => /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id));
const decisionLabel = (d: ServerDelivery) => d.decision === "approve" ? "تأیید شده" : d.decision === "request_revision" ? "نیازمند اصلاح" : d.decision === "reject" ? "رد شده" : d.decided_at ? "بررسی شده" : "در انتظار بررسی";

/** Read-only execution history. All mutations stay in the existing contract workflow. */
export default function InternshipProgressPage({ role, courseId, contractId }: {role:Role;courseId:string;contractId:string}) {
 const token=workToken(role);
 const valid=validId(courseId)&&validId(contractId)&&!!token;
 const contract=useQuery({queryKey:["internship-progress-contract",role,token,contractId],enabled:valid,retry:false,refetchInterval:10000,queryFn:async()=>{
  const a=role==="employer"?await getEmployerAgreement(Number(contractId)):await getSeekerAgreement(contractId);
  const adId="adId" in a?a.adId:String(a.job_posting_id);
  const kind="opportunityType" in a?a.opportunityType:a.opportunity_type;
  if(adId!==courseId||kind!=="internship")throw new Error("این قرارداد متعلق به این کارآموزی نیست.");
  return {title:a.title,status:a.status};
 }});
 const authorized=valid&&contract.isSuccess;
 const deliveries=useQuery({queryKey:["internship-progress-deliveries",role,token,contractId],enabled:authorized,retry:false,refetchInterval:10000,queryFn:async()=>{
  if(role==="employer")return listDeliveries(contractId);
  const flow=await getWorkflow(contractId,true);
  if(flow.deliveries.error)throw new Error(flow.deliveries.error);
  return flow.deliveries.data??[];
 }});
 const people=useQuery({queryKey:["employer-applications",courseId,token],enabled:authorized&&role==="employer",retry:false,queryFn:()=>getEmployerApplications(Number(courseId))});
 const person=people.data?.find(a=>String(a.contract_id)===contractId);
 const name=role==="seeker"?"روند شخصی من":person?applicationToApplicant(person).name:"کارآموز منتخب";
 const back=`/${role}/internships/${courseId}`;
 const detail=role==="employer"?`/employer/ads/${courseId}/collaboration?source=backend&kind=internship&contractId=${contractId}`:`/seeker/${contract.data&&isNegotiating(contract.data.status)?"agreements":"collabs"}/${contractId}`;
 return <main dir="rtl" className="flex min-w-0 flex-col gap-5 pb-6">
  <Link to={back} className="inline-flex w-fit items-center gap-2 text-label text-blue"><ArrowRight size={17}/> بازگشت به کارآموزی</Link>
  {!valid?<p role="alert">شناسه دوره یا حساب کاربری معتبر نیست.</p>:contract.isPending?<p role="status">در حال دریافت روند کارآموزی…</p>:contract.isError?<section className="rounded-2xl border p-5"><p role="alert">{contract.error.message}</p><button className="mt-3 text-blue underline" onClick={()=>void contract.refetch()}>تلاش مجدد</button></section>:contract.data&&<>
   <header className="flex items-center justify-between gap-4 rounded-[20px] bg-[linear-gradient(112deg,#172a46,#1d3557)] p-6 text-white"><div><p className="text-sm text-white/80">روند اختصاصی کارآموزی</p><h1 className="mt-2 text-xl font-bold">{name}</h1><p className="mt-2">{contract.data.title}</p></div><GraduationCap size={48} strokeWidth={1.4}/></header>
   <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-soft bg-white p-5"><span className="rounded-full bg-background-page px-3 py-1 text-label">{workLabel(contract.data.status)}</span><Link className="rounded-xl border border-blue px-4 py-2 font-bold text-blue" to={detail}>مشاهده قرارداد و عملیات تحویل</Link></section>
   <section className="rounded-2xl border border-border-soft bg-white p-5"><h2 className="mb-4 text-card-title font-bold">تایم‌لاین تحویل‌ها و بررسی‌ها</h2>
    {deliveries.isPending?<p role="status">در حال دریافت تحویل‌ها…</p>:deliveries.isError?<div role="alert"><p>{deliveries.error.message}</p><button className="mt-2 text-blue underline" onClick={()=>void deliveries.refetch()}>تلاش مجدد</button></div>:!deliveries.data?.length?<p className="text-text-secondary">هنوز تحویلی برای این قرارداد ثبت نشده است.</p>:<ol className="space-y-4">{deliveries.data.map((d,i)=>{const Icon=d.decision==="approve"?CheckCircle2:d.decision==="request_revision"?RotateCcw:Clock3;return <li key={d.id} className="flex gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#e6edf5] text-[#1d3557]"><Icon size={19}/></span><article className="min-w-0 flex-1 rounded-xl border border-border-soft p-4"><div className="flex flex-wrap justify-between gap-2"><strong>تحویل {(i+1).toLocaleString("fa-IR")}</strong><span className="text-label text-text-secondary">{decisionLabel(d)}</span></div>{d.created_at&&<p className="mt-1 text-caption text-text-secondary">{formatJalaliDate(d.created_at)}</p>}{d.description&&<p className="mt-2 whitespace-pre-wrap break-words">{d.description}</p>}{d.attachments?.map(a=><p key={a.id} className="mt-2 flex items-center gap-2 text-label"><FileText size={16}/>{a.name}</p>)}{d.comment&&<p className="mt-2 whitespace-pre-wrap text-label">بازخورد: {d.comment}</p>}{d.revision_deadline&&<p className="mt-2 text-caption">مهلت اصلاح: {formatJalaliDate(d.revision_deadline)}</p>}</article></li>})}</ol>}
   </section>
  </>}
 </main>;
}
