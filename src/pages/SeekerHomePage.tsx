import { useQuery } from "@tanstack/react-query";
import { BriefcaseBusiness, ClipboardList, FileCheck, GraduationCap, ShieldCheck, UserRound, Wallet, Search, Clock3 } from "lucide-react";
import { useSeekerIdentity, useSeekerRequests, useSeekerCollaborationCards, useSeekerAgreements } from "@/hooks/useSeekerCollaboration";
import { getHomeWalletBalance } from "@/services/Finance/homeFinanceApi";
import { getRoleToken } from "@/services/api/session";
import { getSeekerOpportunityPage } from "@/services/Seeker/seekerOpportunityService";
import { isFinishedCollaboration, isRequestPhase, needsSeekerDecision, withContractState } from "@/services/Seeker/seekerRequestLifecycle";
import { formatToman } from "@/utils/formatToman";
import { useAuthStore } from "@/store/auth/useAuthStore";
import { HomeHero, HomeStats, HomeActions, HomePanel, HomeList, HomeDeadlines, HomeLoadNotice, countText, numberText, type HomeItem, type HomeDeadline } from "@/components/features/DashboardHome/DashboardHome";

export default function SeekerHomePage() {
  const token=getRoleToken("jobseeker");
  const user=useAuthStore(s=>s.user);
  const identity=useSeekerIdentity();
  const applications=useSeekerRequests();
  const contracts=useSeekerCollaborationCards();
  const agreementDetails=useSeekerAgreements();
  const recommendations=useQuery({queryKey:["seeker-home-recommendations",token],queryFn:()=>getSeekerOpportunityPage({tab:"recommended",query:"",sort:"match",category:null,budget:null,limit:5,offset:0}),enabled:!!token,retry:false,refetchOnMount:"always"});
  const wallet=useQuery({queryKey:["seeker-home-wallet",token],queryFn:({signal})=>getHomeWalletBalance("jobseeker",token,signal),enabled:!!token,retry:false,refetchOnMount:"always",refetchInterval:15000});
  const balance=wallet.isSuccess?wallet.data:undefined;
  const cards=contracts.data?.data??[];
  const requests=applications.requests.map(r=>withContractState(r,cards)).filter(r=>isRequestPhase(r.contractStatus));
  const waiting=requests.filter(r=>needsSeekerDecision(r)||r.status==="pending"||r.status==="negotiating"||r.status==="selected").filter(r=>r.contractStatus!=="job_seeker_rejected");
  const active=cards.filter(c=>!isRequestPhase(c.status)&&!isFinishedCollaboration(c));
  const waitingParent=cards.filter(c=>!isFinishedCollaboration(c)&&(c.status==="awaiting_parent_approval"||c.pendingParentChange));
  const actions:HomeItem[]=requests.filter(needsSeekerDecision).map(r=>({key:`req-${r.id}`,title:"تأیید شرایط همکاری",subtitle:r.title,to:`/seeker/requests/${r.id}`,icon:FileCheck,tone:"pink",action:"بررسی و تأیید"}));
  for(const c of active){
    const to=`/seeker/collabs/${c.contract_id}`;
    if(c.pendingParentChange||c.status==="awaiting_parent_approval") actions.push({key:`parent-${c.contract_id}`,title:"در انتظار تأیید والد",subtitle:c.title,to,icon:ShieldCheck,tone:"yellow"});
    else if(c.status==="awaiting_employer_payment") actions.push({key:`payment-${c.contract_id}`,title:"در انتظار پرداخت کارفرما",subtitle:c.title,to,icon:Wallet,tone:"gray"});
    else if(["request_revision","revision_requested"].includes(c.delivery_status??"")) actions.push({key:`revision-${c.contract_id}`,title:"درخواست اصلاح خروجی",subtitle:c.title,to,icon:FileCheck,tone:"blue",action:"مشاهده اصلاحات"});
    else if(c.status==="in_progress"&&c.delivery_overdue&&!c.pendingChange&&!['submitted','awaiting_review','pending','approve','approved'].includes(c.delivery_status??"")) actions.push({key:`late-${c.contract_id}`,title:"مهلت تحویل گذشته است",subtitle:c.title,to,icon:Clock3,tone:"pink",action:"پیگیری تحویل"});
  }
  for(const c of waitingParent.filter(c=>isRequestPhase(c.status))) actions.push({key:`parent-${c.contract_id}`,title:"در انتظار تأیید والد",subtitle:c.title,to:requests.find(r=>r.collabId===String(c.contract_id))?`/seeker/requests/${requests.find(r=>r.collabId===String(c.contract_id))!.id}`:`/seeker/collabs/${c.contract_id}`,icon:ShieldCheck,tone:"yellow"});
  const deadlines:HomeDeadline[]=active.flatMap(c=>c.delivery_deadline&&["scheduled","in_progress"].includes(c.status)&&!['approve','approved'].includes(c.delivery_status??"")?[{key:`delivery-${c.contract_id}`,title:c.title,label:c.opportunity_type==="internship"?"مهلت پایان کارآموزی":"مهلت تحویل",date:c.delivery_deadline,to:`/seeker/collabs/${c.contract_id}`}]:[]);
  for(const a of agreementDetails.data??[]){
    const request=requests.find(r=>r.collabId===String(a.id));
    const to=request?`/seeker/requests/${request.id}`:`/seeker/collabs/${a.id}`;
    if(a.status==="awaiting_job_seeker_approval"&&a.seeker_decision_deadline&&request&&needsSeekerDecision(request)) deadlines.push({key:`decision-${a.id}`,title:a.title,label:"مهلت تأیید شرایط",date:a.seeker_decision_deadline,to});
    if(a.status==="awaiting_parent_approval"&&a.parent_decision_deadline) deadlines.push({key:`parent-${a.id}`,title:a.title,label:"مهلت تأیید والد",date:a.parent_decision_deadline,to});
    if(a.status==="awaiting_employer_payment"&&a.payment_deadline) deadlines.push({key:`payment-${a.id}`,title:a.title,label:"مهلت پرداخت کارفرما",date:a.payment_deadline,to});
  }
  const firstTime=applications.isSuccess&&contracts.isSuccess&&applications.requests.length===0&&cards.length===0;
  const listReady=applications.isSuccess&&contracts.isSuccess;
  const queries=[identity,applications,contracts,recommendations,agreementDetails,wallet];
  const errors=queries.some(q=>q.isError);
  const recommended:HomeItem[]=(recommendations.data?.data??[]).map(ad=>({key:ad.id,title:ad.title,subtitle:[ad.employerName,ad.budget!==undefined?formatToman(ad.budget):ad.stipend!==undefined?formatToman(ad.stipend):null].filter(Boolean).join(" · "),to:ad.detailPath??`/seeker/ads/${ad.id}`,recommendationReasons:ad.recommendationReasons,badge:typeof ad.matchPercent==="number"?`تطابق ${numberText(ad.matchPercent)}٪`:undefined,icon:ad.kind==="internship"?GraduationCap:BriefcaseBusiness,tone:"blue"}));
  return <div className="dh-home">
    {identity.data?.parent_approval_required===true&&identity.data.parent_connected===false&&<div className="dh-notice" role="status">برای شروع همکاری لازم است حساب والد یا سرپرست شما به حساب کاربری‌تان متصل باشد.</div>}
    <HomeHero role="seeker" name={(identity.data?.fullName||(user?.role !== "admin" ? user?.fullName : undefined)||"").split(" ")[0]} firstTime={firstTime} subtitle={firstTime?"پروفایل خود را تکمیل کنید و اولین فرصت همکاری را پیدا کنید.":"فرصت‌های کاری، درخواست‌ها و همکاری‌هایتان را از همین‌جا دنبال کنید."} primary={{label:firstTime?"تکمیل پاسپورت مهارتی":"جست‌وجوی آگهی",to:firstTime?"/seeker/passport":"/seeker/ads"}} secondary={{label:firstTime?"جست‌وجوی آگهی":"مشاهده درخواست‌های من",to:firstTime?"/seeker/ads":"/seeker/requests"}}/>
    <HomeLoadNotice error={errors} refreshing={queries.some(q=>q.isFetching)} onRetry={()=>queries.forEach(q=>void q.refetch())}/>
    <HomeStats stats={[
      {label:"موجودی کیف پول",value:countText(balance),caption:wallet.isPending?"در حال دریافت موجودی...":balance===undefined?"موجودی دریافت نشده است":"تومان · موجودی قابل برداشت",icon:Wallet,tone:"pink"},
      {label:"درخواست‌های فعال",value:countText(listReady?waiting.length:undefined),caption:"درخواست‌های در جریان",icon:ClipboardList,tone:"blue",to:"/seeker/requests"},
      {label:"همکاری فعال",value:countText(contracts.isSuccess?active.length:undefined),caption:"همکاری‌های در جریان",icon:BriefcaseBusiness,tone:"gray",to:"/seeker/collabs"},
      {label:"تأیید والد",value:countText(contracts.isSuccess?waitingParent.length:undefined),caption:"در انتظار بررسی والد",icon:ShieldCheck,tone:"pink",to:"/seeker/collabs"},
    ]}/>
    <HomeActions items={actions} loading={applications.isPending||contracts.isPending} error={applications.isError||contracts.isError} firstTime={firstTime} starter={[{key:"passport",title:"پاسپورت مهارتی خود را تکمیل کنید",subtitle:"معرفی شخصی، مهارت‌ها و نمونه‌کارها",to:"/seeker/passport",icon:UserRound,tone:"pink"},{key:"ads",title:"اولین آگهی مناسب خود را پیدا کنید",subtitle:"مشاهده فرصت‌های کاری و کارآموزی",to:"/seeker/ads",icon:Search,tone:"blue"},{key:"requests",title:"درخواست‌هایتان را پیگیری کنید",subtitle:"وضعیت بررسی و تأیید شرایط همکاری",to:"/seeker/requests",icon:ClipboardList,tone:"gray"}]}/>
    <div className="dh-columns"><HomePanel title="آگهی‌های پیشنهادی" icon={BriefcaseBusiness} link={{label:"همه پیشنهادها",to:"/seeker/ads?tab=recommended"}}>{recommendations.data?.ageUnavailable && <p className="text-caption text-text-secondary">اطلاعات سن در دسترس نیست؛ فقط پیشنهادهای مهارتی نمایش داده می‌شوند.</p>}<HomeList items={recommended} empty={recommendations.isPending?"در حال دریافت پیشنهادها...":recommendations.isError?"دریافت آگهی‌های پیشنهادی ناموفق بود.":"در حال حاضر آگهی پیشنهادی وجود ندارد."}/></HomePanel><HomeDeadlines items={deadlines} loading={contracts.isPending||agreementDetails.isPending} error={contracts.isError||agreementDetails.isError} calendar="/seeker/calendar"/></div>
  </div>;
}
