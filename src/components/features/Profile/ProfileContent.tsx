import { SeekerPhoneChange } from "./SeekerPhoneChange";
import { usePassportQuery } from "@/hooks/useSeekerPassport";
import { getAboutMe } from "@/services/Seeker/seekerPassportApi";
import { AboutDialog } from "@/components/features/SeekerPassport/PortfolioDialogs";
import { PassportAvatar } from "@/components/features/SeekerPassport/PassportAvatar";
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { UserRound, FileText, Bell, Headphones, ArrowLeft, LockKeyhole, Building2 } from 'lucide-react';
import { Breadcrumb } from '@/components/shared/Breadcrumb/Breadcrumb';
import { SectionCard } from '@/components/ui/SectionCard';
import { getRoleToken } from '@/services/api/session';
import { fetchProfile, type ProfileRole } from '@/services/Profile/profileApi';
import { fields, type Field } from './profileFields';

function LockedFields({ items, seeker }: { items: Field[]; seeker: boolean }) {
  return <div className="grid grid-cols-1 gap-x-4 gap-y-6 md:grid-cols-2">{items.map(({label,value,wide,startRow}) => <div key={label} className={`flex min-w-0 flex-col gap-2 text-label font-medium ${wide ? 'md:col-span-2' : startRow ? 'md:col-start-1' : ''}`}><span>{label}</span><div className={`flex min-h-11 select-none cursor-default items-center justify-between gap-2 rounded-lg border border-ocean-5 px-3 text-text-secondary ${seeker ? 'bg-charcoal-4/20' : 'bg-background-page'}`}><span className="min-w-0 break-words">{value || '—'}</span><LockKeyhole size={15} className="shrink-0" aria-hidden="true"/></div></div>)}</div>;
}
function Notifications({ role, accountKey }: { role: ProfileRole;accountKey:string }) {
  const labels = role === 'seeker' ? ['وضعیت درخواست‌ها','پیام‌های جدید','یادآوری مهلت‌ها (پیامک)','خبرنامه و پیشنهادها'] : ['اعلان درخواست‌های جدید','یادآوری مهلت‌ها (پیامک)','خبرنامه و پیشنهادها'];
  const storageKey="noghteh:notification-preferences:"+accountKey;const [enabled,setEnabled]=useState<boolean[]>(()=>{try{const saved=JSON.parse(localStorage.getItem(storageKey)??"null");if(Array.isArray(saved)&&saved.length===labels.length&&saved.every(x=>typeof x==="boolean"))return saved;}catch{}return labels.map((_,i)=>i<2);});const [saveError,setSaveError]=useState(false);
  function toggle(i:number){const next=enabled.map((v,j)=>i===j?!v:v);try{localStorage.setItem(storageKey,JSON.stringify(next));setEnabled(next);setSaveError(false);}catch{setSaveError(true);}}
  return <div>{labels.map((label,i) => <div key={label} className="flex items-center justify-between gap-4 py-3 text-label"><span>{label}</span><button type="button" role="switch" aria-checked={enabled[i]} aria-label={label} onClick={()=>toggle(i)} className={`relative h-6 w-10 cursor-pointer shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue ${enabled[i] ? 'bg-blue' : role === 'seeker' ? 'bg-ocean-6' : 'bg-charcoal-4'}`}><span aria-hidden="true" className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-all ${enabled[i] ? 'left-1' : 'left-5'}`}/></button></div>)}<p className="text-caption">{saveError?"ذخیره تنظیمات ناموفق بود.":"تنظیمات فعلاً در همین مرورگر ذخیره می‌شود."}</p></div>;
}
function EmployerIntroduction({ initial, accountKey }: { initial: string; accountKey: string }) {
  const storageKey = `zedlancer:business-introduction:${accountKey}`;
  const [saved, setSaved] = useState(() => { try { return localStorage.getItem(storageKey) ?? initial; } catch { return initial; } });
  const [draft, setDraft] = useState(saved);
  const [error, setError] = useState(false);
  function save() { try { localStorage.setItem(storageKey, draft); setSaved(draft); setError(false); } catch { setError(true); } }
  return <div className="space-y-3">
    <p className="text-caption text-text-secondary">معرفی کسب‌وکار در همین مرورگر ذخیره می‌شود.</p>
    <label htmlFor="employer-introduction" className="block text-label font-medium">درباره کسب‌وکار</label>
    <textarea id="employer-introduction" value={draft} onChange={event => setDraft(event.target.value)} maxLength={1000} rows={5} placeholder="کمی درباره کسب‌وکار و فرصت‌های همکاری توضیح دهید..." className="w-full resize-y rounded-xl border border-ocean-5 bg-white p-3 text-label focus-visible:outline-2 focus-visible:outline-green-3" />
    <div className="flex flex-wrap items-center justify-between gap-2 text-caption text-text-secondary"><span aria-live="polite">{draft.length.toLocaleString('fa-IR')} / ۱۰۰۰</span><span>{error ? "ذخیره ناموفق بود." : draft === saved ? "ذخیره در همین مرورگر" : "تغییرات ذخیره نشده"}</span></div>
    <button type="button" onClick={save} disabled={draft === saved} className="w-full cursor-pointer rounded-xl bg-green-8 px-4 py-3 font-medium text-green-2 disabled:cursor-not-allowed disabled:opacity-60 md:w-auto">ذخیره معرفی</button>
  </div>;
}
function SeekerIntroduction(){const q=usePassportQuery("about",getAboutMe);const [open,setOpen]=useState(false);return <div className="space-y-3">{q.isError?<p role="alert">دریافت معرفی ناموفق بود. <button onClick={()=>void q.refetch()}>تلاش مجدد</button></p>:q.isPending?<p>در حال دریافت معرفی…</p>:<p className="whitespace-pre-wrap break-words">{q.data||"هنوز درباره خودتان توضیحی ثبت نکرده‌اید."}</p>}<button disabled={!q.isSuccess} className="cursor-pointer rounded-lg bg-peach-8 px-4 py-2 font-bold" onClick={()=>setOpen(true)}>ویرایش معرفی</button>{open&&<AboutDialog initial={q.data??""} onClose={()=>setOpen(false)}/>}</div>;}
export default function ProfileContent({ role }: { role: ProfileRole }) {
  const token = getRoleToken(role === 'seeker' ? 'jobseeker' : 'employer');
  const query = useQuery({queryKey:['account-profile',role,token],queryFn:({signal})=>fetchProfile(role,token!,signal),enabled:!!token,retry:false,staleTime:0,gcTime:0});
  const title = role === 'seeker' ? 'پروفایل' : 'پروفایل کارفرما';
  const tone = role === 'seeker' ? '[&_[data-section-card-icon]]:bg-peach-8 [&_[data-section-card-icon]]:text-peach-2' : '[&_[data-section-card-icon]]:bg-green-8 [&_[data-section-card-icon]]:text-green-2';
  const card = `${tone} !rounded-2xl md:!p-6`;
  const data = query.data;
  const model = data ? fields(data.kind,data.data) : null;
  return <div dir="rtl" className="flex flex-col gap-5 pb-4">
    <Breadcrumb items={[{label:'خانه',to:`/${role}`},{label:title}]} />
    <header><h1 className="text-page-title font-bold">{title}</h1><p className="mt-2 text-caption text-text-secondary">اطلاعات ثبت‌نام، مشخصات حساب و اعلان‌ها</p></header>
    <aside className={`relative isolate overflow-hidden rounded-3xl border p-5 md:p-6 ${role === 'seeker' ? 'border-peach-6 bg-peach-8' : 'border-green-6 bg-green-8'}`}>
      <div aria-hidden="true" className="pointer-events-none absolute -left-12 -top-20 -z-10 size-56 rounded-full border-[24px] border-white/50" />
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white shadow-sm"><Headphones size={24}/></span>
        <div className="min-w-0 flex-1"><h2 className="font-bold">نیاز به اصلاح اطلاعات داری؟</h2><p className="mt-1 text-caption text-text-secondary">برای حفظ امنیت حساب، برای اصلاح مشخصات هویتی ثبت‌نام با پشتیبانی در ارتباط باش.</p></div>
        <Link to={`/${role}/tickets?category=account`} className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-4 py-2 text-label font-bold shadow-sm hover:shadow-md">ثبت تیکت <ArrowLeft size={16}/></Link>
      </div>
    </aside>
    {!token || query.isError ? <SectionCard><p role="alert">دریافت اطلاعات پروفایل ممکن نیست.</p><button type="button" disabled={!token} onClick={()=>void query.refetch()} className="mt-3 cursor-pointer disabled:cursor-not-allowed rounded-lg bg-blue px-4 py-2 text-white disabled:opacity-50">تلاش مجدد</button></SectionCard> : query.isPending || !model || !data ? <p role="status">در حال دریافت اطلاعات...</p> : <>
      <div className={`flex items-center gap-4 rounded-3xl p-5 ${role === 'seeker' ? 'bg-peach-8' : 'bg-green-8'}`}>
        <PassportAvatar key={`${data.kind}:${String(data.data.id)}`} kind={data.kind} accountId={String(data.data.id)} name={String(data.data.company_name || [data.data.first_name, data.data.last_name].filter(Boolean).join(' ') || title)}/>
        <div><h2 className="font-bold">تصویر پروفایل</h2><p className="mt-1 text-caption text-text-secondary">تصویر در همین مرورگر ذخیره می‌شود.</p></div>
      </div>
      {data.partial && <p role="status" className="rounded-lg bg-warning-soft p-3 text-warning">بخشی از اطلاعات ثبت‌نام دریافت نشد.</p>}
      <SectionCard title="اطلاعات اصلی" icon={<UserRound size={18}/>} className={card}><LockedFields items={model.personal} seeker={role === 'seeker'}/></SectionCard>
      <SectionCard title={model.minor?'اطلاعات تماس و والد':'اطلاعات تماس'} icon={<FileText size={18}/>} className={card}><LockedFields items={model.contact} seeker={role === 'seeker'}/>{role === "seeker" && token && <SeekerPhoneChange key={token} token={token}/>}</SectionCard>
      {role === "seeker" && <SectionCard title="درباره من" icon={<UserRound size={18}/>} className={card}><SeekerIntroduction/></SectionCard>}
      {role === 'employer' && <SectionCard title="معرفی کسب‌وکار" icon={<Building2 size={18}/>} className={card}><EmployerIntroduction accountKey={`${data.kind}:${String(data.data.id)}`} key={`${data.kind}:${String(data.data.id)}`} initial={typeof data.data.about_business === 'string' ? data.data.about_business : ''}/></SectionCard>}
      <SectionCard title="اعلان‌ها" icon={<Bell size={18}/>} className={card}><Notifications key={data.kind+":"+data.data.id} role={role} accountKey={data.kind+":"+data.data.id}/></SectionCard>
    </>}
  </div>;
}
