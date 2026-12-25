import { useState,useRef } from "react";
import { useQueries,useQuery,useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Wallet, ShieldCheck, ArrowLeft, ArrowLeftRight } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { Button } from "@/components/ui/Button";
import { SectionCard } from "@/components/ui/SectionCard";
import { getPublicationQuote,topUpEmployerWallet } from "@/services/Employer/postingApi";
import { listWork,getWork,workKey,workToken,workLabel } from "@/services/Collaboration/workApi";
import { formatToman } from "@/utils/formatToman";
import { listSeekerAgreements } from "@/services/Seeker/seekerCollaborationApi";
import { getSchedule } from "@/services/Employer/agreementWorkflowApi";
import { getWorkflow } from "@/services/Seeker/seekerCollaborationApi";
import { getEmployerAgreements } from "@/services/Employer/agreementApi";
type Role="employer"|"seeker";
export default function RealWalletPage({role}:{role:Role}){
 const token=workToken(role),client=useQueryClient();
 const quote=useQuery({queryKey:["publication-wallet",role,token],queryFn:()=>getPublicationQuote(token??undefined),enabled:!!token&&role==="employer",retry:false,refetchInterval:10000});
 const q=useQuery({queryKey:workKey(role,"collaborations"),queryFn:()=>listWork(role,"collaborations"),enabled:!!token,retry:false,refetchInterval:10000});
 const details=useQueries({queries:(q.data??[]).map(x=>({queryKey:[...workKey(role,"collaborations"),x.id],queryFn:()=>getWork(role,"collaborations",x.id),retry:false,refetchInterval:10000}))});
 const internships=useQuery({queryKey:["wallet-internships",role,token],queryFn:async()=>role==="employer"?(await getEmployerAgreements()).filter(a=>a.opportunityType==="internship").map(a=>({id:a.id,adId:a.adId,title:a.title,status:a.status,schedule:a.paymentSchedule})):(await listSeekerAgreements()).filter(a=>a.opportunity_type==="internship").map(a=>({id:String(a.id),adId:String(a.job_posting_id),title:a.title,status:a.status,schedule:a.payment_schedule})),enabled:!!token,retry:false,refetchInterval:15000});
 const internshipSchedules=useQueries({queries:(internships.data??[]).map(a=>({queryKey:["wallet-internship-schedule",role,token,a.id],queryFn:async()=>role==="employer"?getSchedule(a.id):(await getWorkflow(a.id,true)).schedule.data,retry:false}))});
 const ready=q.isSuccess&&details.every(x=>x.isSuccess);
 const sum=(field:"held_toman"|"released_toman")=>ready&&details.every(x=>typeof x.data?.[field]==="number")?details.reduce((n,x)=>n+(x.data?.[field]??0),0):undefined;
 const money=(n?:number)=>typeof n==="number"?formatToman(n):"—";
 const [busy,setBusy]=useState(false),[error,setError]=useState("");const lock=useRef(false);
 async function topup(){if(lock.current||!quote.data||quote.data.can_pay)return;lock.current=true;setBusy(true);setError("");try{const fresh=await topUpEmployerWallet(token??undefined);client.setQueryData(["publication-wallet",role,token],fresh);await quote.refetch();}catch(e){setError(e instanceof Error?e.message:"شارژ ناموفق بود.");}finally{lock.current=false;setBusy(false);}}
 return <main dir="rtl" className="flex flex-col gap-5"><PageHeader breadcrumb={[{label:"مالی"}]} title="مالی" subtitle="اطلاعات مالی ثبت‌شده در سامانه"/>
 <div className="grid gap-3 sm:grid-cols-3">{[{label:role==="employer"?"موجودی کیف پول":"موجودی قابل برداشت",value:role==="employer"?quote.data?.wallet_balance_toman:undefined,detail:role==="employer"?"موجودی اعلام‌شده سرور":"هنوز از سرور قابل دریافت نیست",icon:Wallet,bg:role==="employer"?"bg-green-7":"bg-peach-7"},{label:"در امانت همکاری‌های کاری",value:sum("held_toman"),detail:"بر اساس قراردادهای کاری",icon:ShieldCheck,bg:"bg-ocean-8"},{label:"آزادشده همکاری‌های کاری",value:sum("released_toman"),detail:"آزادسازی قرارداد، نه تأیید واریز بانکی",icon:ArrowLeftRight,bg:"bg-charcoal-4"}].map(({label,value,detail,icon:Icon,bg})=><article key={label} className={`rounded-2xl min-h-36 p-4 flex flex-col gap-3 ${bg}`}><div className="flex justify-between"><b>{label}</b><Icon size={20}/></div><strong className="text-xl">{money(value)}</strong><small>{detail}</small></article>)}</div>
 {role==="employer"&&<SectionCard title="اعتبار انتشار آگهی"><p>هزینه انتشار: {money(quote.data?.fee_toman)} · {quote.data?.can_pay?"موجودی کافی است":quote.isSuccess?"موجودی ناکافی است":"در حال بررسی"}</p><p className="mt-2 text-caption text-text-secondary">شارژ فعلی سرور فقط کسری هزینه انتشار یک آگهی را پوشش می‌دهد و درگاه بانکی نیست.</p><Button className="mt-3" loading={busy} disabled={busy||!quote.isSuccess||!!quote.data?.can_pay} onClick={()=>void topup()}>تأمین کسری انتشار</Button>{(quote.isError||error)&&<p role="alert" className="text-error">{error||quote.error?.message}</p>}</SectionCard>}
 <SectionCard title="سوابق مالی همکاری‌ها">{q.isError&&<p role="alert">دریافت قراردادها ناموفق بود. <button onClick={()=>void q.refetch()}>تلاش مجدد</button></p>}{q.isPending&&<p>در حال دریافت…</p>}{q.isSuccess&&!q.data.length&&<p>همکاری ثبت نشده است.</p>}{(q.data??[]).map((a,i)=>{const d=details[i]?.data;return <article key={a.id} className="border-t border-border-soft py-4 flex flex-wrap items-center justify-between gap-3"><div><b>{a.title}</b><p className="text-caption">{workLabel(d?.status??a.status)}</p><p className="text-label">در امانت: {money(d?.held_toman)} · آزادشده: {money(d?.released_toman)}</p>{details[i]?.isError&&<button className="text-error" onClick={()=>void details[i].refetch()}>تلاش مجدد</button>}</div><Link className="text-blue font-bold flex items-center gap-1" to={`/${role}/collabs/work/${a.id}`}>جزئیات <ArrowLeft size={16}/></Link></article>;})}</SectionCard>
 <SectionCard title="کمک‌هزینه کارآموزی">{internships.isError?<p role="alert">دریافت برنامه کمک‌هزینه ناموفق بود.</p>:internships.isPending?<p>در حال دریافت…</p>:internships.data?.length?internships.data.map((a,i)=>{const schedule=internshipSchedules[i]?.data??a.schedule;return <div key={a.id} className="border-t border-border-soft py-3"><b>{a.title}</b><p>کل: {money(schedule?.total_toman)} · تأمین‌شده: {money(schedule?.funded_toman)} · واریزشده: {money(schedule?.paid_out_toman)}</p></div>;}):<p>دوره‌ای ثبت نشده است.</p>}</SectionCard>
 <SectionCard title="برداشت و تراکنش بانکی"><p className="text-caption text-text-secondary">ثبت برداشت، مدیریت کارت بانکی و صورت‌حساب کامل هنوز از بک‌اند قابل انجام نیست.</p><Link className="text-blue font-bold" to={`/${role}/tickets?category=wallet`}>پشتیبانی مالی</Link></SectionCard></main>;
}
