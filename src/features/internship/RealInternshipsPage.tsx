import { TabPills } from "@/components/ui/TabPills";
import { EMPLOYER_AD_STATUS_TABS, getEffectiveAdStatus, matchesEmployerAdStatus } from "@/utils/employerAdStatus";
import type { EmployerAdsTab } from "@/types/Employer/employer";
import { InternshipSectionTabs } from "./InternshipSectionTabs";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link,useParams } from "react-router-dom";
import { ArrowLeft,BookOpen,GraduationCap,Users,Plus } from "lucide-react";
import { getEmployerPostings,getEmployerAccessToken,getPosting } from "@/services/Employer/postingApi";
import { getEmployerAgreements } from "@/services/Employer/agreementApi";
import { listSeekerAgreements } from "@/services/Seeker/seekerCollaborationApi";
import { workLabel,workToken } from "@/services/Collaboration/workApi";
import { internshipInWorkspace, isUnpaidInternship } from "./workspaceRoute";
import { formatJalaliDate } from "@/utils/formatToman";
import InternshipPage, { Notices } from "./InternshipPage";
import { LearningStudio } from "./LearningStudio";
import { readCourses, saveCourses } from "./storage";
import { courseFromAd } from "./courseFactory";
import { reviewToAd, summaryToAd } from "@/services/Employer/postingView";
import type { Course } from "./model";
import InternshipProgressPage from "./InternshipProgressPage";
import { getEmployerApplications, applicationToApplicant } from "@/services/Employer/applicationApi";
import "./internship.css";
type Role="employer"|"seeker";

export default function RealInternshipsPage({role}:{role:Role}){
 const {courseId,enrollmentId}=useParams();
 // Existing local workspace is available only through explicit preview IDs.
 const liveId=courseId?.match(/^ad-(\d+)$/)?.[1];
 if(liveId)return <Live role={role} courseId={liveId}/>;
 if(courseId&&(!/^\d+$/.test(courseId)))return <InternshipPage role={role}/>;

 if(courseId&&enrollmentId)return <InternshipProgressPage key={role+":"+courseId+":"+enrollmentId} role={role} courseId={courseId} contractId={enrollmentId}/>;
 return <Live role={role} courseId={courseId}/>;
}
function Live({role,courseId}:{role:Role;courseId?:string}){
 const token=workToken(role);
 const [statusFilter, setStatusFilter] = useState<EmployerAdsTab>("all");
 const [tab,setTab]=useState<"people"|"learn"|"notice">("people");
 const postings=useQuery({queryKey:["internship-live-postings",token],queryFn:()=>getEmployerPostings(getEmployerAccessToken()??undefined),enabled:role==="employer"&&!!token,retry:false,refetchInterval:10000});
 const q=useQuery({queryKey:["internship-live-contracts",role,token],queryFn:async()=>role==="employer"?(await getEmployerAgreements()).filter(a=>a.opportunityType==="internship").map(a=>({id:a.id,adId:a.adId??"",title:a.title,name:a.applicantName,status:a.status,unpaid:isUnpaidInternship(a.paymentMode,a.amount),start:a.startDate,end:a.deliveryDate})):(await listSeekerAgreements()).filter(a=>a.opportunity_type==="internship").map(a=>({id:String(a.id),adId:String(a.job_posting_id),title:a.title,name:"دوره کارآموزی",status:a.status,unpaid:isUnpaidInternship(a.payment_mode,a.amount_toman),start:a.starts_at,end:a.delivery_deadline})),enabled:!!token,retry:false,refetchInterval:10000});
 const all=(q.data??[]).filter(a=>internshipInWorkspace(a.status,a.unpaid));
 const people=useQuery({queryKey:["employer-applications",courseId,token],queryFn:()=>getEmployerApplications(Number(courseId)),enabled:role==="employer"&&!!token&&!!courseId&&/^[1-9]\d*$/.test(courseId),retry:false});
 const courses=role==="employer"?(postings.data??[]).filter(p=>p.opportunity_type==="internship").map(p => ({ ...p, status: getEffectiveAdStatus(summaryToAd(p)) })):[...new Map(all.map(a=>[a.adId,{id:Number(a.adId),title:a.title,status:undefined}])).values()];
 const visibleCourses = courses.filter(p => !p.status || matchesEmployerAdStatus(p.status, statusFilter));
 const selected=courses.find(p=>String(p.id)===courseId);
 const posting=useQuery({queryKey:["internship-workspace-posting",courseId,token],queryFn:()=>getPosting("internship",Number(courseId),getEmployerAccessToken()??undefined),enabled:role==="employer"&&!!token&&!!courseId&&!!selected,retry:false});
 const [localCourse,setLocalCourse]=useState<Course|null>(null);
 const workspace=role==="employer"&&courseId&&selected&&posting.data?(localCourse?.id==="ad-"+courseId?localCourse:readCourses(role).find(c=>c.id==="ad-"+courseId)??courseFromAd(reviewToAd(posting.data),[])):null;
 const changeWorkspace=(fn:(c:Course)=>void)=>{if(!workspace)return false;try{const next=structuredClone(workspace);fn(next);const existing=readCourses(role);saveCourses(role,[...existing.filter(c=>c.id!==next.id),next]);setLocalCourse(next);return true;}catch{return false;}};
 return <main className={"it-page "+(role==="seeker"?"it-seeker":"")} dir="rtl"><div className="it-top"><div><Link to={`/${role}/internships`} className="it-crumb">کارآموزی‌ها</Link><h1>{selected?.title??(role==="employer"?"مدیریت کارآموزی‌ها":"کارآموزی‌های من")}</h1></div><Link className="it-btn rounded-xl px-5 py-3 shadow-md transition hover:shadow-lg" to={role==="employer"?"/employer/ads/create?kind=internship":"/seeker/ads"}>{role==="employer"&&<Plus size={18}/>} {role==="employer"?"آگهی جدید":"یافتن دوره"}</Link></div>
 {(q.isError||role==="employer"&&postings.isError)&&<div role="alert" className="it-error">دریافت اطلاعات دوره‌ها ناموفق بود. <button onClick={()=>{void q.refetch();if(role==="employer")void postings.refetch();}}>تلاش مجدد</button></div>}
 {(q.isPending||role==="employer"&&postings.isPending)&&<p>در حال دریافت دوره‌ها…</p>}
 {!courseId?<><div className="it-hero"><div><h2>{role==="employer"?"هر دوره، یک فضای اختصاصی":"مسیر یادگیری شما"}</h2><p>قراردادها و دوره‌های ثبت‌شده در حساب کاربری</p></div><div className="it-hero-art"><GraduationCap size={64}/></div></div>{role==="employer"&&<TabPills variant="filter" tabs={EMPLOYER_AD_STATUS_TABS} value={statusFilter} onChange={setStatusFilter} ariaLabel="وضعیت آگهی‌های کارآموزی"/>}<div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{visibleCourses.map(p=><article className="it-course" key={p.id}><div className="it-cover"><BookOpen size={36}/></div><div className="it-course-body"><h3>{p.title}</h3>{role==="employer"&&p.status&&<span className="it-tag">{p.status==="expired"?"منقضی شده":p.status==="closed"?"بسته شده":p.status==="published"?"منتشر شده":p.status==="collaboration"?"در حال همکاری":String(p.status)}</span>}<div className="it-meta"><Users size={16}/> {all.filter(a=>a.adId===String(p.id)).length.toLocaleString("fa-IR")} کارآموز</div><Link to={role==="seeker"&&all.filter(a=>a.adId===String(p.id)).length===1?`/seeker/internships/${p.id}/${all.find(a=>a.adId===String(p.id))!.id}`:`/${role}/internships/${role==="employer"?"ad-":""}${p.id}`} className="it-btn">ورود به دوره <ArrowLeft size={16}/></Link></div></article>)}</div>{courses.length>0&&visibleCourses.length===0&&<section className="it-box">کارآموزی‌ای با این وضعیت پیدا نشد.</section>}{!courses.length&&!(role==="employer"?postings.isPending:q.isPending)&&<section className="it-box">دوره‌ای در حساب شما ثبت نشده است.</section>}</>:selected?<>{role==="employer"&&<InternshipSectionTabs label="بخش‌های دوره" options={[["people", "کارآموزان"], ["learn", "محتوای آموزشی"], ["notice", "اطلاعیه‌ها"]]} value={tab} onChange={setTab}/>}{(role!=="employer"||tab==="people")&&<section className="it-box"><header className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-bold">{role==="employer"?"کارآموزان دوره":"قرارداد من"}</h2>{role==="employer"&&<Link className="it-btn it-secondary rounded-xl px-5 py-3 shadow-sm transition hover:shadow-md" to={`/employer/ads/${courseId}?source=backend&kind=internship&tab=applicants`}><Users size={18}/>متقاضیان آگهی</Link>}</header>{all.filter(a=>a.adId===courseId).map(a=><Link className="it-person" key={a.id} to={`/${role}/internships/${courseId}/${a.id}`}><span className="it-avatar"><Users size={18}/></span><span className="it-personname"><strong>{role==="employer"?(people.data?.find(p=>String(p.contract_id)===a.id)?applicationToApplicant(people.data!.find(p=>String(p.contract_id)===a.id)!).name:"کارآموز منتخب"):"مشاهده روند شخصی من"}</strong><small>{a.start?formatJalaliDate(a.start):"—"} تا {a.end?formatJalaliDate(a.end):"—"}</small></span><span className="it-tag">{workLabel(a.status)}</span><ArrowLeft size={17}/></Link>)}{!all.some(a=>a.adId===courseId)&&<p className="it-empty">کارآموزی برای این دوره ثبت نشده است.</p>}{people.isError&&role==="employer"&&<p role="alert">دریافت نام کارآموزان ناموفق بود. <button onClick={()=>void people.refetch()}>تلاش مجدد</button></p>}</section>}{role==="employer"&&tab!=="people"&&(posting.isPending?<p>در حال دریافت فضای دوره…</p>:posting.isError?<p role="alert">دریافت اطلاعات دوره ناموفق بود. <button onClick={()=>void posting.refetch()}>تلاش مجدد</button></p>:workspace?<>{tab==="learn"?<LearningStudio course={workspace} edit role={role} change={changeWorkspace}/>:<Notices course={workspace} edit change={changeWorkspace}/>}</>:null)}</>:<section className="it-box">دوره در حساب شما پیدا نشد.</section>}</main>;
}
