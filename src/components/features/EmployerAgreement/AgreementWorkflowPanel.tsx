import { DeliveryActionPair } from "@/components/features/Agreement/DeliveryActionDialog";
import { formatDeadline, deadlinePassed } from "@/utils/formatDeadline";
import { useEffect, useState, useRef, type ReactNode } from "react";
import { Download, FileCheck2, FileText, History, LifeBuoy, Star } from "lucide-react";
import { hasFieldErrors, reviewErrors, reportErrors } from "./validation";
import { ExternalReceiptDialog } from "./ExternalReceiptDialog";
import { fundedInternshipAmount } from "@/services/Employer/internshipPlan";
import { SectionCard } from "@/components/ui/SectionCard";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Notice } from "@/components/ui/Notice";
import { AdFormField } from "@/components/features/EmployerCreateAd/AdFormField";
import { CollaborationRatingForm } from "@/components/features/Collaboration/CollaborationRatingForm";
import { ContractNotice } from "@/components/features/Agreement/ContractNegotiationUI";
import { formatJalaliDate, formatToman } from "@/utils/formatToman";
import { normalizeAdDeadline } from "@/utils/employerAdStatus";
import { responseDeadline, type AgreementWorkflow, type DeliveryVersion, type WorkflowAction } from "@/services/Employer/agreementWorkflow";
import type { EmployerAgreement } from "@/types/Agreement/agreement";

export type WorkflowDispatch = (action: WorkflowAction) => boolean;
const persian = (n: number) => n.toLocaleString("fa-IR");
function tehranToday() { return new Date(Date.now()+3.5*3600000).toISOString().slice(0,10); }
export function AgreementDeadlineNotice({ agreement, flow, status }: {
  agreement: EmployerAgreement;
  flow?: AgreementWorkflow;
  status?: { label: string; message?: string | null; layout?: "contract" };
}) {
  const [now,setNow] = useState(Date.now);
  useEffect(()=>{ const timer=window.setInterval(()=>setNow(Date.now()),30000); return ()=>window.clearInterval(timer); },[]);
  const phase = flow?.phase ?? (agreement.status === "awaiting_job_seeker_approval" ? "agreement" : agreement.status === "awaiting_parent_approval" ? "parent" : agreement.status === "awaiting_employer_payment" ? "payment" : agreement.status === "in_progress" ? "work" : agreement.status === "scheduled" ? "scheduled" : undefined);
  function renderNotice(tone: "info" | "warning", details?: ReactNode) {
    if (status?.layout === "contract") {
      return <ContractNotice title={status.label} tone={tone}>
        <span className="flex flex-col gap-1">
          {status.message && <span>{status.message}</span>}
          {details}
        </span>
      </ContractNotice>;
    }
    return <Notice tone={tone}><div className="flex flex-col gap-1">
      {status && <strong className="ag-notice-title">{status.label}</strong>}
      {details ?? (status?.message && <span>{status.message}</span>)}
    </div></Notice>;
  }
  const statusOnly = status ? renderNotice("info") : null;
  if (phase === "scheduled") return renderNotice("info", <><strong>شروع همکاری: {formatJalaliDate(agreement.startDate??"—")}</strong><span>همکاری هنوز آغاز نشده است. تا تاریخ شروع، شرایط توافق برقرار است.</span></>);
  if (phase === "work" || phase === "revision") {
    const deadline = phase === "revision" ? flow?.versions.at(-1)?.review?.deadline : agreement.deliveryDate;
    const iso = normalizeAdDeadline(deadline);
    if(!iso) return statusOnly;
    const late = deadlinePassed(deadline && /^\d{4}-\d{2}-\d{2}T/.test(deadline) ? deadline : iso, now);
    return renderNotice(late?"warning":"info", <><strong>{phase === "revision" ? "مهلت ارسال اصلاحات" : "مهلت تحویل پروژه"}: {formatDeadline(deadline && /^\d{4}-\d{2}-\d{2}T/.test(deadline) ? deadline : iso)}</strong><span>{late ? "مهلت تحویل گذشته است. می‌توانید موضوع را پیگیری کنید." : phase==="revision"?"کارجو در حال انجام اصلاحات است و نسخه جدید را برای بررسی ارسال خواهد کرد.":"کارجو در حال انجام همکاری است و می‌تواند پیش از پایان مهلت، خروجی‌ها را ارسال کند."}</span></>);
  }
  if (phase!=="agreement" && phase!=="parent" && phase!=="payment") return statusOnly;
  const from = flow?.enteredAt ?? (phase === "agreement" ? agreement.createdAt : agreement.updatedAt);
  const serverDeadline = phase === "agreement" ? agreement.seekerDecisionDeadline : phase === "parent" ? agreement.parentDecisionDeadline : agreement.paymentDeadline;
  const deadline = serverDeadline ?? (flow && !agreement.serverWorkflow ? responseDeadline(from) : undefined); if(!deadline || !Number.isFinite(Date.parse(deadline))) return statusOnly;
  const late = deadlinePassed(deadline, now);
  const due = formatDeadline(deadline);
  const subject = phase === "agreement" ? "تأیید کارجو" : phase === "parent" ? "تأیید والد" : "پرداخت توافق";
  return renderNotice(late?"warning":"info", <>
    <strong>مهلت {subject}: {due}</strong>
    <span>{late ? "مهلت به پایان رسیده است." : ""} {phase === "agreement" ? "تا پیش از پاسخ کارجو می‌توانید توافق را لغو و متقاضی دیگری انتخاب کنید." : phase === "payment" ? flow ? "پس از پایان مهلت، کارجو می‌تواند همکاری را لغو کند." : "در صورت تأخیر در پرداخت، وضعیت همکاری را پیگیری کنید." : flow?.internship && ["unpaid","end"].includes(flow.internship.mode)?"پس از تأیید والد، همکاری طبق برنامه آغاز می‌شود.":"توافق پس از تأیید والد وارد مرحله پرداخت می‌شود."}</span>
  </>);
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

export function ReviewDialog({ decision, onClose, dispatch, draftOnly=false, unpaid=false, approvalText }: {decision: "approve"|"revision"|"reject"; onClose:()=>void; dispatch:(action:WorkflowAction)=>boolean|Promise<boolean>;draftOnly?:boolean;unpaid?:boolean;approvalText?:string}) {
  const [comment,setComment]=useState("");
  const [deadline,setDeadline]=useState("");
  const [busy,setBusy]=useState(false);const lock=useRef(false);
  const [submitted,setSubmitted]=useState(false);
  const errors: Partial<ReturnType<typeof reviewErrors>> = submitted ? reviewErrors(decision,comment,deadline,tehranToday()):{};
  const title=decision==="approve"?"تأیید تحویل":decision==="revision"?"درخواست اصلاح":draftOnly?"رد تحویل":"رد تحویل و ارجاع به پشتیبانی";
  return <Dialog showCloseButton={false} isOpen placement="center" title={title} onClose={onClose} isDismissible={!busy}><form noValidate className="flex flex-col gap-4" onSubmit={async e=>{e.preventDefault();if(lock.current)return;setSubmitted(true);if(hasFieldErrors(reviewErrors(decision,comment,deadline,tehranToday())))return;lock.current=true;setBusy(true);try{if(await dispatch({type:"review",decision,comment:comment.trim(),...(decision === "revision" ? {deadline} : {})}))onClose();}finally{lock.current=false;setBusy(false);}}}>
    <div className="text-label leading-7 text-text-secondary">{draftOnly?"نتیجه بررسی و بازخورد را برای این خروجی ذخیره کنید.":decision==="approve"?(approvalText ?? (unpaid?"با تأیید این نسخه، دوره کارآموزی پایان می‌یابد.":"با تأیید این نسخه، همکاری وارد مرحله پایان کار و تسویه می‌شود.")):decision==="revision"?"مواردی که باید اصلاح شوند را مشخص کنید.":"دلیل رد تحویل را ثبت کنید تا موضوع بررسی شود. رد تحویل به‌تنهایی باعث واریز یا بازگشت وجه نمی‌شود."}</div>
    <AdFormField label={decision === "revision" ? "موارد اصلاح" : decision === "reject" ? "دلیل رد تحویل" : "بازخورد (اختیاری)"} type="textarea" required={decision !== "approve"} maxLength={2000} rows={decision === "revision" ? 4 : 5} value={comment} onChange={setComment} error={errors.comment} disabled={busy} />
    {decision === "revision" && <AdFormField label="مهلت اصلاح" type="date" required value={deadline} onChange={setDeadline} error={errors.deadline} disabled={busy} />}
    <div className="flex gap-2"><Button variant="secondary" className="flex-1" disabled={busy} onClick={onClose}>انصراف</Button><Button className="flex-1" color={decision==="reject"?"error":"blue"} type="submit" loading={busy} disabled={busy}>{draftOnly?"ذخیره نتیجه بررسی":title}</Button></div>
  </form></Dialog>;
}

export function AgreementWorkflowPanel({ agreement, flow, dispatch }: {agreement:EmployerAgreement;flow:AgreementWorkflow;dispatch:WorkflowDispatch}) {
  const [review,setReview]=useState<"approve"|"revision"|"reject"|null>(null);
  const [receiptOpen,setReceiptOpen]=useState(false);
  const unpaid=flow.internship?.mode==="unpaid";
  const [history,setHistory]=useState(agreement.scenario==="revision-history");
  const latest=flow.versions.at(-1);
  const receiptAllowed=flow.phase==="work" || flow.phase==="revision";
  if(receiptOpen && !receiptAllowed)setReceiptOpen(false);
  return <div className="flex min-w-0 flex-col gap-4">
    {receiptAllowed&&<SectionCard title="دریافت خروجی‌ها" icon={<FileCheck2 size={16}/>}><div className="flex flex-col gap-3 text-label leading-7"><div className="text-text-secondary">اگر کار را حضوری یا خارج از پلتفرم دریافت کرده‌اید، دریافت آن را ثبت و سپس نتیجه بررسی را مشخص کنید.</div><Button fullWidth variant="secondary" onClick={()=>setReceiptOpen(true)}>ثبت دریافت خروجی</Button></div></SectionCard>}
    {flow.phase==="revision" && latest?.review && <SectionCard title="اصلاح در حال انجام" icon={<History size={16}/>}><div className="flex flex-col gap-3 text-label leading-7"><div>موارد درخواستی کارفرما: <div className="mt-2 whitespace-pre-wrap break-words font-medium">{latest.review.comment}</div></div><div className="text-text-secondary">نسخه جدید پس از انجام اصلاحات برای بررسی ارسال می‌شود.</div></div></SectionCard>}
    {latest && <SectionCard title={flow.phase==="review"?"نسخه تحویلی برای بررسی":"آخرین نسخه تحویل"} icon={<FileCheck2 size={16}/>}><div className="flex flex-col gap-3"><VersionCard version={latest} latest/>{flow.phase==="review" && <><DeliveryActionPair correction={<Button variant="secondary" onClick={()=>setReview("revision")}>درخواست اصلاح</Button>} approval={<Button onClick={()=>setReview("approve")}>تأیید تحویل</Button>}/><div className="flex justify-center"><Button color="error" variant="secondary" onClick={()=>setReview("reject")}>رد تحویل</Button></div></>}{flow.versions.length>1 && <Button variant="secondary" fullWidth onClick={()=>setHistory(!history)}>{history?"بستن تاریخچه":"مشاهده تاریخچه تحویل و اصلاح‌ها"} ({persian(flow.versions.length-1)})</Button>}{history && [...flow.versions.slice(0,-1)].reverse().map(version=><VersionCard key={version.number} version={version} latest={false}/>)}</div></SectionCard>}
    {flow.phase==="settlement" && <SectionCard title="پایان کار و تسویه" icon={<FileCheck2 size={16}/>}><div className="flex flex-col gap-3 text-label leading-7"><Notice tone="success">تحویل پروژه تأیید شد.</Notice><div>مبلغ توافق: <b>{formatToman(agreement.amount)}</b></div><div>{flow.internship&&fundedInternshipAmount(flow.internship)<flow.internship.total?"در انتظار تکمیل پرداخت کمک‌هزینه":"در انتظار تسویه"}</div></div></SectionCard>}
    {flow.phase==="completed" && <><SectionCard title="پایان کار و تسویه" icon={<FileCheck2 size={16}/>}><div className="flex flex-col gap-3 text-label leading-7"><Notice tone="success">{unpaid?"دوره کارآموزی پایان یافت و تحویل تأیید شد.":"تبریک! تحویل نهایی تأیید شد."}</Notice>{unpaid?<div>دوره بدون کمک‌هزینه</div>:<><div>مبلغ توافق: <b>{formatToman(agreement.amount)}</b></div>{flow.settledAt && <div>تاریخ تأیید: {formatJalaliDate(flow.settledAt)}</div>}<div>وضعیت تسویه: در انتظار تأیید واریز</div></>}</div></SectionCard><SectionCard title="ارزیابی همکاری" icon={<Star size={16}/>}><div className="flex flex-col gap-3"><CollaborationRatingForm title="نظر کارفرما درباره کارجو" value={flow.ratings.employer} onSubmit={(stars,comment)=>dispatch({type:"rate",stars,comment})} renderCommentField={(value,onChange)=><AdFormField label="نظر شما" type="textarea" required maxLength={1000} rows={4} value={value} onChange={onChange} placeholder="تجربه همکاری خود را بنویسید..."/>}/><CollaborationRatingForm title="نظر کارجو درباره کارفرما" value={flow.ratings.seeker}/></div></SectionCard></>}
    {flow.phase==="dispute" && <Notice tone="warning">پرونده تحویل برای بررسی پشتیبانی ثبت شده است.</Notice>}
    {flow.phase==="cancelled" && <Notice tone="warning">{flow.cancelReason??"همکاری لغو شده است."}</Notice>}
    {["work","revision","review","dispute","scheduled"].includes(flow.phase) && <SupportReportCard reports={flow.reports} dispatch={dispatch}/>}
    {receiptOpen&&receiptAllowed&&<ExternalReceiptDialog onsite={agreement.workMode!=="online"} startDate={flow.startDate??normalizeAdDeadline(agreement.startDate)} onClose={()=>setReceiptOpen(false)} onSubmit={receipt=>dispatch({type:"recordReceipt",...receipt})}/>}
    {review && <ReviewDialog decision={review} onClose={()=>setReview(null)} dispatch={dispatch} unpaid={unpaid}/>}
  </div>;
}
function SupportReportCard({ reports, dispatch, draftOnly=false }: {reports:AgreementWorkflow["reports"];dispatch:WorkflowDispatch;draftOnly?:boolean}) {
  const [open,setOpen]=useState(false);const [subject,setSubject]=useState("");const [description,setDescription]=useState("");
  const [submitted,setSubmitted]=useState(false);
  const errors: Partial<ReturnType<typeof reportErrors>> = submitted ? reportErrors(subject,description):{};
  return <SectionCard title="پیگیری و پشتیبانی" icon={<LifeBuoy size={16}/>}><div className="flex flex-col gap-3"><div className="text-label leading-7 text-text-secondary">اگر در روند همکاری مشکلی پیش آمده، جزئیات آن را بنویسید.</div>{reports.map(report=><div key={report.id} className="rounded-lg border border-border-soft p-3 text-label"><b>{report.subject}</b><div className="mt-2 whitespace-pre-wrap break-words">{report.description}</div><div className="mt-1 text-caption text-text-secondary">{formatJalaliDate(report.at)}</div></div>)}<Button variant="secondary" fullWidth onClick={()=>{setSubmitted(false);setOpen(true);}}>گزارش مشکل</Button></div><Dialog isOpen={open} title={draftOnly?"آماده‌سازی گزارش همکاری":"ثبت گزارش همکاری"} onClose={()=>setOpen(false)}><form noValidate className="flex flex-col gap-3" onSubmit={e=>{e.preventDefault();setSubmitted(true);if(hasFieldErrors(reportErrors(subject,description)))return;if(dispatch({type:"report",subject,description})){setOpen(false);setSubject("");setDescription("");}}}><AdFormField label="موضوع" required maxLength={120} value={subject} onChange={setSubject} error={errors.subject}/><AdFormField label="شرح مشکل" type="textarea" required maxLength={2000} rows={5} value={description} onChange={setDescription} error={errors.description}/><Button type="submit" fullWidth>{draftOnly?"ذخیره گزارش":"ثبت گزارش"}</Button></form></Dialog></SectionCard>;
}
