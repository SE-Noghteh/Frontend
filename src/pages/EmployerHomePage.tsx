import { useQuery } from "@tanstack/react-query";
import { Navigate } from "react-router-dom";
import { BriefcaseBusiness, ClipboardList, FileCheck, Megaphone, Plus, Wallet, ShieldCheck, GraduationCap } from "lucide-react";
import { useEmployerProfile } from "@/hooks/useEmployerProfile";
import { getEmployerAccessToken, getEmployerPostings } from "@/services/Employer/postingApi";
import { getHomeWalletBalance } from "@/services/Finance/homeFinanceApi";
import { getEmployerApplicationSummaries } from "@/services/Employer/applicationApi";
import { getEmployerAgreements } from "@/services/Employer/agreementApi";
import { summaryToAd } from "@/services/Employer/postingView";
import { getEffectiveAdStatus, normalizeAdDeadline } from "@/utils/employerAdStatus";
import { loginDestination } from "@/services/api/session";
import type { EmployerAgreement } from "@/types/Agreement/agreement";
import { HomeHero, HomeStats, HomeActions, HomePanel, HomeList, HomeDeadlines, HomeLoadNotice, countText, numberText, type HomeItem, type HomeDeadline } from "@/components/features/DashboardHome/DashboardHome";

const activeStatuses=["awaiting_job_seeker_approval","awaiting_parent_approval","awaiting_employer_payment","awaiting_work_terms","awaiting_work_terms_approval","awaiting_work_delivery_plan","awaiting_work_delivery_plan_review","awaiting_work_final_approval","awaiting_work_funding","scheduled","in_progress"];
const agreementUrl=(a:EmployerAgreement)=>a.adId?`/employer/ads/${encodeURIComponent(a.adId)}/collaboration?source=backend&kind=${a.opportunityType??"work"}&contractId=${encodeURIComponent(a.id)}`:"/employer/collabs";
const postingUrl=(id:number,kind?:string,tab?:string)=>{const params=new URLSearchParams();if(kind)params.set("kind",kind);if(tab)params.set("tab",tab);return `/employer/ads/${id}${params.size?`?${params}`:""}`;};
export default function EmployerHomePage(){
  const token=getEmployerAccessToken();
  const profile=useEmployerProfile(!!token);
  const postings=useQuery({queryKey:["employer-home-postings",token],queryFn:()=>getEmployerPostings(token??undefined),enabled:!!token,retry:false,refetchOnMount:"always",refetchInterval:15000});
  const applications=useQuery({queryKey:["employer-application-summaries",token],queryFn:({signal})=>getEmployerApplicationSummaries(token,signal),enabled:!!token,retry:false,refetchOnMount:"always",refetchInterval:10000});
  const contracts=useQuery({queryKey:["employer-agreements",token],queryFn:getEmployerAgreements,enabled:!!token,retry:false,refetchOnMount:"always",refetchInterval:10000});
  const wallet=useQuery({queryKey:["employer-home-wallet",token],queryFn:({signal})=>getHomeWalletBalance("employer",token,signal),enabled:!!token,retry:false,refetchOnMount:"always",refetchInterval:15000});
  if(!token) return <Navigate to={loginDestination("employer")} replace/>;
  const ads=postings.data??[];
  const agreements=contracts.data??[];
  const active=agreements.filter(a=>activeStatuses.includes(a.status));
  const pending=(applications.data??[]).filter(a=>a.status==="pending");
  const openAds=ads.filter(a=>getEffectiveAdStatus(summaryToAd(a))==="published"&&!agreements.some(c=>c.adId===String(a.id)&&["scheduled","in_progress","completed"].includes(c.status)));
  const pendingGroups=new Map<number,number>();
  for(const a of pending) pendingGroups.set(a.job_posting_id,(pendingGroups.get(a.job_posting_id)??0)+1);
  const actions:HomeItem[]=[...pendingGroups].map(([id,count])=>{const ad=ads.find(x=>x.id===id);return {key:`applications-${id}`,title:`${numberText(count)} درخواست نیازمند بررسی`,subtitle:ad?.title??"آگهی شما",to:postingUrl(id,ad?.opportunity_type,"applicants"),icon:ClipboardList,tone:"blue",action:"بررسی متقاضیان"};});
  for(const a of active){
    const to=agreementUrl(a);
    if(a.status==="awaiting_employer_payment") actions.push({key:`payment-${a.id}`,title:"پرداخت مبلغ همکاری",subtitle:a.title,to,icon:Wallet,tone:"green",action:"مشاهده و پرداخت"});
    else if(a.status==="in_progress"&&(["pending","submitted","awaiting_review"].includes(a.deliveryStatus??"")||a.scenario==="delivery-review")) actions.push({key:`review-${a.id}`,title:"خروجی نیازمند بررسی",subtitle:a.title,to,icon:FileCheck,tone:"blue",action:"بررسی تحویل"});
    else if(a.serverWorkflow?.change_requests?.some(c=>["awaiting_employer","awaiting_employer_approval"].includes(c.status??""))) actions.push({key:`change-${a.id}`,title:"پیشنهاد تغییر شرایط",subtitle:a.title,to,icon:FileCheck,tone:"yellow",action:"بررسی پیشنهاد"});
    else if(a.status==="awaiting_parent_approval") actions.push({key:`parent-${a.id}`,title:"در انتظار تأیید والد",subtitle:a.title,to,icon:ShieldCheck,tone:"yellow"});
  }
  const deadlines:HomeDeadline[]=[...openAds.flatMap(a=>a.apply_deadline?[{key:`ad-${a.id}`,title:a.title,label:"مهلت ارسال درخواست",date:normalizeAdDeadline(a.apply_deadline),to:postingUrl(a.id,a.opportunity_type)}]:[]),...active.flatMap(a=>{
    const to=agreementUrl(a);const date=a.status==="awaiting_employer_payment"?a.paymentDeadline:["scheduled","in_progress"].includes(a.status)&&!["approve","approved"].includes(a.deliveryStatus??"")?a.deliveryDate:undefined;
    return date?[{key:`contract-${a.id}`,title:a.title,label:a.status==="awaiting_employer_payment"?"مهلت پرداخت":"مهلت تحویل",date,to}]:[];
  })];
  const firstTime=postings.isSuccess&&applications.isSuccess&&contracts.isSuccess&&!ads.length&&!agreements.length&&!pending.length;
  const queries=[postings,applications,contracts,wallet];
  const latest:HomeItem[]=[...ads].sort((a,b)=>(b.created_at??"").localeCompare(a.created_at??"")).slice(0,5).map(a=>({key:String(a.id),title:a.title,subtitle:a.opportunity_type==="internship"?"فرصت کارآموزی":"فرصت کاری",to:postingUrl(a.id,a.opportunity_type),badge:applications.isSuccess?`${numberText(pendingGroups.get(a.id)??0)} جدید`:undefined,icon:a.opportunity_type==="internship"?GraduationCap:Megaphone,tone:"green"}));
  const balance=wallet.isSuccess?wallet.data:undefined;
  return <div className="dh-home">
    <HomeHero role="employer" name={profile.name} firstTime={firstTime} subtitle={firstTime?"اولین آگهی خود را منتشر کنید و متقاضیان را بررسی کنید.":"آگهی‌ها، متقاضیان و همکاری‌های خود را از یک‌جا مدیریت کنید."} primary={{label:"ثبت آگهی جدید",to:"/employer/ads/create"}} secondary={{label:"مشاهده آگهی‌های من",to:"/employer/ads"}}/>
    <HomeLoadNotice error={queries.some(q=>q.isError)} refreshing={queries.some(q=>q.isFetching)} onRetry={()=>queries.forEach(q=>void q.refetch())}/>
    <HomeStats stats={[
      {label:"موجودی کیف پول",value:countText(balance),caption:wallet.isPending?"در حال دریافت موجودی...":balance===undefined?"موجودی دریافت نشده است":"تومان · موجودی فعلی",icon:Wallet,tone:"green",to:"/employer/wallet"},
      {label:"آگهی‌های فعال",value:countText(postings.isSuccess&&contracts.isSuccess?openAds.length:undefined),caption:"در حال دریافت درخواست",icon:Megaphone,tone:"blue",to:"/employer/ads"},
      {label:"همکاری فعال",value:countText(contracts.isSuccess?active.length:undefined),caption:"توافق‌ها و همکاری‌های جاری",icon:BriefcaseBusiness,tone:"gray",to:"/employer/collabs"},
      {label:"درخواست‌های جدید",value:countText(applications.isSuccess?pending.length:undefined),caption:"در انتظار بررسی شما",icon:ClipboardList,tone:"green",to:"/employer/ads"},
    ]}/>
    <HomeActions items={actions} loading={applications.isPending||contracts.isPending} error={applications.isError||contracts.isError} firstTime={firstTime} starter={[{key:"create",title:"اولین آگهی خود را ثبت کنید",subtitle:"فرصت کاری یا کارآموزی تعریف کنید",to:"/employer/ads/create",icon:Plus,tone:"green"},{key:"wallet",title:"موجودی و هزینه انتشار را بررسی کنید",subtitle:"مدیریت مالی و شارژ کیف پول",to:"/employer/wallet",icon:Wallet,tone:"blue"},{key:"collabs",title:"همکاری‌ها را پیگیری کنید",subtitle:"شرایط، پرداخت و تحویل کار",to:"/employer/collabs",icon:BriefcaseBusiness,tone:"gray"}]}/>
    <div className="dh-columns"><HomePanel title="آخرین آگهی‌ها" icon={Megaphone} link={{label:"همه آگهی‌ها",to:"/employer/ads"}}><HomeList items={latest} empty={postings.isPending?"در حال دریافت آگهی‌ها...":postings.isError?"دریافت آگهی‌ها ناموفق بود.":"هنوز آگهی‌ای ثبت نکرده‌اید."}/></HomePanel><HomeDeadlines items={deadlines} loading={postings.isPending||contracts.isPending} error={postings.isError||contracts.isError} calendar="/employer/calendar"/></div>
  </div>;
}
