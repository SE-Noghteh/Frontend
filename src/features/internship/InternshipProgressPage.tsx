import { InternshipSectionTabs } from "./InternshipSectionTabs";
import { BackendAgreement } from "@/pages/EmployerCollaborationPreviewPage";
import SeekerCollabDetailPage from "@/pages/SeekerCollabDetailPage";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowRight, GraduationCap, UserRound } from "lucide-react";
import { getEmployerAgreement } from "@/services/Employer/agreementApi";
import { getEmployerApplications, applicationToApplicant } from "@/services/Employer/applicationApi";
import { getSeekerAgreement } from "@/services/Seeker/seekerCollaborationApi";
import { workLabel, workToken } from "@/services/Collaboration/workApi";
import { internshipAgreementUrl, isUnpaidInternship } from "./workspaceRoute";
import { isNegotiating } from "@/components/features/Agreement/model";

type Role = "employer" | "seeker";
const validId = (id: string) => /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id));

/** Internship workspace. All mutations stay in the existing contract workflow. */
export default function InternshipProgressPage({ role, courseId, contractId }: {role:Role;courseId:string;contractId:string}) {
 const token=workToken(role);
 const [tab,setTab]=useState<"progress"|"learn"|"notices">("progress");

 const valid=validId(courseId)&&validId(contractId)&&!!token;
 const contract=useQuery({queryKey:["internship-progress-contract",role,token,contractId],enabled:valid,retry:false,refetchInterval:10000,queryFn:async()=>{
  const a=role==="employer"?await getEmployerAgreement(Number(contractId)).then(x=>({title:x.title,status:x.status,adId:x.adId,kind:x.opportunityType,unpaid:isUnpaidInternship(x.paymentMode,x.amount)})):await getSeekerAgreement(contractId).then(x=>({title:x.title,status:x.status,adId:String(x.job_posting_id),kind:x.opportunity_type,unpaid:isUnpaidInternship(x.payment_mode,x.amount_toman)}));
  const {adId,kind}=a;
  if(adId!==courseId||kind!=="internship")throw new Error("این قرارداد متعلق به این کارآموزی نیست.");
  return {title:a.title,status:a.status,unpaid:a.unpaid};
 }});
 const authorized=valid&&contract.isSuccess;
 const people=useQuery({queryKey:["employer-applications",courseId,token],enabled:authorized&&role==="employer",retry:false,queryFn:()=>getEmployerApplications(Number(courseId))});
 const person=people.data?.find(a=>String(a.contract_id)===contractId);
 const name=role==="seeker"?"روند شخصی من":person?applicationToApplicant(person).name:"کارآموز منتخب";
 const back=`/${role}/internships/${courseId}`;
 return <main dir="rtl" className="flex min-w-0 flex-col gap-5 pb-6">
  <Link to={back} className="inline-flex w-fit items-center gap-2 text-label text-blue"><ArrowRight size={17}/> بازگشت به کارآموزی</Link>
  {!valid?<p role="alert">شناسه دوره یا حساب کاربری معتبر نیست.</p>:contract.isPending?<p role="status">در حال دریافت روند کارآموزی…</p>:contract.isError?<section className="rounded-2xl border p-5"><p role="alert">{contract.error.message}</p><button className="mt-3 text-blue underline" onClick={()=>void contract.refetch()}>تلاش مجدد</button></section>:contract.data&&<>
   <header className="it-progress-header">
    <div className="it-progress-identity">
     <span className="it-progress-avatar" aria-hidden="true"><UserRound size={23}/></span>
     <div className="min-w-0">
      <h1 className="it-progress-name" dir="auto">{name}</h1>
      <p className="it-progress-course"><GraduationCap size={17} aria-hidden="true"/><bdi>{contract.data.title}</bdi></p>
     </div>
    </div>
    <span className="it-progress-status">{workLabel(contract.data.status)}</span>
   </header>
   <InternshipSectionTabs label="فضای شخصی کارآموزی" options={[["progress", "مراحل و گزارش پیشرفت"], ["learn", "محتوای آموزشی"], ["notices", "اطلاعیه‌ها"]]} value={tab} onChange={setTab}/>
   {tab==="learn"||tab==="notices"?<section className="rounded-2xl border border-border-soft bg-white p-5"><h2 className="font-bold">{tab==="learn"?"منابع آموزشی دوره":"اطلاعیه‌های دوره"}</h2><p className="mt-2 text-caption">{tab==="learn"?"منبع آموزشی برای این دوره در دسترس نیست.":"اطلاعیه‌ای برای این دوره در دسترس نیست."}</p>{role==="employer"&&<Link className="it-btn mt-3" to={back}>بازگشت به مدیریت دوره</Link>}</section>:<>
   {!contract.data.unpaid&&isNegotiating(contract.data.status)?<Link className="it-btn" to={internshipAgreementUrl(role,courseId,contractId)}>ورود به تنظیم قرارداد</Link>: role==="employer"?<BackendAgreement adId={courseId} contractId={contractId} agreementRoute={false} embedded/>:<SeekerCollabDetailPage contractId={contractId} embedded/>}
   </>}
  </>}
 </main>;
}
