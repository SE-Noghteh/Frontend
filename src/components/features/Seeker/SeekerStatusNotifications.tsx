import { Bell, ChevronLeft } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useSeekerRequests, useSeekerCollaborationCards } from "@/hooks/useSeekerCollaboration";
import { needsSeekerDecision, isRequestPhase, withContractState } from "@/services/Seeker/seekerRequestLifecycle";
import { agreementView } from "@/services/Seeker/seekerAgreementView";
import { toPersianDigits } from "@/utils/toPersianDigits";

type Update={key:string;title:string;message:string;to:string;action:boolean};
export function SeekerStatusNotifications(){
  const [open,setOpen]=useState(false);
  const root=useRef<HTMLDivElement>(null),button=useRef<HTMLButtonElement>(null);
  const location=useLocation();
  const requests=useSeekerRequests(),collabs=useSeekerCollaborationCards();
  const cards=collabs.data?.data??[];
  const updates:Update[]=[];
  for(const request of requests.requests){
    const r=withContractState(request,cards);
    if(!isRequestPhase(r.contractStatus))continue;
    if(needsSeekerDecision(r))updates.push({key:`request-${r.id}`,title:r.title,message:"پذیرفته‌شده؛ نیازمند تأیید شما",to:`/seeker/requests/${r.id}`,action:true});
    else if(r.pendingChange)updates.push({key:`request-${r.id}`,title:r.title,message:r.pendingParentChange?"در انتظار تأیید والد برای تغییر شرایط":"در حال بررسی تغییر شرایط",to:`/seeker/requests/${r.id}`,action:false});
    else if(r.status==="rejected"||r.status==="closed"||r.contractStatus==="job_seeker_rejected")updates.push({key:`request-${r.id}`,title:r.title,message:r.contractStatus==="job_seeker_rejected"?"شرایط همکاری را نپذیرفتید":"درخواست رد یا بسته شد",to:`/seeker/requests/${r.id}`,action:false});
  }
  for(const c of cards){
    if(isRequestPhase(c.status))continue;
    const view=agreementView(c,!!c.settlementPreview);
    const label=c.pendingParentChange?"در انتظار تأیید والد برای تغییر شرایط":c.status==="awaiting_parent_approval"?"در انتظار تأیید والد":c.status==="parent_rejected"?"تأییدنشده توسط والد":c.status==="awaiting_employer_payment"?"تأییدهای لازم ثبت شده؛ در انتظار پرداخت کارفرما":view.label;
    updates.push({key:`collab-${c.contract_id}`,title:c.title,message:label,to:`/seeker/collabs/${c.contract_id}`,action:!c.pendingChange&&view.label==="درخواست اصلاح"});
  }
  updates.sort((a,b)=>Number(b.action)-Number(a.action));
  const count=updates.filter(u=>u.action).length;
  useEffect(()=>{setOpen(false);},[location.key]);
  useEffect(()=>{if(!open)return;const outside=(e:PointerEvent)=>{if(e.target instanceof Node&&!root.current?.contains(e.target))setOpen(false);};const escape=(e:KeyboardEvent)=>{if(e.key==="Escape"){setOpen(false);button.current?.focus();}};document.addEventListener("pointerdown",outside);document.addEventListener("keydown",escape);return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",escape);};},[open]);
  return <div ref={root} className="relative"><button ref={button} type="button" aria-label={count?`اعلان‌ها؛ ${toPersianDigits(count)} مورد نیازمند اقدام`:"اعلان‌ها"} aria-expanded={open} onClick={()=>setOpen(v=>!v)} className="relative grid size-10 place-items-center rounded-xl border border-border-decorative bg-white text-text-secondary hover:bg-surface-hover lg:size-[52px]"><Bell size={20}/>{count>0&&<span className="absolute -end-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-error px-1 text-[10px] font-bold text-white">{toPersianDigits(count)}</span>}</button>
    {open&&<section aria-label="اعلان‌های وضعیت" className="fixed inset-x-4 top-[84px] z-50 max-h-[65dvh] sm:absolute sm:left-0 sm:right-auto sm:top-full sm:mt-2 sm:w-[min(320px,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-border-soft bg-white p-3 shadow-xl"><h2 className="mb-1 text-label font-bold">پیگیری وضعیت‌ها</h2><p className="mb-2 text-caption text-text-secondary">آخرین وضعیت درخواست‌ها و همکاری‌ها</p>{(requests.isPending||collabs.isPending)&&<p className="p-2 text-caption">در حال دریافت اطلاعات...</p>}{(requests.isError||collabs.isError)&&<p className="p-2 text-caption text-error">بخشی از وضعیت‌ها در دسترس نیست. <button type="button" className="underline" onClick={()=>{void requests.refetch();void collabs.refetch();}}>تلاش مجدد</button></p>}{!updates.length&&!requests.isPending&&!collabs.isPending&&!requests.isError&&!collabs.isError&&<p className="p-2 text-caption text-text-secondary">موردی برای پیگیری وجود ندارد.</p>}{updates.map(u=><Link key={u.key} to={u.to} onClick={()=>setOpen(false)} className="flex items-center justify-between gap-2 rounded-lg border-b border-border-soft p-2.5 hover:bg-surface-hover"><span className="min-w-0"><span className="block break-words text-label font-medium">{u.title}</span><span className={`mt-1 block text-caption ${u.action?"font-bold text-warning":"text-text-secondary"}`}>{u.message}</span></span><ChevronLeft size={16} className="shrink-0"/></Link>)}</section>}
  </div>;
}
