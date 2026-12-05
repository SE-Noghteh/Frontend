import { useEffect, useState } from "react";
import { Download, FileCheck2, FileText, History, LifeBuoy, Star } from "lucide-react";
import { hasFieldErrors, reviewErrors, reportErrors } from "./validation";
import { ExternalReceiptDialog, type ExternalReceipt } from "./ExternalReceiptDialog";
import { fundedInternshipAmount } from "@/services/Employer/internshipPlan";
import { SectionCard } from "@/components/ui/SectionCard";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Notice } from "@/components/ui/Notice";
import { AdFormField } from "@/components/features/EmployerCreateAd/AdFormField";
import { CollaborationRatingForm } from "@/components/features/Collaboration/CollaborationRatingForm";
import { formatJalaliDate, formatToman } from "@/utils/formatToman";
import { normalizeAdDeadline } from "@/utils/employerAdStatus";
import { responseDeadline, type AgreementWorkflow, type DeliveryVersion, type WorkflowAction } from "@/services/Employer/agreementWorkflow";
import type { EmployerAgreement } from "@/types/Agreement/agreement";

export type WorkflowDispatch = (action: WorkflowAction) => boolean;
const persian = (n: number) => n.toLocaleString("fa-IR");
function tehranToday() { return new Date(Date.now()+3.5*3600000).toISOString().slice(0,10); }
export function AgreementDeadlineNotice({ agreement, flow }: { agreement: EmployerAgreement; flow?: AgreementWorkflow }) {
  const [now,setNow] = useState(Date.now);
  useEffect(()=>{ const timer=window.setInterval(()=>setNow(Date.now()),30000); return ()=>window.clearInterval(timer); },[]);
  const phase = flow?.phase ?? (agreement.status === "awaiting_job_seeker_approval" ? "agreement" : agreement.status === "awaiting_parent_approval" ? "parent" : agreement.status === "awaiting_employer_payment" ? "payment" : agreement.status === "in_progress" ? "work" : agreement.status === "scheduled" ? "scheduled" : undefined);
  if (phase === "scheduled") return <Notice tone="info"><div className="flex flex-col gap-1"><strong>شروع همکاری: {formatJalaliDate(agreement.startDate??"—")}</strong><span>همکاری هنوز آغاز نشده است. تا تاریخ شروع، شرایط توافق برقرار است.</span></div></Notice>;
  if (phase === "work" || phase === "revision") {
    const deadline = phase === "revision" ? flow?.versions.at(-1)?.review?.deadline : agreement.deliveryDate;
    const iso = normalizeAdDeadline(deadline);
    if(!iso) return null;
    const late = iso < tehranToday();
    return <Notice tone={late?"warning":"info"}><div className="flex flex-col gap-1"><strong>{phase === "revision" ? "مهلت ارسال اصلاحات" : "مهلت تحویل پروژه"}: {formatJalaliDate(iso)}</strong><span>{late ? "مهلت تحویل گذشته است. می‌توانید موضوع را پیگیری کنید." : phase==="revision"?"کارجو در حال انجام اصلاحات است و نسخه جدید را برای بررسی ارسال خواهد کرد.":"کارجو در حال انجام همکاری است و می‌تواند پیش از پایان مهلت، خروجی‌ها را ارسال کند."}</span></div></Notice>;
  }
  if (phase!=="agreement" && phase!=="parent" && phase!=="payment") return null;
  const from = flow?.enteredAt ?? (phase === "agreement" ? agreement.createdAt : agreement.updatedAt);
  const deadline = responseDeadline(from); if(!deadline) return null;
  const remaining = Date.parse(deadline)-now;
  const due = new Intl.DateTimeFormat("fa-IR-u-ca-persian",{timeZone:"Asia/Tehran",year:"numeric",month:"long",day:"numeric",hour:"2-digit",minute:"2-digit"}).format(new Date(deadline));
  const subject = phase === "agreement" ? "تأیید کارجو" : phase === "parent" ? "تأیید والد" : "پرداخت توافق";
  return <Notice tone={remaining<=0?"warning":"info"}><div className="flex flex-col gap-1"><strong>{flow?"مهلت":"زمان پیشنهادی پیگیری"} {subject}: {due}</strong><span>{remaining>0?`${persian(Math.ceil(remaining/3600000))} ساعت باقی مانده است.`:"بازه ۴۸ ساعته به پایان رسیده است."} {phase === "agreement" ? "تا پیش از پاسخ کارجو می‌توانید توافق را لغو و متقاضی دیگری انتخاب کنید." : phase === "payment" ? flow ? "پس از پایان مهلت، کارجو می‌تواند همکاری را لغو کند." : "در صورت تأخیر در پرداخت، وضعیت همکاری را پیگیری کنید." : flow?.internship && ["unpaid","end"].includes(flow.internship.mode)?"پس از تأیید والد، همکاری طبق برنامه آغاز می‌شود.":"توافق پس از تأیید والد وارد مرحله پرداخت می‌شود."}</span></div></Notice>;
}

function VersionCard({ version, latest }: {version: DeliveryVersion; latest: boolean}) {
  const review = version.review;
  return <article className="flex flex-col gap-3 rounded-xl border border-border-soft p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-label">نسخه {persian(version.number)} {latest ? "· آخرین تحویل" : ""}</b><span className="text-caption text-text-secondary">{formatJalaliDate(version.submittedAt)}</span></div>
    {version.receipt&&<div className="text-caption text-text-secondary">{version.receipt.channel==="onsite"?"تحویل حضوری":"ارسال خارج از پلتفرم"} · ثبت دریافت توسط کارفرما در {formatJalaliDate(version.receipt.receivedOn)}</div>}
    <div className="break-words whitespace-pre-wrap text-label leading-7">{version.description}</div>
    {version.files.map((file,i)=><div key={`${file.name}:${i}`} className="flex min-w-0 items-center gap-3 rounded-lg bg-background-page p-3"><FileText size={18} className="shrink-0 text-green-2"/><div className="min-w-0 flex-1"><div dir="ltr" className="break-all text-label font-medium">{file.name}</div><span className="text-caption text-text-secondary">{file.size ? `${persian(Math.ceil(file.size/1024))} کیلوبایت` : "فایل متنی"}</span></div><a download={file.name} href={file.url} aria-label={`دانلود ${file.name}`} className="grid size-9 shrink-0 place-items-center rounded-lg border border-border-soft text-blue"><Download size={17}/></a></div>)}
    {review && <div className="flex flex-col gap-2 rounded-lg border border-border-soft bg-background-page p-3 text-label"><b className={review.decision==="approve"?"text-success":review.decision==="reject"?"text-error":"text-green-2"}>{review.decision==="approve"?"تحویل تأیید شد":review.decision==="revision"?"درخواست اصلاح کارفرما":"تحویل رد شد"}</b>{review.comment && <div className="break-words whitespace-pre-wrap leading-7">{review.comment}</div>}{review.deadline && <div className="text-caption text-text-secondary">مهلت اصلاح: {formatJalaliDate(review.deadline)}</div>}<span className="text-caption text-text-secondary">{formatJalaliDate(review.at)}</span></div>}
  </article>;
}

function ReviewDialog({ decision, onClose, dispatch, draftOnly=false, unpaid=false }: {decision: "approve"|"revision"|"reject"; onClose:()=>void; dispatch:WorkflowDispatch;draftOnly?:boolean;unpaid?:boolean}) {
  const [comment,setComment]=useState(""); const [deadline,setDeadline]=useState("");
  const [submitted,setSubmitted]=useState(false);
  const errors=submitted?reviewErrors(decision,comment,deadline,tehranToday()):{};
  const title=decision==="approve"?"تأیید تحویل":decision==="revision"?"درخواست اصلاح":draftOnly?"رد تحویل":"رد تحویل و ارجاع به پشتیبانی";
  return <Dialog isOpen title={title} onClose={onClose}><form noValidate className="flex flex-col gap-4" onSubmit={e=>{e.preventDefault();setSubmitted(true);if(hasFieldErrors(reviewErrors(decision,comment,deadline,tehranToday())))return;if(dispatch({type:"review",decision,comment,deadline:decision==="revision"?deadline:undefined}))onClose();}}>
    <div className="text-label leading-7 text-text-secondary">{draftOnly?"نتیجه بررسی و بازخورد را برای این خروجی ذخیره کنید.":decision==="approve"?unpaid?"با تأیید این نسخه، دوره کارآموزی پایان می‌یابد.":"با تأیید این نسخه، همکاری وارد مرحله پایان کار و تسویه می‌شود.":decision==="revision"?"مواردی که باید اصلاح شوند و مهلت ارسال نسخه جدید را مشخص کنید.":"دلیل رد تحویل را ثبت کنید تا موضوع بررسی شود. رد تحویل به‌تنهایی باعث واریز یا بازگشت وجه نمی‌شود."}</div>
    <AdFormField label={decision === "revision" ? "موارد اصلاح" : decision === "reject" ? "دلیل رد تحویل" : "بازخورد (اختیاری)"} type="textarea" required={decision !== "approve"} maxLength={2000} rows={5} value={comment} onChange={setComment} error={errors.comment} />
    {decision === "revision" && <AdFormField label="مهلت اصلاح" type="date" value={deadline} onChange={setDeadline} error={errors.deadline} />}
    <div className="flex gap-2"><Button variant="secondary" className="flex-1" onClick={onClose}>انصراف</Button><Button className="flex-1" color={decision==="reject"?"error":"blue"} type="submit">{draftOnly?"ذخیره نتیجه بررسی":title}</Button></div>
  </form></Dialog>;
}

export function AgreementWorkflowPanel({ agreement, flow, dispatch }: {agreement:EmployerAgreement;flow:AgreementWorkflow;dispatch:WorkflowDispatch}) {
  const [review,setReview]=useState<"approve"|"revision"|"reject"|null>(null);
  const [receiptOpen,setReceiptOpen]=useState(false);
  const unpaid=flow.internship?.mode==="unpaid";
  const [history,setHistory]=useState(agreement.scenario==="revision-history");
  const latest=flow.versions.at(-1);
  return <div className="flex min-w-0 flex-col gap-4">
    {["work","revision"].includes(flow.phase)&&<SectionCard title="دریافت خروجی‌ها" icon={<FileCheck2 size={16}/>}><div className="flex flex-col gap-3 text-label leading-7"><div className="text-text-secondary">اگر کار را حضوری یا خارج از پلتفرم دریافت کرده‌اید، دریافت آن را ثبت و سپس نتیجه بررسی را مشخص کنید.</div><Button fullWidth variant="secondary" onClick={()=>setReceiptOpen(true)}>ثبت دریافت خروجی</Button></div></SectionCard>}
    {flow.phase==="revision" && latest?.review && <SectionCard title="اصلاح در حال انجام" icon={<History size={16}/>}><div className="flex flex-col gap-3 text-label leading-7"><div>موارد درخواستی کارفرما: <div className="mt-2 whitespace-pre-wrap break-words font-medium">{latest.review.comment}</div></div><div>مهلت اصلاح: <b>{formatJalaliDate(latest.review.deadline??"—")}</b></div><div className="text-text-secondary">نسخه جدید پس از انجام اصلاحات برای بررسی ارسال می‌شود.</div></div></SectionCard>}
    {latest && <SectionCard title={flow.phase==="review"?"نسخه تحویلی برای بررسی":"آخرین نسخه تحویل"} icon={<FileCheck2 size={16}/>}><div className="flex flex-col gap-3"><VersionCard version={latest} latest/>{flow.phase==="review" && <><Button fullWidth onClick={()=>setReview("approve")}>تأیید تحویل</Button><div className="grid grid-cols-2 gap-2"><Button variant="secondary" onClick={()=>setReview("revision")}>درخواست اصلاح</Button><Button color="error" variant="secondary" onClick={()=>setReview("reject")}>رد تحویل</Button></div></>}{flow.versions.length>1 && <Button variant="secondary" fullWidth onClick={()=>setHistory(!history)}>{history?"بستن تاریخچه":"مشاهده تاریخچه تحویل و اصلاح‌ها"} ({persian(flow.versions.length-1)})</Button>}{history && [...flow.versions.slice(0,-1)].reverse().map(version=><VersionCard key={version.number} version={version} latest={false}/>)}</div></SectionCard>}
    {flow.phase==="settlement" && <SectionCard title="پایان کار و تسویه" icon={<FileCheck2 size={16}/>}><div className="flex flex-col gap-3 text-label leading-7"><Notice tone="success">تحویل پروژه تأیید شد.</Notice><div>مبلغ توافق: <b>{formatToman(agreement.amount)}</b></div><div>{flow.internship&&fundedInternshipAmount(flow.internship)<flow.internship.total?"در انتظار تکمیل پرداخت کمک‌هزینه":"در انتظار تسویه توسط ادمین"}</div></div></SectionCard>}
    {flow.phase==="completed" && <><SectionCard title="پایان کار و تسویه" icon={<FileCheck2 size={16}/>}><div className="flex flex-col gap-3 text-label leading-7"><Notice tone="success">{unpaid?"دوره کارآموزی پایان یافت و تحویل تأیید شد.":"تحویل تأیید و تسویه همکاری ثبت شد."}</Notice>{unpaid?<div>دوره بدون کمک‌هزینه</div>:<><div>مبلغ توافق: <b>{formatToman(agreement.amount)}</b></div>{flow.settledAt && <div>تاریخ تسویه: {formatJalaliDate(flow.settledAt)}</div>}<div>وضعیت: تسویه‌شده توسط ادمین</div></>}</div></SectionCard><SectionCard title="ارزیابی همکاری" icon={<Star size={16}/>}><div className="flex flex-col gap-3"><CollaborationRatingForm title="نظر کارفرما درباره کارجو" value={flow.ratings.employer} onSubmit={(stars,comment)=>dispatch({type:"rate",stars,comment})} renderCommentField={(value,onChange)=><AdFormField label="نظر شما" type="textarea" required maxLength={1000} rows={4} value={value} onChange={onChange} placeholder="تجربه همکاری خود را بنویسید..."/>}/><CollaborationRatingForm title="نظر کارجو درباره کارفرما" value={flow.ratings.seeker}/></div></SectionCard></>}
    {flow.phase==="dispute" && <Notice tone="warning">پرونده تحویل برای بررسی پشتیبانی ثبت شده است.</Notice>}
    {flow.phase==="cancelled" && <Notice tone="warning">{flow.cancelReason??"همکاری لغو شده است."}</Notice>}
    {["work","revision","review","dispute","scheduled"].includes(flow.phase) && <SupportReportCard reports={flow.reports} dispatch={dispatch}/>}
    {receiptOpen&&<ExternalReceiptDialog onsite={agreement.workMode!=="online"} startDate={flow.startDate??normalizeAdDeadline(agreement.startDate)} onClose={()=>setReceiptOpen(false)} onSubmit={receipt=>dispatch({type:"recordReceipt",...receipt})}/>}
    {review && <ReviewDialog decision={review} onClose={()=>setReview(null)} dispatch={dispatch} unpaid={unpaid}/>}
  </div>;
}
function SupportReportCard({ reports, dispatch, draftOnly=false }: {reports:AgreementWorkflow["reports"];dispatch:WorkflowDispatch;draftOnly?:boolean}) {
  const [open,setOpen]=useState(false);const [subject,setSubject]=useState("");const [description,setDescription]=useState("");
  const [submitted,setSubmitted]=useState(false);
  const errors=submitted?reportErrors(subject,description):{};
  return <SectionCard title="پیگیری و پشتیبانی" icon={<LifeBuoy size={16}/>}><div className="flex flex-col gap-3"><div className="text-label leading-7 text-text-secondary">اگر در روند همکاری مشکلی پیش آمده، جزئیات آن را بنویسید.</div>{reports.map(report=><div key={report.id} className="rounded-lg border border-border-soft p-3 text-label"><b>{report.subject}</b><div className="mt-2 whitespace-pre-wrap break-words">{report.description}</div><div className="mt-1 text-caption text-text-secondary">{formatJalaliDate(report.at)}</div></div>)}<Button variant="secondary" fullWidth onClick={()=>{setSubmitted(false);setOpen(true);}}>گزارش مشکل</Button></div><Dialog isOpen={open} title={draftOnly?"آماده‌سازی گزارش همکاری":"ثبت گزارش همکاری"} onClose={()=>setOpen(false)}><form noValidate className="flex flex-col gap-3" onSubmit={e=>{e.preventDefault();setSubmitted(true);if(hasFieldErrors(reportErrors(subject,description)))return;if(dispatch({type:"report",subject,description})){setOpen(false);setSubject("");setDescription("");}}}><AdFormField label="موضوع" required maxLength={120} value={subject} onChange={setSubject} error={errors.subject}/><AdFormField label="شرح مشکل" type="textarea" required maxLength={2000} rows={5} value={description} onChange={setDescription} error={errors.description}/><Button type="submit" fullWidth>{draftOnly?"ذخیره گزارش":"ثبت گزارش"}</Button></form></Dialog></SectionCard>;
}
export function RealWorkPanel({ agreement }: {agreement:EmployerAgreement}) {
  const key=`zedlancer:agreement-support-draft:${agreement.employerId??"owner"}:${agreement.id}`;
  const [reports,setReports]=useState<AgreementWorkflow["reports"]>(()=>{try{return JSON.parse(sessionStorage.getItem(key)??"[]");}catch{return [];}});
  const [error,setError]=useState("");
  const receiptKey=`zedlancer:agreement-receipt:${agreement.employerId??"owner"}:${agreement.id}`;
  const [receipt,setReceipt]=useState<(ExternalReceipt&{review?:DeliveryVersion["review"]})|null>(()=>{try{return JSON.parse(sessionStorage.getItem(receiptKey)??"null");}catch{return null;}});
  const [receiptOpen,setReceiptOpen]=useState(false);
  const [review,setReview]=useState<"approve"|"revision"|"reject"|null>(null);
  return <>{agreement.status==="in_progress"&&<SectionCard title="دریافت خروجی‌ها" icon={<FileCheck2 size={16}/>}><div className="flex flex-col gap-3 text-label leading-7">{receipt?<><b>یادداشت دریافت خروجی</b><div>{receipt.channel==="onsite"?"تحویل حضوری":"ارسال خارج از پلتفرم"} · {formatJalaliDate(receipt.receivedOn)}</div><div className="whitespace-pre-wrap break-words">{receipt.description}</div>{receipt.review?<Notice tone="info">پیش‌نویس نتیجه بررسی: {receipt.review.decision==="approve"?"تأیید تحویل":receipt.review.decision==="revision"?"درخواست اصلاح":"رد تحویل"}{receipt.review.comment?` — ${receipt.review.comment}`:""}{receipt.review.deadline?` · مهلت اصلاح: ${formatJalaliDate(receipt.review.deadline)}`:""}</Notice>:null}<div className="grid grid-cols-2 gap-2"><Button fullWidth onClick={()=>setReview("approve")}>تأیید تحویل</Button><Button variant="secondary" onClick={()=>setReview("revision")}>درخواست اصلاح</Button><Button variant="secondary" color="error" onClick={()=>setReview("reject")}>رد تحویل</Button></div></>:<div>اگر کار را حضوری یا خارج از پلتفرم دریافت کرده‌اید، جزئیات آن را یادداشت کنید.</div>}<Button fullWidth variant="secondary" onClick={()=>setReceiptOpen(true)}>{receipt?"ویرایش یادداشت دریافت":"ثبت دریافت خروجی"}</Button></div></SectionCard>}{receiptOpen&&<ExternalReceiptDialog onsite={agreement.workMode!=="online"} startDate={normalizeAdDeadline(agreement.startDate)} onClose={()=>setReceiptOpen(false)} onSubmit={value=>{try{sessionStorage.setItem(receiptKey,JSON.stringify(value));setReceipt(value);return true;}catch{setError("ذخیره یادداشت انجام نشد.");return false;}}}/>}{review&&receipt&&<ReviewDialog decision={review} draftOnly onClose={()=>setReview(null)} dispatch={action=>{if(action.type!=="review")return false;if(action.decision!=="approve"&&!action.comment.trim()||action.decision==="revision"&&(!action.deadline||action.deadline<tehranToday()))return false;try{const next={...receipt,review:{decision:action.decision,comment:action.comment,deadline:action.deadline,at:new Date().toISOString()}};sessionStorage.setItem(receiptKey,JSON.stringify(next));setReceipt(next);setError("");return true;}catch{setError("ذخیره نتیجه بررسی انجام نشد.");return false;}}}/>}<SupportReportCard draftOnly reports={reports} dispatch={action=>{if(action.type!=="report"||!action.subject.trim()||!action.description.trim())return false;try{const next=[...reports,{id:crypto.randomUUID(),subject:action.subject.trim(),description:action.description.trim(),at:new Date().toISOString()}];sessionStorage.setItem(key,JSON.stringify(next));setReports(next);setError("");return true;}catch{setError("ذخیره گزارش انجام نشد.");return false;}}}/>{error&&<Notice tone="error">{error}</Notice>}</>;
}
