import { useSeekerAgreements } from "@/hooks/useSeekerCollaboration";
import { settlementPreviewFromApi } from "@/services/Collaboration/settlementPreview";
import { useState } from "react";
import { BriefcaseBusiness, CalendarDays, Check, FileText, MessageCircle, Pencil, Plus, ShieldCheck, Star, UserRound } from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb/Breadcrumb";
import { SectionCard } from "@/components/ui/SectionCard";
import { PassportAvatar } from "@/components/features/SeekerPassport/PassportAvatar";
import { Button, ButtonLink } from "@/components/ui/Button";
import { TabPills } from "@/components/ui/TabPills";
import { useAuthStore } from "@/store/auth/useAuthStore";
import { useSeekerPassport } from "@/hooks/useSeekerPassport";
import { formatJalaliDate } from "@/utils/formatToman";
import type { PortfolioItem } from "@/services/Seeker/seekerPassportApi";
import { ActivitySection, CollaborationList, DataState, Empty, PortfolioGrid, RatingCard, ReviewList, SkillsSection, SummaryCards, fa } from "@/components/features/SeekerPassport/PassportSections";
import { AboutDialog, PortfolioDetails, PortfolioEditor } from "@/components/features/SeekerPassport/PortfolioDialogs";

type Tab="overview"|"portfolio"|"collaborations"|"reviews";
type ModalState={kind:"about"}|{kind:"add"}|{kind:"view"|"edit";item:PortfolioItem};
export default function SeekerPassportPage(){
  const agreements=useSeekerAgreements();
  const previewCollabs=(agreements.isError?[]:agreements.data??[]).filter(a=>!!settlementPreviewFromApi(a));
  const [tab,setTab]=useState<Tab>("overview");const [modal,setModal]=useState<ModalState|null>(null);
  const user=useAuthStore(s=>s.user);const q=useSeekerPassport();
  const identity=q.identity.data;
  const name=[identity?.first_name,identity?.last_name].filter(Boolean).join(" ")||user?.fullName||"کارجو";
  const verifiedNames=new Set((q.skills.data??[]).map(skill=>skill.name));
  const declaredOnly=(q.declared.data??[]).filter(skill=>!verifiedNames.has(skill));
  const portfolio=q.portfolio.data?.items??[];const collaborations=q.collaborations.data??[];const reviews=q.reviews.data??[];
  const tabs:{value:Tab;label:string}[]=[{value:"overview",label:"نمای کلی"},{value:"portfolio",label:`نمونه‌کارها${q.portfolio.data?` (${fa(portfolio.length,0)})`:""}`},{value:"collaborations",label:`سوابق همکاری${q.collaborations.data?` (${fa(collaborations.length,0)})`:""}`},{value:"reviews",label:`نظرها${q.reviews.data?` (${fa(reviews.length,0)})`:""}`}];
  const close=()=>setModal(null);
  const showPortfolio=tab==="overview"||tab==="portfolio",showCollabs=tab==="overview"||tab==="collaborations",showReviews=tab==="overview"||tab==="reviews";
  return <div dir="rtl" className="flex min-w-0 flex-col gap-4 lg:gap-5">
    <Breadcrumb items={[{label:"پاسپورت مهارتی",to:"/seeker/passport"},{label:tabs.find(t=>t.value===tab)?.label??"نمای کلی"}]}/>
    <section className="overflow-hidden rounded-2xl border border-border-soft bg-white shadow-sm">
      <div className="relative h-16 overflow-hidden bg-blue sm:h-24" aria-hidden="true">
        <span className="absolute -top-14 left-[6%] size-40 rounded-full bg-ocean-blue opacity-60"/>
        <span className="absolute left-[24%] top-3 size-10 rounded-full bg-brand-peach sm:size-12"/>
        <span className="absolute -bottom-12 left-[38%] size-24 rounded-full bg-peach-4 opacity-55"/>
      </div>
      <div className="relative flex flex-col items-start gap-1.5 px-4 pb-4 sm:px-5">
        <div className="relative z-10 -mt-8">
          <PassportAvatar key={user?.id ?? "no-account"} accountId={user?.role === "jobseeker" ? user.id : undefined} name={name}/>
        </div>
        <h1 style={{ margin: 0, fontSize: "var(--text-section-title)", fontWeight: 700, letterSpacing: "normal", lineHeight: 1.4 }} className="break-words max-w-full">{name}</h1>
        <p className="text-caption text-text-secondary">کارجو{identity?.created_at?` · عضو از ${formatJalaliDate(identity.created_at)}`:""}</p>
        <DataState query={q.identity}>
          <div className="flex flex-wrap gap-2">
            {identity?.admin_approved===true&&<span className="inline-flex items-center gap-1 rounded-md bg-success-soft px-2 py-1 text-caption text-success"><Check size={14}/>هویت تأییدشده</span>}
            {identity?.parent_connected===true&&identity.admin_approved_parent===true&&<span className="inline-flex items-center gap-1 rounded-md bg-success-soft px-2 py-1 text-caption text-success"><ShieldCheck size={14}/>والد تأییدشده</span>}
          </div>
        </DataState>
      </div>
    </section>
    <SummaryCards collaborations={q.collaborations.isSuccess?q.collaborations.data:undefined} reviews={q.reviews.isSuccess?q.reviews.data:undefined}/>
    <TabPills<Tab> tabs={tabs} value={tab} onChange={setTab} ariaLabel="بخش‌های پاسپورت مهارتی"/>
    <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,2.4fr)_minmax(210px,1fr)]">
      <div className="flex min-w-0 flex-col gap-4">
        {tab==="overview"&&<>
          <SectionCard><div className="mb-3 flex items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-body font-bold"><span className="grid size-8 place-items-center rounded-full bg-brand-peach-soft text-error"><UserRound size={16}/></span>درباره من</h2><Button size="sm" variant="text" startIcon={<Pencil size={14}/>} disabled={!q.about.isSuccess} onClick={()=>setModal({kind:"about"})}>ویرایش</Button></div><DataState query={q.about}>{q.about.data?.trim()?<p className="whitespace-pre-wrap break-words text-label leading-7">{q.about.data}</p>:<Empty>هنوز معرفی کوتاهی ثبت نکرده‌ای.</Empty>}</DataState></SectionCard>
          <SectionCard title="پاسپورت مهارتی" icon={<ShieldCheck size={16}/>}><DataState query={q.skills}><SkillsSection skills={q.skills.data??[]}/></DataState><div className="mt-4 border-t border-border-soft pt-3"><h3 className="mb-2 text-label font-bold">مهارت‌های خوداظهاری</h3><DataState query={q.declared}>{q.skills.isSuccess ? (declaredOnly.length ? <div className="flex flex-wrap gap-2">{declaredOnly.map(skill=><span key={skill} className="rounded-md bg-green-8 px-2.5 py-1 text-caption text-green-2">{skill} · خوداظهاری</span>)}</div> : <p className="text-caption text-text-secondary">مهارت خوداظهاریِ جدا از مهارت‌های تأییدشده وجود ندارد.</p>) : <p className="text-caption text-text-secondary">برای تفکیک مهارت‌ها، ابتدا اطلاعات مهارت‌های تأییدشده باید دریافت شود.</p>}</DataState></div></SectionCard>
          <SectionCard title="فعالیت در ۱۲ ماه اخیر" icon={<CalendarDays size={16}/>}><DataState query={q.activity}>{q.activity.data&&<ActivitySection activity={q.activity.data}/>}</DataState></SectionCard>
        </>}
        {showPortfolio&&<SectionCard><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-body font-bold"><span className="grid size-8 place-items-center rounded-full bg-brand-peach-soft text-error"><FileText size={16}/></span>نمونه‌کارها</h2><Button size="sm" startIcon={<Plus size={16}/>} disabled={!q.portfolio.isSuccess} onClick={()=>setModal({kind:"add"})}>افزودن نمونه‌کار</Button></div><DataState query={q.portfolio}>{q.portfolio.data&&<p className="mb-4 text-caption text-text-secondary">{fa(q.portfolio.data.project_count,0)} نمونه از همکاری‌های تکمیل‌شده · {fa(q.portfolio.data.personal_count,0)} نمونه شخصی</p>}<PortfolioGrid items={tab==="overview"?portfolio.slice(0,6):portfolio} onView={item=>setModal({kind:"view",item})}/>{tab==="overview"&&portfolio.length>6&&<Button size="sm" variant="text" className="mt-3" onClick={()=>setTab("portfolio")}>مشاهده همه نمونه‌کارها</Button>}</DataState></SectionCard>}
        {showCollabs&&previewCollabs.length>0&&<SectionCard title="همکاری‌های در انتظار ثبت سابقه"><div className="flex flex-col gap-3"><p className="text-caption text-text-secondary">سابقه این همکاری‌ها پس از تکمیل ثبت نهایی در پاسپورت نمایش داده می‌شود.</p>{previewCollabs.map(a=><div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-soft p-3"><span className="text-label font-medium">{a.title}</span><ButtonLink variant="secondary" size="sm" to={`/seeker/collabs/${a.id}`}>مشاهده همکاری</ButtonLink></div>)}</div></SectionCard>}
        {showCollabs&&<SectionCard><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-body font-bold"><span className="grid size-8 place-items-center rounded-full bg-brand-peach-soft text-error"><BriefcaseBusiness size={16}/></span>سوابق همکاری</h2>{tab==="overview"&&collaborations.length>4&&<Button size="sm" variant="text" onClick={()=>setTab("collaborations")}>مشاهده همه {fa(collaborations.length,0)} همکاری</Button>}</div><DataState query={q.collaborations}><CollaborationList items={tab==="overview"?collaborations.slice(0,4):collaborations}/></DataState></SectionCard>}
        {showReviews&&<SectionCard><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-body font-bold"><span className="grid size-8 place-items-center rounded-full bg-brand-peach-soft text-error"><MessageCircle size={16}/></span>نظر کارفرماها</h2>{tab==="overview"&&reviews.length>3&&<Button size="sm" variant="text" onClick={()=>setTab("reviews")}>مشاهده همه نظرها</Button>}</div><DataState query={q.reviews}><ReviewList items={tab==="overview"?reviews.slice(0,3):reviews}/></DataState></SectionCard>}
      </div>
      <aside className="min-w-0 space-y-3"><DataState query={q.reviews}><RatingCard reviews={reviews}/></DataState>{q.reviews.isError&&<SectionCard title="امتیازها" icon={<Star size={16}/>}>امتیازها در دسترس نیستند.</SectionCard>}</aside>
    </div>
    {modal?.kind==="about"&&<AboutDialog initial={q.about.data??""} onClose={close}/>}
    {modal?.kind==="add"&&<PortfolioEditor key="add" existing={portfolio} onClose={close}/>}
    {modal?.kind==="edit"&&<PortfolioEditor key={`edit-${modal.item.id}`} item={modal.item} existing={portfolio} onClose={close}/>}
    {modal?.kind==="view"&&<PortfolioDetails key={modal.item.id} item={modal.item} onClose={close} onEdit={()=>setModal({kind:"edit",item:modal.item})}/>}
  </div>;
}
