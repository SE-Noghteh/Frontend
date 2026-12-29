import { deliveryStageSelection, deliveriesForStage } from "@/utils/deliveryStageSelection";
import { useNavigate } from "react-router-dom";
import { ContractFinanceStatement } from "@/components/features/Agreement/ContractFinanceStatement";
import { InternshipAllowanceCard } from "@/components/features/Agreement/InternshipAllowanceCard";
import { CollaborationFinance } from "@/components/features/Agreement/CollaborationSummaryCards";
import { createPortal } from "react-dom";
import { ContractFacts, contractRow } from "@/components/features/Agreement/ContractNegotiationUI";
import { useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, FileText, ChevronDown, FileCheck2, FilePenLine, History, LifeBuoy, MessageCircle, Star, Wallet } from "lucide-react";
import { parentPaymentAllowed, parentPaymentError } from "@/utils/contractParentApproval";
import { Notice } from "@/components/ui/Notice";
import { useToastStore } from "@/store/ui/useToastStore";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { SectionCard } from "@/components/ui/SectionCard";
import { AdFormField } from "@/components/features/EmployerCreateAd/AdFormField";
import { CollaborationRatingForm } from "@/components/features/Collaboration/CollaborationRatingForm";
import { formatJalaliDate, formatToman } from "@/utils/formatToman";
import { formatAdDeadline, normalizeAdDeadline } from "@/utils/employerAdStatus";
import { getEmployerAccessToken, PostingApiError } from "@/services/Employer/postingApi";
import { getEmployerAgreement, paymentCheckoutUrl } from "@/services/Employer/agreementApi";
import * as api from "@/services/Employer/agreementWorkflowApi";
import { internshipModeLabels, tehranDay } from "@/services/Employer/internshipPlan";
import { ExternalReceiptDialog } from "./ExternalReceiptDialog";
import { AgreementChangeTermsDialog } from "./AgreementChangeTermsDialog";
import { AgreementVersionList } from "./AgreementVersionList";
import { ReviewDialog } from "./AgreementWorkflowPanel";
import { contractChangeDeliveryAllowed, contractChangeStatusAllowed, receiptDeliveryAllowed } from "./validation";
import { settlementPreview } from "@/services/Collaboration/settlementPreview";
import { PreviewRatingCard } from "@/components/features/Collaboration/PreviewRatingCard";
import type { EmployerAgreement } from "@/types/Agreement/agreement";

const labels:Record<string,string> = {pending:"در انتظار",pending_approval:"در انتظار تأیید",awaiting_approval:"در انتظار تأیید",awaiting_job_seeker_approval:"در انتظار تأیید کارجو",awaiting_parent_approval:"در انتظار تأیید والد",awaiting_employer_approval:"در انتظار تأیید کارفرما",awaiting_payment:"در انتظار پرداخت",awaiting_employer_payment:"در انتظار پرداخت کارفرما",approved:"تأیید شده",approve:"تأیید شده",rejected:"رد شده",reject:"رد شده",request_revision:"درخواست اصلاح",revision_requested:"درخواست اصلاح",applied:"اعمال شده",open:"در حال بررسی",resolved:"رسیدگی شده",completed:"تکمیل شده",failed:"ناموفق",held:"در امانت",funded:"تأمین شده",simulated:"مرحله پرداخت ثبت شده",requires_reconciliation:"نیازمند بررسی پرداخت",paid_out:"واریز شده",paid:"پرداخت شده",cancelled:"لغو شده",unpaid:"پرداخت نشده",not_started:"شروع نشده"};
const label = (v?:string) => v?labels[v]??v:"—";
const formatRevisionDeadline = (value: string) => formatAdDeadline(/^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value)) ? tehranDay(value) : value);
const pendingChange = (c:api.ServerChange) => ["pending","pending_approval","awaiting_approval","awaiting_job_seeker_approval","awaiting_parent_approval","awaiting_employer_approval","awaiting_payment","awaiting_employer_payment","payment_pending","awaiting_difference_payment"].includes(c.status??"");
const optional = async <T,>(load:()=>Promise<T>) => {try{return await load();}catch(e){if(e instanceof PostingApiError && e.status===404)return undefined;throw e;}};
async function readResource<T>(load:()=>Promise<T>) {try{return {data:await load(),error:undefined};}catch(e){return {data:undefined,error:e instanceof Error?e.message:"دریافت اطلاعات ناموفق بود."};}}
function arrayResponse<T>(items:T[]) {if(!Array.isArray(items))throw new Error("ساختار پاسخ فهرست معتبر نیست.");return items;}

const secureLink = (v:string) => paymentCheckoutUrl(v);
const rating = (v?:api.ServerRating) => v && Number.isInteger(v.score) && v.score>=1 && v.score<=5 ? {stars:v.score,comment:v.comment??"",at:v.created_at??""} : undefined;
/** Local, responsive action layout for agreement cards; shared Button owns interaction styles. */
function WorkflowActionRow({ icon, title, description, children }: {
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return <div className="flex min-w-0 flex-wrap items-center gap-3 rounded-xl border border-border-soft bg-background-page/50 p-3 sm:p-3.5">
    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-green-8 text-green-2" aria-hidden="true">{icon}</span>
    <div className="min-w-[8rem] flex-1">
      <p className="text-label font-bold leading-6 text-text-primary">{title}</p>
      <p className="mt-1 text-caption leading-6 text-text-secondary">{description}</p>
    </div>
    <div className="flex w-full min-w-0 flex-wrap items-center justify-end gap-2 sm:w-auto">{children}</div>
  </div>;
}

function latestStageDelivery(deliveries: api.ServerDelivery[], stageId?: string) {
  return deliveries.filter(delivery => !stageId || delivery.stage_id === stageId).sort((a, b) => a.id - b.id).at(-1);
}

export function RealAgreementWorkflow({selectedStageIndex, agreement, onRefresh, showContractHistory, contractChangeStepAllowed, receiptStepAllowed, hideSupport=false, supportSlot, allowanceSlot, paymentSlot, movePayment=false}: {selectedStageIndex?:number;supportSlot?:HTMLElement|null;allowanceSlot?:HTMLElement|null;paymentSlot?:HTMLElement|null;movePayment?:boolean;hideSupport?:boolean;agreement:EmployerAgreement;onRefresh:()=>Promise<unknown>;showContractHistory:boolean;contractChangeStepAllowed:boolean;receiptStepAllowed:boolean}) {
  const navigate=useNavigate();
  const id=agreement.id, token=getEmployerAccessToken(), client=useQueryClient();
  const key=["employer-agreement-workflow",id,token];
  const query=useQuery({queryKey:key,queryFn:async()=>{
    const [versions,changes,deliveries,reports,ratings,dispute,settlement,schedule]=await Promise.all([
      readResource(async()=>arrayResponse(await api.listVersions(id))),readResource(async()=>arrayResponse(await api.listChanges(id))),readResource(async()=>arrayResponse(await api.listDeliveries(id))),readResource(async()=>arrayResponse(await api.listReports(id))),readResource(async()=>arrayResponse(await api.listRatings(id))),readResource(()=>optional(()=>api.getDispute(id))),readResource(()=>optional(()=>api.getSettlement(id))),readResource(()=>agreement.opportunityType==="internship"?optional(()=>api.getSchedule(id)):Promise.resolve(undefined)),
    ]);
    return {versions,changes,deliveries,reports,ratings,dispute,settlement,schedule};
  },retry:false,refetchInterval:8000,refetchOnWindowFocus:true});
  const showToast=useToastStore(state=>state.showToast);
  const [busy,setBusy]=useState(false), lock=useRef(false),[notice,setNotice]=useState("");
  const [edit,setEdit]=useState<EmployerAgreement|null>(null),[receipt,setReceipt]=useState(false),[history,setHistory]=useState(false),[versionHistory,setVersionHistory]=useState(false);
  const [review,setReview]=useState<{id:number;decision:"approve"|"revision"|"reject"}|null>(null);
  const [dialog,setDialog]=useState<{type:"report"}|{type:"dispute"}|{type:"change";change:api.ServerChange;decision:"approve"|"reject"}|{type:"payment";kind:"installments"|"change-requests";resourceId:number;amount:number}|null>(null);
  const [subject,setSubject]=useState(""),[description,setDescription]=useState("");
  const data=query.data;
  const workflow=agreement.serverWorkflow;
  const versions=data?.versions.data??workflow?.versions??[], changes=data?.changes.data??workflow?.change_requests??[], deliveries=data?.deliveries.data??workflow?.deliveries??[], reports=data?.reports.data??workflow?.reports??[], ratings=[...(data?.ratings.data??[]),...(workflow?.ratings??[])];
  const dispute=data?.dispute.data??workflow?.dispute, settlement=data?.settlement.data??workflow?.settlement, schedule=data?.schedule.data??agreement.paymentSchedule;
  const live=!query.isError && !!data && !busy;
  const canChange=live && !!data?.versions.data && !!data?.changes.data;
  const canReview=live && !!data?.deliveries.data;
  const canDispute=live && !data?.dispute.error;
  const canRate=live && !!data?.ratings.data;
  const paymentAllowed = parentPaymentAllowed({...agreement, serverWorkflow: {...workflow, versions}});
  const canInstallment=live && paymentAllowed && !!data?.schedule.data;
  const resourceErrors=data?[
    ["نسخه‌های قرارداد",showContractHistory ? data.versions.error : undefined],["درخواست‌های تغییر",showContractHistory ? data.changes.error : undefined],["تحویل‌ها",data.deliveries.error], ["گزارش‌ها",data.reports.error],["ارزیابی‌ها",data.ratings.error],["اختلاف",data.dispute.error],["تسویه",data.settlement.error],["برنامه پرداخت",data.schedule.error],
  ].filter((item):item is [string,string]=>!!item[1]):[];
  const preview=undefined as ReturnType<typeof settlementPreview>;
  const active=!preview && ["awaiting_job_seeker_approval","awaiting_parent_approval","awaiting_employer_payment","scheduled","in_progress"].includes(agreement.status);
  const working=!preview && agreement.status==="in_progress";
  const disputeOpen=(!!dispute?.id && !["resolved","completed","closed","cancelled"].includes(dispute.status??""))||["open","pending","under_review"].includes(agreement.disputeStatus??"");
  const receiptAllowed=!preview && receiptStepAllowed && receiptDeliveryAllowed(agreement.status,deliveries,disputeOpen) && receiptDeliveryAllowed(agreement.status,workflow?.deliveries??[],disputeOpen);
  // Close a stale receipt dialog when a server refresh moves the collaboration to another stage.
  if(receipt && !receiptAllowed)setReceipt(false);
  const currentChange=changes.find(c=>pendingChange(c)||(c.status==="approved"&&!!c.financial_reference));
  const currentStageId = workflow?.internship_progress?.current_stage_id;
  const selection = deliveryStageSelection(agreement.deliverables, workflow?.internship_progress, selectedStageIndex);
  const scopedDeliveries = agreement.opportunityType === "internship" ? deliveriesForStage(deliveries, selection) : deliveries;
  const latest = agreement.opportunityType === "internship" ? scopedDeliveries.at(-1) : latestStageDelivery(deliveries, currentStageId);
  const selectedIsCurrent = agreement.opportunityType !== "internship" || selection.isCurrent;
  const deliveryWaiting=!!latest && !latest.decided_at && (!latest.decision || ["pending","submitted","awaiting_review"].includes(latest.decision));
  const reviewAllowed=selectedIsCurrent && !preview && working && !disputeOpen && deliveryWaiting;
  const canProposeChange = !preview && contractChangeStatusAllowed(agreement.status) && contractChangeStepAllowed && !disputeOpen && !currentChange && !!agreement.activeVersionId && contractChangeDeliveryAllowed(deliveries) && contractChangeDeliveryAllowed(workflow?.deliveries??[]);
  const activeVersion=versions.find(v=>v.id===agreement.activeVersionId);
  const visibleAgreement={...agreement,serverTerms:activeVersion?.terms??agreement.serverTerms,versions:versions.map((v,i)=>({id:String(v.id),number:i+1,actor:"unknown" as const,amount:v.terms?.amount_toman??0,deliveryDate:v.terms?.delivery_deadline??"—",isCurrent:v.id===agreement.activeVersionId}))};
  async function run(task:()=>Promise<unknown>, done?:()=>void) {
    if(lock.current)return false; lock.current=true;setBusy(true);setNotice("");
    try { await task(); done?.(); await Promise.all([onRefresh(),client.invalidateQueries({queryKey:key}),client.invalidateQueries({queryKey:["employer-applicant-resume"]}),client.invalidateQueries({queryKey:["employer-applicant-detail"]})]); return true; }
    catch(e){showToast({tone:"error",title:e instanceof Error?e.message:"عملیات انجام نشد."});await Promise.allSettled([onRefresh(),client.invalidateQueries({queryKey:key})]);return false;}
    finally{lock.current=false;setBusy(false);}
  }
  const openText=(next:typeof dialog)=>{setSubject("");setDescription("");setDialog(next);};
  async function pay(kind:"installments"|"change-requests",resourceId:number,confirmedAmount:number) {
    await run(async()=>{
      const fresh=await getEmployerAgreement(Number(id));
      if(fresh.id!==id || fresh.adId!==agreement.adId)throw new Error("وضعیت توافق تغییر کرده است.");
      if(!parentPaymentAllowed(fresh)) throw new Error(parentPaymentError);
      if(kind==="installments") {
        const schedule=await api.getSchedule(id);
        if (schedule.mode === "end" || schedule.mode === "per_stage") throw new Error("کل کمک‌هزینهٔ این قرارداد در مرحلهٔ تأمین اولیه پرداخت می‌شود.");
        const part=schedule.installments?.find(p=>p.id===resourceId);
        if(!part || part.amount_toman!==confirmedAmount || !["pending","unpaid","failed","awaiting_payment","payment_pending","not_funded"].includes(part.funding_status??""))throw new Error("وضعیت قسط تغییر کرده است. اطلاعات پرداخت را دوباره بررسی کنید.");
      } else {
        const changes=await api.listChanges(id);
        const change=changes.find(c=>c.id===resourceId);
        if(!change || !["awaiting_payment","awaiting_employer_payment","payment_pending","awaiting_difference_payment"].includes(change.status??"") || (change.terms?.amount_toman??0)-(change.previous_terms?.amount_toman??fresh.amount)!==confirmedAmount)throw new Error("وضعیت یا مبلغ درخواست تغییر کرده است. دوباره بررسی کنید.");
      }
      const result=await api.payAdditional(fresh,kind,resourceId);
      if(result.status==="requires_reconciliation")setNotice("پرداخت نیازمند بررسی است؛ دوباره پرداخت نکنید.");
      else if(result.status==="pending") {const url=paymentCheckoutUrl(result.payment_url); if(url){window.location.assign(url);return;}setNotice("پرداخت هنوز تأیید نشده است.");}
      else if(result.status==="simulated")setNotice("مرحله پرداخت ثبت شد.");
      else setNotice("پاسخ پرداخت دریافت شد. وضعیت تأمین مبلغ را در اطلاعات قرارداد بررسی کنید.");
    },()=>setDialog(null));
  }
  function renderSupport(content: import("react").ReactNode, slot?: HTMLElement|null) { return slot ? createPortal(content,slot) : <SectionCard title="پیگیری و پشتیبانی" icon={<LifeBuoy size={16}/>} >{content}</SectionCard>; }
  function deliveryCard(d:api.ServerDelivery,i:number) {return <article key={d.id} className="ag-panel ag-delivery flex flex-col gap-3 text-label"><div className="flex justify-between gap-2"><b>نسخه {i.toLocaleString("fa-IR")}</b><span className="text-caption text-text-secondary">{formatJalaliDate(d.created_at??"—")}</span></div>{d.channel&&<span className="text-caption text-text-secondary">{d.channel==="onsite"?"تحویل حضوری":d.channel==="external"?"ارسال خارج از پلتفرم":"تحویل در پلتفرم"}{d.received_on?` · ${formatJalaliDate(d.received_on)}`:""}</span>}<p className="whitespace-pre-wrap break-words leading-7">{d.description}</p>{d.attachments?.map(a=><Button key={a.id} variant="secondary" disabled={busy} startIcon={<Download size={16}/>} onClick={()=>void run(async()=>{const url=await api.attachmentUrl(id,d.id,a.id);const link=document.createElement("a");link.href=url;link.target="_blank";link.rel="noopener noreferrer";link.click();})}>{a.name}</Button>)}{d.links?.map((link,i)=>secureLink(link)?<a key={i} href={secureLink(link)} target="_blank" rel="noopener noreferrer" className="break-all text-blue" dir="ltr">{link}</a>:<span key={i} className="break-all" dir="ltr">{link}</span>)}{d.files?.map((file,i)=><span key={i} className="flex items-center gap-2 break-all" dir="ltr"><FileText size={16} aria-hidden="true" className="shrink-0"/>{file}</span>)}{d.decision&&<div className="ag-delivery-feedback">{label(d.decision)}{d.comment?` — ${d.comment}`:""}{d.decision === "request_revision" && d.revision_deadline && <div className="mt-1 text-caption">مهلت اصلاح: {formatRevisionDeadline(d.revision_deadline)}</div>}</div>}</article>;}
  return <div className="flex min-w-0 flex-col gap-4">
    {query.isPending&&<p role="status" className="text-label text-text-secondary">در حال دریافت اطلاعات همکاری...</p>}
    {resourceErrors.length>0&&<Notice tone="warning"><div className="flex flex-col gap-2">{resourceErrors.map(([name,message])=><p key={name}>{name}: {message}</p>)}<Button variant="secondary" onClick={()=>void query.refetch()}>تلاش مجدد</Button></div></Notice>}
    {query.isError&&<Notice tone="error"><div className="flex flex-col gap-2">{query.error.message}<Button variant="secondary" onClick={()=>void query.refetch()}>تلاش مجدد</Button></div></Notice>}
    {notice&&<Notice tone="info">{notice}</Notice>}
    {showContractHistory && (canProposeChange || changes.length>0 || versions.length>0)&&<SectionCard title={canProposeChange ? "تغییر شرایط و نسخه‌های قرارداد" : "تاریخچه قرارداد"} icon={<History size={16}/>}><div className="flex flex-col gap-3 text-label">
      {canProposeChange && <WorkflowActionRow icon={<FilePenLine size={20}/>} title="اصلاح شرایط توافق" description="پیشنهاد تغییر مبلغ، تاریخ تحویل یا خروجی‌ها را ثبت کنید.">
        <Button size="sm" disabled={!canChange || !canReview} onClick={()=>{setEdit(visibleAgreement);}}>درخواست تغییر قرارداد</Button>
      </WorkflowActionRow>}
      {changes.map(c=>{const incoming=!api.employerRole(c.proposed_by)&&c.proposed_by==="job_seeker";const sameStart=(!c.terms?.start_date || normalizeAdDeadline(c.terms.start_date)===normalizeAdDeadline(agreement.startDate));const decided=c.decisions?.some(d=>api.employerRole(d.role));const paymentDue=["awaiting_payment","awaiting_employer_payment","payment_pending","awaiting_difference_payment"].includes(c.status??"");const difference=(c.terms?.amount_toman??0)-(c.previous_terms?.amount_toman??agreement.amount);return <div key={c.id} className="flex flex-col gap-2 rounded-xl border border-border-soft p-3"><b>پیشنهاد {api.employerRole(c.proposed_by)?"کارفرما":incoming?"کارجو":"تغییر شرایط"}</b><span>{label(c.status)}</span><span>مبلغ: {formatToman(c.terms?.amount_toman??0)}</span><span>تحویل: {formatJalaliDate(c.terms?.delivery_deadline??"—")}</span><span className="whitespace-pre-wrap break-words">{c.terms?.deliverables?.join("\n")}</span>{c.reason&&<p className="break-words">{c.reason}</p>}{active&&incoming&&!decided&&pendingChange(c)&&!paymentDue&&<div className="grid grid-cols-2 gap-2"><Button disabled={!canChange||!sameStart} onClick={()=>openText({type:"change",change:c,decision:"approve"})}>تأیید تغییر</Button><Button variant="secondary" color="error" disabled={!canChange} onClick={()=>openText({type:"change",change:c,decision:"reject"})}>رد تغییر</Button></div>}{incoming&&!sameStart&&<Notice tone="warning">تغییر تاریخ شروع از این بخش قابل تأیید نیست.</Notice>}{active&&paymentDue&&difference>0&&<Button disabled={!canChange||!paymentAllowed} onClick={()=>openText({type:"payment",kind:"change-requests",resourceId:c.id,amount:difference})}>پرداخت اختلاف مبلغ {formatToman(difference)}</Button>}</div>})}
      {!!versions.length&&<WorkflowActionRow icon={<History size={20}/>} title="نسخه‌های قرارداد" description={`${versions.length.toLocaleString("fa-IR")} نسخه ثبت شده؛ شرایط نسخه‌های قبلی را مرور کنید.`}>
        <Button variant="secondary" size="sm" aria-expanded={versionHistory} endIcon={<ChevronDown size={16} aria-hidden="true" className={`transition-transform ${versionHistory?"rotate-180":""}`}/>} onClick={()=>setVersionHistory(!versionHistory)}>{versionHistory?"بستن تاریخچه":"مشاهده تاریخچه نسخه‌ها"}</Button>
      </WorkflowActionRow>}
    </div></SectionCard>}{showContractHistory && versionHistory&&<AgreementVersionList agreement={visibleAgreement}/>}
    {!movePayment&&agreement.opportunityType==="internship"&&allowanceSlot&&createPortal(<InternshipAllowanceCard><div className="flex flex-col gap-3 text-label">{schedule&&<><b>{internshipModeLabels[schedule.mode==="funded_monthly"?"upfront-monthly":schedule.mode]??schedule.mode}</b>{schedule.mode==="unpaid"?<Notice tone="info">دوره بدون کمک‌هزینه است.</Notice>:<><ContractFacts>{contractRow("کل کمک‌هزینه",formatToman(schedule.total_toman))}{contractRow("مبلغ تأمین‌شده",formatToman(schedule.funded_toman))}{contractRow(preview?"مبلغ مورد انتظار برای واریز":"مبلغ تسویه‌شده",formatToman(preview?.amount??schedule.paid_out_toman))}</ContractFacts>{schedule.installments?.map(p=>{const due=normalizeAdDeadline(p.due_at);const payable=!["end","per_stage"].includes(schedule.mode)&&(active||agreement.status==="completed")&&!["awaiting_job_seeker_approval","awaiting_parent_approval"].includes(agreement.status)&&!disputeOpen&&["pending","unpaid","failed","awaiting_payment","payment_pending","not_funded"].includes(p.funding_status??"")&&(agreement.status==="awaiting_employer_payment"||!!due&&due<=tehranDay());return <div key={p.id} className="flex flex-col gap-2 rounded-xl border border-border-soft p-3"><b>قسط {p.number.toLocaleString("fa-IR")} · {formatToman(p.amount_toman)}</b><span>موعد تأمین: {formatJalaliDate(p.due_at??"—")}</span><span>موعد واریز: {formatJalaliDate(p.payout_due_at??"—")}</span><span>تأمین: {label(p.funding_status)}</span><span>واریز: {preview?"در انتظار تأیید واریز":label(p.payout_status)}</span>{payable&&<Button disabled={!canInstallment} onClick={()=>openText({type:"payment",kind:"installments",resourceId:p.id,amount:p.amount_toman})}>پرداخت قسط</Button>}</div>})}</>}</>}<ContractFinanceStatement role="employer" id={Number(id)} internship embedded /></div></InternshipAllowanceCard>,allowanceSlot)}
    {!movePayment&&paymentSlot&&schedule&&createPortal(<CollaborationFinance label="مبلغ تسویه‌شده" amount={formatToman(schedule.paid_out_toman)} remaining={typeof schedule.total_toman === "number" && typeof schedule.paid_out_toman === "number" ? formatToman(Math.max(0, schedule.total_toman - schedule.paid_out_toman)) : "—"}>{contractRow("کل کمک‌هزینه",formatToman(schedule.total_toman))}{contractRow("مبلغ تأمین‌شده",formatToman(schedule.funded_toman))}{contractRow("شیوه پرداخت",internshipModeLabels[schedule.mode==="funded_monthly"?"upfront-monthly":schedule.mode]??schedule.mode)}</CollaborationFinance>,paymentSlot)}
    {movePayment&&paymentSlot&&schedule&&createPortal(<><div className="ag-heading"><Wallet/><h2>برنامه پرداخت</h2></div><ContractFacts>{contractRow("شیوه پرداخت",internshipModeLabels[schedule.mode==="funded_monthly"?"upfront-monthly":schedule.mode]??schedule.mode)}{contractRow("کل کمک‌هزینه",formatToman(schedule.total_toman))}{contractRow("مبلغ تأمین‌شده",formatToman(schedule.funded_toman))}{contractRow("مبلغ تسویه‌شده",formatToman(schedule.paid_out_toman))}</ContractFacts></>,paymentSlot)}
    {(agreement.opportunityType==="internship"&&selectedStageIndex!==undefined||receiptAllowed||latest||(working&&query.isPending))&&<section className="ag-panel ag-delivery"><div className="ag-heading"><FileCheck2/><h2>{reviewAllowed?"نسخه تحویلی برای بررسی":"دریافت خروجی‌ها"}</h2></div><div className="flex flex-col gap-3">{query.isPending && !latest && <div role="status" aria-busy="true" className="flex items-center gap-2 rounded-xl border border-border-soft p-4 text-label text-text-secondary"><span className="size-5 animate-spin rounded-full border-2 border-border-soft border-t-current" aria-hidden="true"/>در حال دریافت اطلاعات تحویل...</div>}{receiptAllowed&&selectedIsCurrent&&<div className="ag-actions"><button type="button" className="ag-btn secondary" disabled={!canReview || !!data?.dispute.error} onClick={()=>setReceipt(true)}>ثبت دریافت خروجی</button></div>}{latest&&deliveryCard(latest,scopedDeliveries.length)}{!latest&&!query.isPending&&!data?.deliveries.error&&<p className="text-caption text-text-secondary">هنوز خروجی این نسخه ثبت نشده است.</p>}{reviewAllowed&&latest&&<><Button fullWidth disabled={!canReview} onClick={()=>setReview({id:latest.id,decision:"approve"})}>تأیید تحویل</Button><div className="grid grid-cols-2 gap-2"><Button variant="secondary" disabled={!canReview} onClick={()=>setReview({id:latest.id,decision:"revision"})}>درخواست اصلاح</Button><Button variant="secondary" color="error" disabled={!canReview} onClick={()=>setReview({id:latest.id,decision:"reject"})}>رد تحویل</Button></div></>}{agreement.opportunityType!=="internship"&&deliveries.length>1&&<Button variant="secondary" fullWidth onClick={()=>setHistory(!history)}>{history?"بستن تاریخچه":"مشاهده تاریخچه تحویل و اصلاح‌ها"}</Button>}{agreement.opportunityType!=="internship"&&history&&[...deliveries].sort((a,b)=>a.id-b.id).slice(0,-1).reverse().map((d,i)=>deliveryCard(d,deliveries.length-1-i))}</div></section>}
    {preview ? <SectionCard title="پایان کار و تسویه" icon={<FileCheck2 size={16}/>}><div className="flex flex-col gap-3 text-label"><Notice tone="success"><strong>{preview.unpaid?"تبریک! دوره بدون کمک‌هزینه پایان یافت.":"تبریک! تحویل نهایی تأیید شد."}</strong></Notice><div className="flex flex-wrap items-center justify-between gap-2"><span>مبلغ توافق‌شده</span><b>{formatToman(preview.amount)}</b></div><p className="text-caption text-text-secondary">وضعیت تسویه: در انتظار تأیید واریز.</p></div></SectionCard> : (settlement||agreement.settlementStatus||agreement.status==="completed")&&<SectionCard title="پایان کار و تسویه" icon={<FileCheck2 size={16}/>}><div className="flex flex-col gap-2 text-label">{agreement.paymentMode==="unpaid"?<span>دوره بدون کمک‌هزینه</span>:<><span>وضعیت تسویه: {label(settlement?.status??agreement.settlementStatus)}</span>{settlement?.seeker_amount_toman!==undefined&&<span>سهم کارجو: {formatToman(settlement.seeker_amount_toman)}</span>}{settlement?.employer_amount_toman!==undefined&&<span>سهم کارفرما: {formatToman(settlement.employer_amount_toman)}</span>}{settlement?.recorded_at&&<span>تاریخ ثبت: {formatJalaliDate(settlement.recorded_at)}</span>}</>}</div></SectionCard>}
    {preview && <PreviewRatingCard key={preview.key} storageKey={preview.key} role="employer" canSubmit={!query.isError&&!busy} ownServerRating={rating(ratings.find(r=>api.employerRole(r.role)))} otherServerRating={rating(ratings.find(r=>r.role==="job_seeker"))}/>}
    {!!dispute?.id&&<SectionCard title="اختلاف همکاری"><div className="flex flex-col gap-2 text-label"><span>{label(dispute.status)}</span><p className="break-words">{dispute.reason}</p>{dispute.comment&&<p className="break-words">{dispute.comment}</p>}{dispute.decision&&<span>نتیجه: {label(dispute.decision)}</span>}</div></SectionCard>}
    {(active||reports.length>0)&&(!hideSupport||supportSlot)&&renderSupport(
      <div className="flex flex-col gap-3 text-label">
        {active&&<WorkflowActionRow icon={<MessageCircle size={20}/>} title="نیاز به راهنمایی دارید؟" description="اگر در روند همکاری مشکلی پیش آمده، آن را برای پیگیری ثبت کنید.">
          <Button variant="secondary" size="sm" onClick={()=>navigate(`/employer/support/new?category=${agreement.opportunityType==="internship"?"internship":"collaboration"}&agreement=${id}`)}>گزارش مشکل</Button>
        </WorkflowActionRow>}
        {reports.length>0&&<div className="flex flex-col gap-2"><p className="text-caption font-medium text-text-secondary">گزارش‌های ثبت‌شده ({reports.length.toLocaleString("fa-IR")})</p>{reports.map(r=><article key={r.id} className="rounded-xl border border-border-soft p-3"><div className="flex flex-wrap items-center justify-between gap-2"><b className="min-w-0 break-words">{r.subject}</b><span className="rounded-md bg-green-8 px-2 py-1 text-caption text-green-2">{label(r.status)}</span></div><p className="mt-2 whitespace-pre-wrap break-words leading-7 text-text-secondary">{r.description}</p></article>)}</div>}
        {working&&!disputeOpen&&<WorkflowActionRow icon={<LifeBuoy size={20}/>} title="اختلاف همکاری" description="در صورت حل‌نشدن اختلاف، درخواست بررسی ثبت کنید.">
          <Button variant="secondary" size="sm" color="error" disabled={!canDispute} onClick={()=>openText({type:"dispute"})}>ثبت اختلاف</Button>
        </WorkflowActionRow>}
      </div>
    , hideSupport?supportSlot:null)}
    {!preview && (agreement.status==="completed"||ratings.length>0)&&<SectionCard title="ارزیابی همکاری" icon={<Star size={16}/>}><div className="flex flex-col gap-3"><CollaborationRatingForm title="نظر کارفرما درباره کارجو" value={rating(ratings.find(r=>api.employerRole(r.role)))} onSubmit={canRate&&agreement.status==="completed"?(score,comment)=>{void run(()=>api.rateAgreement(id,score,comment));return true;}:undefined} renderCommentField={(value,onChange)=><AdFormField label="نظر شما" type="textarea" required maxLength={1000} rows={4} value={value} onChange={onChange}/>}/><CollaborationRatingForm title="نظر کارجو درباره کارفرما" value={rating(ratings.find(r=>r.role==="job_seeker"))}/></div></SectionCard>}
    {edit&&canProposeChange&&<AgreementChangeTermsDialog agreement={edit} previous={null} onClose={()=>{if(!busy)setEdit(null);}} onSubmit={(terms,reason)=>run(async()=>{const fresh=await getEmployerAgreement(Number(id));if(fresh.activeVersionId!==edit.activeVersionId)throw new Error("نسخه قرارداد تغییر کرده است. دوباره فرم را باز کنید.");const latestDeliveries=await api.listDeliveries(id);if(!contractChangeStatusAllowed(fresh.status)||!contractChangeDeliveryAllowed(arrayResponse(latestDeliveries))||!contractChangeDeliveryAllowed(fresh.serverWorkflow?.deliveries??[]))throw new Error("در وضعیت فعلی همکاری امکان ثبت درخواست تغییر قرارداد وجود ندارد.");return api.proposeChange(edit,terms,reason);},()=>setEdit(null))}/>}
    {receipt&&receiptAllowed&&<ExternalReceiptDialog onsite={agreement.workMode!=="online"} startDate={normalizeAdDeadline(agreement.startDate)} onClose={()=>{if(!busy)setReceipt(false);}} onSubmit={value=>run(async()=>{
      const [fresh,latestDeliveries,freshDispute]=await Promise.all([getEmployerAgreement(Number(id)),api.listDeliveries(id),optional(()=>api.getDispute(id))]);
      const currentDispute=freshDispute??fresh.serverWorkflow?.dispute;
      const blockedByDispute=(!!currentDispute?.id&&!['resolved','completed','closed','cancelled'].includes(currentDispute.status??""))||['open','pending','under_review'].includes(fresh.disputeStatus??"");
      if(fresh.id!==id || fresh.adId!==agreement.adId || !receiptDeliveryAllowed(fresh.status,arrayResponse(latestDeliveries),blockedByDispute) || !receiptDeliveryAllowed(fresh.status,fresh.serverWorkflow?.deliveries??[],blockedByDispute))throw new Error("ثبت دریافت خروجی فقط در مرحله انجام همکاری یا اصلاح مجاز است.");
      return api.recordReceipt(id,value);
    },()=>setReceipt(false))}/>}
    {review&&!preview&&<ReviewDialog decision={review.decision} onClose={()=>{if(!busy)setReview(null);}} dispatch={action=>action.type==="review"?run(async()=>{const fresh=await getEmployerAgreement(Number(id));const versions=await api.listDeliveries(id);const latest=latestStageDelivery(versions,fresh.serverWorkflow?.internship_progress?.current_stage_id);if(fresh.status!=="in_progress"||!latest||latest.id!==review.id||latest.decided_at||!["","pending","submitted","awaiting_review"].includes(latest.decision??""))throw new Error("وضعیت تحویل تغییر کرده است؛ دوباره بررسی کنید.");return api.decideDelivery(id,review.id,action.decision,action.comment,action.deadline);},()=>setReview(null)):false} unpaid={agreement.paymentMode==="unpaid"} approvalText={agreement.opportunityType === "internship" ? "نتیجهٔ این نسخه ثبت می‌شود. وضعیت آزادسازی وجه طبق شیوهٔ پرداخت قرارداد در صورت‌حساب نمایش داده می‌شود." : undefined}/>}
    {dialog&&!preview&&(showContractHistory || (dialog.type!=="change" && !(dialog.type==="payment" && dialog.kind==="change-requests")))&&<Dialog showCloseButton={false} isOpen isDismissible={!busy} title={dialog.type==="payment"?"تأیید پرداخت":dialog.type==="report"?"ثبت گزارش همکاری":dialog.type==="dispute"?"ثبت اختلاف":"بررسی درخواست تغییر"} onClose={()=>{if(!busy)setDialog(null);}}><form className="flex flex-col gap-3" onSubmit={e=>{e.preventDefault();if(dialog.type==="payment"){void pay(dialog.kind,dialog.resourceId,dialog.amount);return;}if(dialog.type==="report"&&(!subject.trim()||!description.trim())||dialog.type==="dispute"&&!description.trim())return;const task=dialog.type==="report"?()=>api.reportProblem(id,subject.trim(),description.trim()):dialog.type==="dispute"?()=>api.openDispute(id,description.trim()):()=>api.decideChange(id,dialog.change.id,dialog.decision,description.trim());void run(task,()=>setDialog(null));}}>{dialog.type==="payment"?<p>مبلغ: <b>{formatToman(dialog.amount)}</b></p>:<>{dialog.type==="report"&&<AdFormField label="موضوع" required maxLength={200} value={subject} onChange={setSubject}/>}<AdFormField label={dialog.type==="change"?"توضیحات (اختیاری)":"شرح مشکل"} type="textarea" required={dialog.type!=="change"} rows={4} maxLength={dialog.type==="report"?5000:2000} value={description} onChange={setDescription}/></>}<div className="flex gap-2"><Button className="flex-1" variant="secondary" disabled={busy} onClick={()=>setDialog(null)}>انصراف</Button><Button className="flex-1" type="submit" loading={busy} disabled={busy}>{dialog.type==="payment"?"تأیید پرداخت":dialog.type==="change"?(dialog.decision==="approve"?"تأیید":"رد درخواست"):"ثبت"}</Button></div></form></Dialog>}
  </div>;
}
