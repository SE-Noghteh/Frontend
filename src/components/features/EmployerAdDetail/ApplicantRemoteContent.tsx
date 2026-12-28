import { Download, ExternalLink, File, ShieldCheck, Star, ChevronLeft, Image as ImageIcon, FolderOpen, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { Dialog } from "@/components/ui/Dialog";
import { getApplicantPortfolio, getApplicantExtras, getApplicantPortfolioAttachment } from "@/services/Employer/applicationApi";
import { Button } from "@/components/ui/Button";
import { useToastStore } from "@/store/ui/useToastStore";
import type { EmployerReview } from "@/services/Seeker/seekerPassportApi";
import type { ApplicantPortfolioItem, ApplicantResumeData } from "@/services/Employer/applicationApi";

export const faNumber = (value?: number | null, suffix = "") => typeof value === "number" && Number.isFinite(value) ? `${value.toLocaleString("fa-IR", { maximumFractionDigits: 1 })}${suffix}` : "—";

export function ApplicantLoadState({ pending, error, retry }: { pending: boolean; error?: Error | null; retry: () => void }) {
  if (pending) return <p role="status" className="rounded-xl bg-background-page p-4 text-center text-caption text-text-secondary">در حال دریافت اطلاعات...</p>;
  if (error) return <div role="alert" className="flex flex-col gap-3 rounded-xl border border-border-soft p-3"><p className="text-caption text-error">{error.message}</p><Button variant="secondary" onClick={retry}>تلاش مجدد</Button></div>;
  return null;
}

function safeLink(value?: string, privateFile = false) {
  if (!value) return undefined;
  try { const url = new URL(value); return (privateFile ? url.protocol === "https:" : ["http:", "https:"].includes(url.protocol)) && !url.username && !url.password ? value : undefined; } catch { return undefined; }
}

function fileSize(size?: number) {
  if (typeof size !== "number" || !Number.isFinite(size) || size < 0) return "";
  if (size >= 1024 * 1024) return `${faNumber(size / (1024 * 1024))} مگابایت`;
  if (size >= 1024) return `${faNumber(size / 1024)} کیلوبایت`;
  return `${faNumber(size)} بایت`;
}
function portfolioDate(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat("fa-IR-u-ca-persian", {year:"numeric", month:"2-digit", day:"2-digit", timeZone:"Asia/Tehran"}).format(date) : "";
}
function sourceLabel(item: ApplicantPortfolioItem) {
  return item.source === "project" ? "حاصل همکاری در زدلنسر" : item.source === "personal" ? "نمونه‌کار شخصی" : "";
}
function PortfolioImage({href, name}: {href: string; name: string}) {
  const [failed, setFailed] = useState(false);
  return failed ? null : <img src={href} alt={name} onError={() => setFailed(true)} referrerPolicy="no-referrer" className="max-h-72 w-full rounded-lg bg-background-page object-contain" />;
}
type PortfolioFile = NonNullable<ApplicantPortfolioItem["files"]>[number];

// The API does not expose file IDs. Match the selected file by its metadata;
// for duplicates, use the stable object URL (without its expiring signature).
function sameObjectUrl(a?: string, b?: string) {
  if (!a || !b) return false;
  try {
    const first = new URL(a), second = new URL(b);
    return first.origin === second.origin && first.pathname === second.pathname;
  } catch { return false; }
}
function findFreshPortfolioFile(files: PortfolioFile[], selected: PortfolioFile) {
  const matching = files.filter(file => file.name === selected.name && file.size === selected.size && file.content_type === selected.content_type);
  if (matching.length === 1) return matching[0];
  const byUrl = matching.filter(file => sameObjectUrl(file.url, selected.url));
  return byUrl.length === 1 ? byUrl[0] : undefined;
}

function PortfolioDetails({initial, applicationId, token, onClose}: {initial: ApplicantPortfolioItem; applicationId?: number; token?: string | null; onClose: () => void}) {
  const remote = applicationId !== undefined;
  const localProject = remote && initial.browserOnly === true && initial.id < 0;
  const showToast = useToastStore(state => state.showToast);
  const [downloading, setDownloading] = useState<number | null>(null);

  async function downloadFile(file: PortfolioFile, index: number) {
    if (downloading !== null) return;
    if (remote && !token) {
      showToast({tone:"error", title:"برای دریافت فایل دوباره وارد حساب کارفرما شوید."});
      return;
    }
    // Open during the click, before awaiting a fresh signed URL, so browsers
    // do not block the download as an unsolicited popup.
    const target = window.open("", "_blank");
    if (!target) {
      showToast({tone:"error", title:"مرورگر اجازه باز کردن فایل را نداد."});
      return;
    }
    setDownloading(index);
    try {
      target.opener = null;
      let download = file;
      if (localProject) {
        download=await getApplicantPortfolioAttachment(applicationId!,initial.id,file,token);
      } else if (remote) {
        const items = await getApplicantPortfolio(applicationId!, token);
        const latest = items.find(candidate => candidate.id === initial.id);
        const freshFile = findFreshPortfolioFile(latest?.files ?? [], file);
        if (!freshFile) throw new Error("فایل موردنظر دیگر در دسترس نیست.");
        download = freshFile;
      }
      const href = safeLink(download.url, true);
      if (!href) throw new Error("دریافت فایل از سرور امکان‌پذیر نیست.");
      if (target.closed) return;
      const link = target.document.createElement("a");
      link.href = href;
      link.referrerPolicy = "no-referrer";
      link.rel = "noreferrer";
      link.download = download.name || "";
      target.document.body.append(link);
      link.click();
    } catch (error) {
      target.close();
      showToast({tone:"error", title: error instanceof Error ? error.message : "دریافت فایل امکان‌پذیر نبود."});
    } finally {
      setDownloading(null);
    }
  }
  // Request fresh signed URLs on opening. Never substitute a local file or edit a signed URL.
  const query = useQuery({queryKey:["employer-applicant-portfolio",token,applicationId],queryFn:({signal})=>getApplicantPortfolio(applicationId!,token,signal),enabled:remote && !localProject && !!token,retry:false,refetchOnMount:"always",refetchOnWindowFocus:"always"});
  const localQuery=useQuery({queryKey:["employer-applicant-extras",token,applicationId],queryFn:({signal})=>getApplicantExtras(applicationId!,token,signal),enabled:localProject&&!!token,retry:false,refetchOnMount:"always",refetchOnWindowFocus:"always"});
  const activeQuery=localProject?localQuery:query;
  const fresh=(localProject?localQuery.data?.portfolio:query.data)?.find(item=>item.id===initial.id);
  const item = remote ? fresh ?? initial : initial;
  const filesReady = !remote || (!!fresh && !!token && activeQuery.isSuccess && !activeQuery.isFetching);
  const missing = remote && !!token && activeQuery.isSuccess && !activeQuery.isFetching && !fresh;
  if(localProject && (!token||activeQuery.isError||missing))return createPortal(<Dialog isOpen title="جزئیات نمونه‌کار" onClose={onClose}><p className="p-3 text-caption text-text-secondary">دریافت اطلاعات نمونه‌کار امکان‌پذیر نیست.</p><Button variant="secondary" onClick={onClose}>بستن</Button></Dialog>,document.body);
  const fileItems = item.files ?? [];
  const links = item.links ?? [];
  const date = portfolioDate(item.created_at);
  const source = sourceLabel(item);
  return createPortal(<Dialog isOpen title="جزئیات نمونه‌کار" onClose={onClose} showCloseButton={false} className="md:max-w-[46rem] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
    <div dir="rtl" className="flex min-w-0 flex-col gap-5">
      <div className="flex items-start gap-3 rounded-xl bg-background-page p-4">
        <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-green-7 text-green-2"><FolderOpen size={23}/></div>
        <div className="min-w-0 flex-1"><h3 className="break-words text-card-title font-bold">{item.title}</h3><div className="mt-2 flex flex-wrap items-center gap-2 text-caption text-text-secondary">{source && <span className="rounded-md bg-green-7 px-2 py-1 text-green-2">{source}</span>}{date && <span>تاریخ ثبت: {date}</span>}</div></div>
      </div>
      {remote && (!token || activeQuery.isError || missing) && <div role="alert" className="flex flex-col gap-2 rounded-lg border border-border-soft p-3 text-caption text-text-secondary"><p>{!token ? "برای دریافت جزئیات دوباره وارد حساب کارفرما شوید." : missing ? "این نمونه‌کار دیگر در فهرست متقاضی نیست." : "دریافت اطلاعات تازه نمونه‌کار امکان‌پذیر نبود."}</p>{token && <Button variant="secondary" onClick={()=>void activeQuery.refetch()}>تلاش مجدد</Button>}</div>}
      <section className="flex flex-col gap-2"><h4 className="font-bold text-blue">توضیحات</h4><p className="whitespace-pre-wrap break-words text-label leading-7 text-text-secondary">{item.description?.trim() || "توضیحی ثبت نشده است."}</p></section>
      <section className="flex flex-col gap-2 border-t border-border-soft pt-4"><h4 className="font-bold text-blue">مهارت‌ها</h4>{item.skills?.length ? <div className="flex flex-wrap gap-2">{item.skills.map((skill,i)=><span key={`${skill}-${i}`} className="rounded-lg bg-green-7 px-3 py-1.5 text-caption text-green-2">{skill}</span>)}</div>:<p className="text-caption text-text-secondary">مهارتی ثبت نشده است.</p>}</section>
      {item.project && <section className="flex flex-col gap-2 rounded-xl border border-border-soft p-4"><h4 className="font-bold text-blue">همکاری مرتبط</h4>{item.project.title && <p className="break-words font-medium">{item.project.title}</p>}<div className="flex flex-wrap gap-3 text-caption text-text-secondary">{item.project.opportunity_type && <span>{item.project.opportunity_type === "internship" ? "کارآموزی" : "کاری"}</span>}{item.project.contract_id != null && <span>شماره قرارداد: {faNumber(item.project.contract_id)}</span>}{item.project.rating != null && <span className="inline-flex items-center gap-1"><Star size={14}/>{faNumber(item.project.rating)} از ۵</span>}</div></section>}
      <section className="flex flex-col gap-3 border-t border-border-soft pt-4">
        <h4 className="font-bold text-blue">فایل‌های نمونه‌کار</h4>
        {!fileItems.length && <p className="text-caption text-text-secondary">فایلی ثبت نشده است.</p>}
        {fileItems.map((file,i)=>{const href=filesReady?safeLink(file.url,true):undefined;const image=typeof file.content_type==="string"&&/^image\/(png|jpeg|webp|gif|avif)$/i.test(file.content_type);return <div key={i} className="flex min-w-0 flex-col gap-2 rounded-xl border border-border-soft p-3">
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-green-7 text-green-2">{image?<ImageIcon size={19}/>:<File size={19}/>}</div>
            <div className="min-w-0 flex-1"><p className="break-all text-label font-medium">{file.name||"فایل"}</p><p className="mt-1 text-caption text-text-secondary" dir="auto">{[fileSize(file.size),file.content_type].filter(Boolean).join(" · ")}</p></div>
            <button type="button" onClick={()=>void downloadFile(file,i)} disabled={downloading!==null} aria-busy={downloading===i} aria-label={`دریافت ${file.name||"فایل"}`} title="دانلود فایل" className="grid size-10 shrink-0 place-items-center rounded-lg text-blue transition hover:bg-green-8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:opacity-50">
              {downloading===i?<LoaderCircle size={19} className="animate-spin" aria-hidden="true"/>:<Download size={19} aria-hidden="true"/>}
            </button>
          </div>
          {href&&image&&<PortfolioImage key={href} href={href} name={file.name||"تصویر نمونه‌کار"}/>}
        </div>;})}
      </section>
      <section className="flex flex-col gap-2 border-t border-border-soft pt-4"><h4 className="font-bold text-blue">لینک‌های مرتبط</h4>{!links.length&&<p className="text-caption text-text-secondary">لینکی ثبت نشده است.</p>}{links.map((link,i)=>{const href=safeLink(link);return href?<a key={i} href={href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-lg border border-border-soft p-3 text-caption text-blue"><ExternalLink size={16} className="shrink-0"/><span className="min-w-0 break-all" dir="ltr">{link}</span></a>:<p key={i} className="text-caption text-text-secondary">لینک معتبر نیست.</p>;})}</section>
      <Button variant="secondary" fullWidth onClick={onClose}>بستن</Button>
    </div>
  </Dialog>,document.body);
}
export function RemotePortfolio({ items, applicationId, token }: { items: ApplicantPortfolioItem[]; applicationId?: number; token?: string | null }) {
  const [opened,setOpened]=useState<ApplicantPortfolioItem|null>(null);
  if (!items.length && !opened) return <p className="rounded-xl bg-background-page p-4 text-center text-caption text-text-secondary">نمونه‌کاری ثبت نشده است.</p>;
  return <><div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3">{items.map(item => <button type="button" key={item.id} onClick={()=>setOpened(item)} className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-border-soft bg-white text-start transition hover:border-green-4 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring">
    <div className="grid aspect-[1.7] place-items-center bg-background-page text-green-2"><div className="grid size-12 place-items-center rounded-xl bg-green-7"><File size={25}/></div></div>
    <div className="flex w-full min-w-0 flex-1 flex-col gap-2 border-t border-border-soft p-3"><h4 className="line-clamp-2 break-words text-label font-bold">{item.title}</h4>{sourceLabel(item)&&<span className="text-caption text-text-secondary">{sourceLabel(item)}</span>}<span className="mt-auto flex items-center justify-between gap-1 text-caption font-medium text-blue">مشاهده جزئیات<ChevronLeft size={15} className="shrink-0 transition group-hover:-translate-x-0.5"/></span></div>
  </button>)}</div>{opened&&<PortfolioDetails initial={opened} applicationId={applicationId} token={token} onClose={()=>setOpened(null)}/>}</>;
}

/** Profile skills and passport evidence are independent API fields. */
export function applicantProfileSkills(resume: ApplicantResumeData): string[] {
  return [...new Set((resume.profile_skills ?? []).filter(skill => typeof skill === "string" && skill.trim()).map(skill => skill.trim()))];
}

function passportSkills(resume: ApplicantResumeData) {
  return (resume.skills ?? []).filter(skill => skill && typeof skill.name === "string" && skill.name.trim() && skill.source === "verified" && Number.isInteger(skill.collaboration_count) && (skill.collaboration_count ?? 0) > 0);
}

export function RemoteResumeSkills({ resume }: { resume: ApplicantResumeData }) {
  const verified = passportSkills(resume);
  if (!verified.length) return <p className="text-caption text-text-secondary">هنوز مهارتی از طریق همکاری‌های تکمیل‌شده ثبت نشده است.</p>;
  return <div className="flex flex-col gap-3">
    {verified.map((skill, i) => (
      <div key={`${skill.name}-${i}`} className="flex flex-col gap-2 rounded-lg bg-background-page p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-caption font-medium">{skill.name}</span>
          <span className="inline-flex items-center gap-1 rounded-md bg-green-7 px-2 py-1 text-caption text-green-2"><ShieldCheck size={14}/>تأییدشده</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-text-secondary">
          {skill.collaboration_count != null && <span>{faNumber(skill.collaboration_count)} همکاری تکمیل‌شده</span>}
          <span className="inline-flex items-center gap-1"><Star size={13}/>{skill.average_rating != null ? `${faNumber(skill.average_rating)} از ۵` : "بدون امتیاز"}</span>
        </div>
        {portfolioDate(skill.last_collaboration_started_on) && <p className="text-caption text-text-secondary">تاریخ شروع آخرین همکاری: {portfolioDate(skill.last_collaboration_started_on)}</p>}
      </div>
    ))}
  </div>;
}

type RecentCollaboration = NonNullable<ApplicantResumeData["recent_collaborations"]>[number];
function experienceDetails(item: RecentCollaboration): string[] {
  const details: string[] = [];
  if(item.deliveryConfirmed) details.push("تحویل تأیید شده");
  if(item.opportunity_type) details.push(item.opportunity_type === "internship" ? "کارآموزی" : "کاری");
  if(item.starts_on && portfolioDate(item.starts_on)) details.push(`شروع: ${portfolioDate(item.starts_on)}`);
  if(item.ends_on && portfolioDate(item.ends_on)) details.push(`پایان: ${portfolioDate(item.ends_on)}`);
  if(item.duration_days != null) details.push(`مدت: ${faNumber(item.duration_days)} روز`);
  if(item.delivered_on && portfolioDate(item.delivered_on)) details.push(`تحویل: ${portfolioDate(item.delivered_on)}`);
  if(item.delivery_delay_days != null) details.push(item.delivery_delay_days === 0 ? "تحویل در موعد" : `${faNumber(Math.abs(item.delivery_delay_days))} روز ${item.delivery_delay_days < 0 ? "زودتر" : "تأخیر"}`);
  if(item.extension_count != null) details.push(`تمدید: ${faNumber(item.extension_count)}`);
  if(item.revision_count != null) details.push(`اصلاح: ${faNumber(item.revision_count)}`);
  if(item.opportunity_type === "internship" && item.certificate_included != null) details.push(item.certificate_included ? "گواهی در شرایط دوره لحاظ شده" : "بدون گواهی در شرایط دوره");
  return details;
}
export function RemoteResumeExperiences({ resume }: {resume: ApplicantResumeData}) {
  const items=resume.recent_collaborations ?? [];
  if (!items.length) return <p className="text-caption text-text-secondary">سابقه همکاری ثبت نشده است.</p>;
  return <>{items.map((item,i)=><div key={`${item.contract_id ?? ""}-${i}`} className="flex min-w-0 flex-col gap-3 rounded-xl bg-background-page p-3"><div className="flex items-start justify-between gap-2"><div className="min-w-0 flex-1"><p className="break-words text-caption font-bold">{item.title || "همکاری"}</p><p className="mt-1 break-words text-caption text-text-secondary">{[item.organization_name,item.employer_name].filter(Boolean).join(" · ")}</p></div><span className="flex items-center gap-1 rounded-lg bg-green-7 px-2 py-1 text-caption text-green-2"><Star size={13}/>{item.rating == null ? "بدون امتیاز" : `${faNumber(item.rating)} از ۵`}</span></div><div className="flex flex-wrap gap-x-4 gap-y-2 text-caption text-text-secondary">{experienceDetails(item).map(detail=><span key={detail}>{detail}</span>)}</div></div>)}</>;
}

/** Print a resume summary from the actual API data, not a server-provided PDF. */
export function RemoteResumeReviews({reviews}: {reviews:EmployerReview[]}) {
  if(!reviews.length)return <p className="text-caption text-text-secondary">نظری از همکاری‌های قابل مشاهده در دسترس نیست.</p>;
  return <div className="flex flex-col gap-3">{reviews.map(r=><article key={r.contract_id} className="flex flex-col gap-2 rounded-xl border border-border-soft bg-background-page p-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="min-w-0 break-words text-label font-bold">{r.title||"همکاری"}</p>{r.score!=null&&<span className="inline-flex items-center gap-1 rounded-lg bg-green-7 px-2 py-1 text-caption text-green-2"><Star size={14}/>{faNumber(r.score)} از ۵</span>}</div><p className="text-caption text-text-secondary">{[r.employer_name||"نظر شما",portfolioDate(r.created_at)].filter(Boolean).join(" · ")}</p>{r.comment?.trim()&&<p className="whitespace-pre-wrap break-words text-caption leading-7">{r.comment}</p>}</article>)}</div>;
}

export function printApplicantResume(name: string, resume: ApplicantResumeData, reviews: EmployerReview[] = []): boolean {
  const popup=window.open("", "_blank", "width=850,height=800");
  if (!popup) return false;
  popup.opener=null;
  const doc=popup.document;
  doc.title=`رزومه ${name}`; doc.documentElement.lang="fa"; doc.documentElement.dir="rtl";
  const style=doc.createElement("style"); style.textContent="body{font-family:Tahoma,Arial,sans-serif;margin:36px;color:#262626;line-height:1.9}h1{font-size:24px}h2{font-size:17px;border-bottom:1px solid #ddd;margin-top:22px}p{white-space:pre-wrap;overflow-wrap:anywhere;margin:6px 0}@media print{body{margin:12mm}}";doc.head.append(style);
  const add=(tag: "h1"|"h2"|"p",value:string)=>{const el=doc.createElement(tag);el.textContent=value;doc.body.append(el);};
  add("h1",`رزومه ${name}`);
  add("p",`همکاری تکمیل‌شده: ${faNumber(resume.completed_collaborations)} | میانگین امتیاز: ${faNumber(resume.average_rating)} | تحویل به‌موقع: ${faNumber(resume.on_time_delivery_percent,"٪")}`);
  add("h2","درباره متقاضی");add("p",resume.about_me || "توضیحی ثبت نشده است.");
  add("h2","پاسپورت مهارتی");const passport = passportSkills(resume); if (!passport.length) add("p","هنوز مهارتی از طریق همکاری‌های تکمیل‌شده ثبت نشده است."); for(const skill of passport)add("p",`${skill.name} — ${faNumber(skill.collaboration_count)} همکاری تکمیل‌شده، ${skill.average_rating == null ? "بدون امتیاز" : `امتیاز ${faNumber(skill.average_rating)} از ۵`}${portfolioDate(skill.last_collaboration_started_on) ? `، شروع آخرین همکاری: ${portfolioDate(skill.last_collaboration_started_on)}` : ""}`);
  add("h2","مهارت‌های خوداظهاری");add("p",applicantProfileSkills(resume).join("، ")||"مهارتی ثبت نشده است.");
  add("h2","سوابق همکاری");for(const item of resume.recent_collaborations ?? [])add("p",`${item.title || "همکاری"} — ${[item.organization_name,item.employer_name].filter(Boolean).join(" · ")} — ${item.rating == null ? "بدون امتیاز" : `امتیاز ${faNumber(item.rating)} از ۵`} — ${experienceDetails(item).join("، ")}`);
  add("h2","امتیازها و نظرات");for(const review of reviews)add("p",`${review.title||"همکاری"} — ${review.score==null?"بدون امتیاز":`${faNumber(review.score)} از ۵`} — ${portfolioDate(review.created_at)}${review.comment?.trim()?`\n${review.comment}`:""}`);
  if(!reviews.length)add("p","نظری از همکاری‌های قابل مشاهده در دسترس نیست.");
  popup.focus();popup.print();return true;
}
