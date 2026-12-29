import { Notice } from "@/components/ui/Notice";
import { Button } from "@/components/ui/Button";
import { AgreementStatusChip } from "@/components/features/Agreement/AgreementStatusChip";
import { LiveInternshipLearning, useInternshipLearning } from "./LiveInternshipLearning";
import { InternshipSectionTabs } from "./InternshipSectionTabs";
import { BackendAgreement } from "@/pages/EmployerCollaborationPreviewPage";
import SeekerCollabDetailPage from "@/pages/SeekerCollabDetailPage";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, Navigate } from "react-router-dom";
import { ArrowRight, GraduationCap, UserRound } from "lucide-react";
import { getEmployerAgreement } from "@/services/Employer/agreementApi";
import { getEmployerApplications, applicationToApplicant } from "@/services/Employer/applicationApi";
import { getSeekerAgreement } from "@/services/Seeker/seekerCollaborationApi";
import { workToken } from "@/services/Collaboration/workApi";
import { internshipAgreementUrl, internshipAtStart, internshipUsesAgreement, isUnpaidInternship, unpaidInternshipStartLabel } from "./workspaceRoute";

type Role = "employer" | "seeker";
const validId = (id: string) => /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id));

function storedAnnouncementIds(key: string) {
 try {
  const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
  return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
 } catch {
  return [];
 }
}

/** Internship workspace with contract progress and shared course content. */
export default function InternshipProgressPage({ role, courseId, contractId }: {role:Role;courseId:string;contractId:string}) {
 const token=workToken(role);
 const [tab,setTab]=useState<"progress"|"learn"|"notices">("progress");
 const [readState,setReadState]=useState<{key:string;ids:string[]}>();

 const valid=validId(courseId)&&validId(contractId)&&!!token;
 const contract=useQuery({queryKey:["internship-progress-contract",role,token,contractId],enabled:valid,retry:false,refetchInterval:10000,queryFn:async()=>{
  const a=role==="employer"?await getEmployerAgreement(Number(contractId)).then(x=>({title:x.title,status:x.status,adId:x.adId,kind:x.opportunityType,unpaid:isUnpaidInternship(x.paymentMode,x.amount)})):await getSeekerAgreement(contractId).then(x=>({title:x.title,status:x.status,adId:String(x.job_posting_id),kind:x.opportunity_type,unpaid:isUnpaidInternship(x.payment_mode,x.amount_toman)}));
  const {adId,kind}=a;
  if(adId!==courseId||kind!=="internship")throw new Error("این قرارداد متعلق به این کارآموزی نیست.");
  return {title:a.title,status:a.status,unpaid:a.unpaid};
 }});
 const authorized=valid&&contract.isSuccess;
 const isSeeker = role === "seeker";
 const trackAnnouncements = isSeeker && authorized;
 const readKey = `noghteh.internship.announcements.read.v1.${contractId}`;
 const readAnnouncements = trackAnnouncements
  ? readState?.key === readKey ? readState.ids : storedAnnouncementIds(readKey)
  : undefined;
 const course = useInternshipLearning(role, contractId, trackAnnouncements && (
  tab === "notices" || ["in_progress", "completed"].includes(contract.data?.status ?? "")
 ), 20000);
 const unreadCount = readAnnouncements && !course.isError
  ? course.data?.announcements?.filter(entry => !readAnnouncements.includes(entry.id)).length ?? 0
  : 0;

 function markAnnouncementRead(id: string) {
  if (!readAnnouncements || readAnnouncements.includes(id)) return;
  const ids = [...new Set([...storedAnnouncementIds(readKey), ...readAnnouncements, id])];
  try { localStorage.setItem(readKey, JSON.stringify(ids)); } catch { /* The current view still tracks reads. */ }
  setReadState({ key: readKey, ids });
 }

 const people=useQuery({queryKey:["employer-applications",courseId,token],enabled:authorized&&role==="employer",retry:false,queryFn:()=>getEmployerApplications(Number(courseId))});
 const person=people.data?.find(a=>String(a.contract_id)===contractId);
 const name=role==="seeker"?"روند شخصی من":person?applicationToApplicant(person).name:"کارآموز منتخب";
 const back=`/${role}/internships/${courseId}`;
 if (authorized && internshipUsesAgreement(contract.data.status, contract.data.unpaid)) {
  return <Navigate replace to={internshipAgreementUrl(role,courseId,contractId)}/>;
 }
 return <main dir="rtl" className={`it-workspace flex min-w-0 flex-col gap-5 pb-6 ${role==="seeker"?"it-seeker":""}`}>
  <Link to={back} className="it-progress-back inline-flex w-fit items-center gap-2 text-label"><ArrowRight size={17}/> بازگشت به کارآموزی</Link>
  {!valid?<Notice tone="error">شناسه دوره یا حساب کاربری معتبر نیست.</Notice>:contract.isPending?<p role="status">در حال دریافت روند کارآموزی…</p>:contract.isError?<Notice tone="error"><div className="flex flex-wrap items-center justify-between gap-2"><span>{contract.error.message}</span><Button type="button" variant="text" disabled={contract.isFetching} onClick={()=>void contract.refetch()}>تلاش مجدد</Button></div></Notice>:contract.data&&<>
   <header className="it-progress-header">
    <div className="it-progress-identity">
     <span className="it-progress-avatar" aria-hidden="true"><UserRound size={23}/></span>
     <div className="min-w-0">
      <h1 className="it-progress-name" dir="auto">{name}</h1>
      <p className="it-progress-course"><GraduationCap size={17} aria-hidden="true"/><bdi>{contract.data.title}</bdi></p>
     </div>
    </div>
    <AgreementStatusChip status={contract.data.status}
      label={contract.data.unpaid && (internshipAtStart(contract.data.status) || contract.data.status === "scheduled") ? unpaidInternshipStartLabel(contract.data.status) : undefined}/>
   </header>
   <InternshipSectionTabs label="فضای شخصی کارآموزی" options={[["progress", "مراحل و گزارش پیشرفت"], ["learn", "محتوای آموزشی"], ["notices", "اطلاعیه‌ها"]]} value={tab} onChange={setTab} counts={{notices:unreadCount}}/>
   {tab==="learn"||tab==="notices"?<LiveInternshipLearning key={role+":"+contractId} role={role} id={role==="employer"?courseId:contractId} section={tab==="learn"?"lessons":"announcements"} editable={role==="employer"} readAnnouncements={readAnnouncements} onReadAnnouncement={markAnnouncementRead}/>:<>
   {role==="employer"?<BackendAgreement adId={courseId} contractId={contractId} agreementRoute={false} embedded/>:<SeekerCollabDetailPage contractId={contractId} embedded/>}
   </>}
  </>}
 </main>;
}
