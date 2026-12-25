import { useQuery } from "@tanstack/react-query";
import { Link,useParams,useSearchParams } from "react-router-dom";
import { ArrowLeft,BookOpen,GraduationCap,Users } from "lucide-react";
import { getEmployerPostings,getEmployerAccessToken } from "@/services/Employer/postingApi";
import { getEmployerAgreements } from "@/services/Employer/agreementApi";
import { listSeekerAgreements } from "@/services/Seeker/seekerCollaborationApi";
import { workLabel,workToken } from "@/services/Collaboration/workApi";
import { isNegotiating } from "@/components/features/Agreement/model";
import { formatJalaliDate } from "@/utils/formatToman";
import InternshipPage from "./InternshipPage";
import "./internship.css";
type Role="employer"|"seeker";
export default function RealInternshipsPage({role}:{role:Role}){
 const {courseId}=useParams();const [params]=useSearchParams();
 // Existing local workspace is available only through explicit preview IDs.
 if(courseId&&(!/^\d+$/.test(courseId)))return <InternshipPage role={role}/>;
 if(params.get("preview")==="1")return <InternshipPage role={role}/>;
 return <Live role={role} courseId={courseId}/>;
}
function Live({role,courseId}:{role:Role;courseId?:string}){
 const token=workToken(role);
 const postings=useQuery({queryKey:["internship-live-postings",token],queryFn:()=>getEmployerPostings(getEmployerAccessToken()??undefined),enabled:role==="employer"&&!!token,retry:false,refetchInterval:10000});
 const q=useQuery({queryKey:["internship-live-contracts",role,token],queryFn:async()=>role==="employer"?(await getEmployerAgreements()).filter(a=>a.opportunityType==="internship").map(a=>({id:a.id,adId:a.adId??"",title:a.title,name:a.applicantName,status:a.status,start:a.startDate,end:a.deliveryDate})):(await listSeekerAgreements()).filter(a=>a.opportunity_type==="internship").map(a=>({id:String(a.id),adId:String(a.job_posting_id),title:a.title,name:"دوره کارآموزی",status:a.status,start:a.starts_at,end:a.delivery_deadline})),enabled:!!token,retry:false,refetchInterval:10000});
 const all=q.data??[];
 const courses=role==="employer"?(postings.data??[]).filter(p=>p.opportunity_type==="internship"):[...new Map(all.filter(a=>!isNegotiating(a.status)).map(a=>[a.adId,{id:Number(a.adId),title:a.title}])).values()];
 const selected=courses.find(p=>String(p.id)===courseId);
 const contractLink=(a:typeof all[number])=>role==="employer"?`/employer/${isNegotiating(a.status)?"agreements/"+a.adId:"ads/"+a.adId+"/collaboration"}?source=backend&kind=internship&contractId=${a.id}`:`/seeker/${isNegotiating(a.status)?"agreements":"collabs"}/${a.id}`;
 return <main className={"it-page "+(role==="seeker"?"it-seeker":"")} dir="rtl"><div className="it-top"><div><Link to={`/${role}/internships`} className="it-crumb">کارآموزی‌ها</Link><h1>{selected?.title??(role==="employer"?"مدیریت کارآموزی‌ها":"کارآموزی‌های من")}</h1></div><Link className="it-btn it-secondary" to={role==="employer"?"/employer/ads/create?kind=internship":"/seeker/ads"}>{role==="employer"?"آگهی جدید":"یافتن دوره"}</Link></div>
 {(q.isError||role==="employer"&&postings.isError)&&<div role="alert" className="it-error">دریافت اطلاعات دوره‌ها ناموفق بود. <button onClick={()=>{void q.refetch();if(role==="employer")void postings.refetch();}}>تلاش مجدد</button></div>}
 {(q.isPending||role==="employer"&&postings.isPending)&&<p>در حال دریافت دوره‌ها…</p>}
 {!courseId?<><div className="it-hero"><div><h2>{role==="employer"?"هر دوره، یک فضای اختصاصی":"مسیر یادگیری شما"}</h2><p>قراردادها و دوره‌های ثبت‌شده در حساب کاربری</p></div><div className="it-hero-art"><GraduationCap size={64}/></div></div><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{courses.map(p=><article className="it-course" key={p.id}><div className="it-cover"><BookOpen size={36}/></div><div className="it-course-body"><h3>{p.title}</h3><div className="it-meta"><Users size={16}/> {all.filter(a=>a.adId===String(p.id)&&!isNegotiating(a.status)).length.toLocaleString("fa-IR")} قرارداد نهایی‌شده</div><Link to={`/${role}/internships/${p.id}`} className="it-btn">ورود به دوره <ArrowLeft size={16}/></Link></div></article>)}</div>{!courses.length&&!q.isPending&&<section className="it-box">دوره‌ای در حساب شما ثبت نشده است.</section>}</>:selected?<><section className="it-box"><h2 className="font-bold">{role==="employer"?"کارآموزان دوره":"قرارداد من"}</h2>{all.filter(a=>a.adId===courseId&&!isNegotiating(a.status)).map(a=><Link className="it-person" key={a.id} to={contractLink(a)}><span className="it-avatar"><Users size={18}/></span><span className="it-personname"><strong>{a.name}</strong><small>{a.start?formatJalaliDate(a.start):"—"} تا {a.end?formatJalaliDate(a.end):"—"}</small></span><span className="it-tag">{workLabel(a.status)}</span><ArrowLeft size={17}/></Link>)}{!all.some(a=>a.adId===courseId&&!isNegotiating(a.status))&&<p className="it-empty">پس از نهایی‌شدن قرارداد، کارآموز در این بخش نمایش داده می‌شود.</p>}{role==="employer"&&<div className="it-actions"><Link className="it-btn it-secondary" to={`/employer/ads/${courseId}?source=backend&kind=internship&tab=applicants`}>متقاضیان آگهی</Link><Link className="it-btn it-secondary" to="/employer/agreements">تنظیم قراردادها</Link></div>}</section><section className="it-box"><h2 className="font-bold">محتوای آموزشی</h2><p className="text-caption">فضای آموزشی هنوز سرویس مشترک سرور ندارد. پیش‌نمایش موجود فقط در مرورگر ذخیره می‌شود.</p>{role==="employer"&&<Link className="it-btn it-secondary" to={`/employer/internships/ad-${courseId}`}>مشاهده فضای آموزشی آزمایشی</Link>}</section></>:<section className="it-box">دوره در حساب شما پیدا نشد.</section>}</main>;
}
