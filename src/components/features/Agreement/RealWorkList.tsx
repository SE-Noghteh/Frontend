import { WorkflowHero } from "./WorkflowHero";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowLeft, BriefcaseBusiness, CheckCircle2, ClipboardList, Clock3 } from "lucide-react";
import { TabPills } from "@/components/ui/TabPills";
import { SectionCard } from "@/components/ui/SectionCard";
import { toPersianDigits } from "@/utils/toPersianDigits";
import { listWork, workKey, workLabel, workToken, type WorkPhase } from "@/services/Collaboration/workApi";

type Filter = "all" | "active" | "completed" | "other";
const tabs: {value:Filter;label:string}[] = [
 {value:"all",label:"همه"},{value:"active",label:"در جریان"},
 {value:"completed",label:"تکمیل‌شده"},{value:"other",label:"سایر وضعیت‌ها"}
];
function group(status:string):Exclude<Filter,"all"> {
 if(status === "completed") return "completed";
 if(["cancelled","cancelled_by_employer","cancelled_by_job_seeker","parent_rejected","job_seeker_rejected","expired"].includes(status)) return "other";
 return "active";
}
export default function RealWorkList({role,phase}:{role:"employer"|"seeker";phase:WorkPhase}) {
 const [filter,setFilter]=useState<Filter>("all");
 const q=useQuery({queryKey:workKey(role,phase),queryFn:()=>listWork(role,phase),enabled:!!workToken(role),retry:false,refetchInterval:8000});
 const isCollabs=phase==="collaborations";
 const items=q.data??[];
 const visible=items.filter(a=>filter==="all"||group(a.status)===filter);
 const color=role==="seeker"?"bg-peach-7 text-peach-2":"bg-green-7 text-green-2";
 if(!workToken(role)) return <SectionCard>برای مشاهده اطلاعات وارد حساب شوید.</SectionCard>;
 return <section className="flex flex-col gap-4">
  {isCollabs&&<>
   <WorkflowHero kind="collabs" role={role}/>
   <TabPills tabs={tabs} value={filter} onChange={setFilter} ariaLabel="وضعیت همکاری‌ها" variant="filter" filterColor={role==="seeker"?"peach":"green"}/>
  </>}
  {q.isPending?<SectionCard><p role="status">در حال دریافت اطلاعات...</p></SectionCard>:q.isError?<SectionCard><div role="alert"><p className="text-error">دریافت اطلاعات ناموفق بود.</p><button className="mt-3 cursor-pointer font-bold text-blue underline" onClick={()=>void q.refetch()}>تلاش مجدد</button></div></SectionCard>:<>
   {isCollabs&&<p className="text-label text-text-secondary">{toPersianDigits(visible.length)} همکاری</p>}
   {visible.length===0?<SectionCard><p className="py-4 text-center text-text-secondary">{items.length===0?"هنوز همکاری یا قراردادی ثبت نشده است.":"موردی با این وضعیت پیدا نشد."}</p></SectionCard>:
   <div className="grid gap-4 lg:grid-cols-2">{visible.map(a=>{
    const state=group(a.status); const StatusIcon=state==="completed"?CheckCircle2:state==="other"?ClipboardList:Clock3;
    return <article key={a.id} className="flex flex-col gap-4 rounded-2xl border border-border-soft bg-white p-5 shadow-[0_2px_10px_rgba(38,35,33,0.04)]">
     <div className="flex items-center justify-between gap-3"><span className={`grid size-11 place-items-center rounded-xl ${color}`}><BriefcaseBusiness size={23}/></span><span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-caption ${state==="completed"?"bg-green-7 text-green-2":"bg-background-page text-text-secondary"}`}><StatusIcon size={15}/>{workLabel(a.status)}</span></div>
     <h2 className="text-card-title font-bold text-text-primary">{a.title}</h2>
     <Link className="mt-auto flex items-center justify-center gap-2 rounded-xl border border-blue p-3 text-label font-bold text-blue transition-colors hover:bg-background-page" to={`/${role}/${phase==="agreements"?"agreements":"collabs"}/work/${a.id}`}>{isCollabs?"مشاهده همکاری":"بررسی قرارداد"} <ArrowLeft size={16}/></Link>
    </article>;
   })}</div>}
  </>}
 </section>;
}
