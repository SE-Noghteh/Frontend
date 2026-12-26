import { WorkspaceChat } from "@/components/features/Agreement/WorkspaceChat";
import { ExecutionHero } from "@/components/features/Agreement/ExecutionHero";
import { ExecutionStagePlan } from "@/components/features/Agreement/ExecutionStagePlan";
import { CollaborationStepper, type CollaborationStepState } from "@/components/features/Collaboration/CollaborationStepper";
import { InternshipAgreementHero } from "@/components/features/Agreement/InternshipAgreementHero";
import { AgreementNegotiationStepper } from "@/components/features/Agreement/AgreementNegotiationStepper";
import { isNegotiating } from "@/components/features/Agreement/model";
import type { SettlementPreview } from "@/services/Collaboration/settlementPreview";
import { PreviewRatingCard } from "@/components/features/Collaboration/PreviewRatingCard";
import { parentConsent, parentConsentLabels, afterSeekerApproval } from "@/utils/contractParentApproval";
import { FileText, ShieldCheck, Wallet } from "lucide-react";
import { Dropdown } from "@/components/ui/Dropdown";
import { seekerDropdownColors } from "@/data/seekerDropdownColors";
import { FileDropZone } from "@/components/ui/FileDropZone";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { SectionCard } from "@/components/ui/SectionCard";
import { StatusChip } from "@/components/ui/StatusChip";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { CollabStepper } from "@/components/features/SeekerCollabDetail/CollabStepper";
import { AdKindTag } from "@/components/features/SeekerAds/AdKindTag";
import { SeekerChangeTermsDialog } from "@/components/features/SeekerCollabDetail/SeekerChangeTermsDialog";
import { MyMessageCard } from "@/components/features/SeekerRequestDetail/MyMessageCard";
import { isRequestPhase } from "@/services/Seeker/seekerRequestLifecycle";
import { AgreementVersionList } from "@/components/features/EmployerAgreement/AgreementVersionList";
import { CollaborationRatingForm } from "@/components/features/Collaboration/CollaborationRatingForm";
import { AdFormField } from "@/components/features/EmployerCreateAd/AdFormField";
import { useOpportunity } from "@/hooks/useOpportunity";
import { useSeekerAgreement, useSeekerWorkflow, useSeekerCollaborationCards, useSeekerIdentity, seekerAgreementKey, seekerWorkflowKey, seekerApplicationKey } from "@/hooks/useSeekerCollaboration";
import { agreementFromApi } from "@/services/Employer/agreementApi";
import { employerRole, type ServerRating, type ServerChange } from "@/services/Employer/agreementWorkflowApi";
import * as api from "@/services/Seeker/seekerCollaborationApi";
import { agreementView, serverLabel } from "@/services/Seeker/seekerAgreementView";
import { formatToman, formatJalaliDate } from "@/utils/formatToman";
import { useToastStore } from "@/store/ui/useToastStore";
import type { EmployerAgreement } from "@/types/Agreement/agreement";

const liveStatuses = ["awaiting_job_seeker_approval","awaiting_parent_approval","awaiting_employer_payment","scheduled","in_progress"];
const parentChangeStatuses = ["awaiting_parent", "awaiting_parent_approval"];
const pendingStatuses = [...parentChangeStatuses,"awaiting_seeker", "awaiting_employer","pending","pending_approval","awaiting_approval","awaiting_job_seeker_approval","awaiting_employer_approval","awaiting_payment","awaiting_employer_payment","payment_pending","awaiting_difference_payment"];
const paymentStatuses = ["awaiting_payment","awaiting_employer_payment","payment_pending","awaiting_difference_payment"];
const pendingChange = (c: ServerChange) => pendingStatuses.includes(c.status??"");
const waitingParentChange = (c: ServerChange) => parentChangeStatuses.includes(c.status ?? "");
const waitingParent = (a: api.SeekerAgreement, changes: ServerChange[]) => a.status === "awaiting_parent_approval" || (liveStatuses.includes(a.status) && changes.some(waitingParentChange));
const parentWaitMessage = "شما شرایط همکاری را تأیید کرده‌اید. اکنون والد باید شرایط را بررسی و تأیید کند. پرداخت کارفرما پس از تأییدهای لازم امکان‌پذیر است.";
const actionAllowed = (a: api.SeekerAgreement, action: string) => !Array.isArray(a.allowed_actions) || a.allowed_actions.includes(action);
// Delivery and payout share the in_progress contract status. A delivery (including
// a requested revision) permanently closes the window for new change proposals.
const inactiveDeliveryStatuses = ["", "none", "not_started", "not_submitted"];
const inactiveSettlementStatuses = ["", "none", "not_started", "not_applicable"];
type SeekerWorkflow = Awaited<ReturnType<typeof api.getWorkflow>>;
function deliveryOrPayoutStarted(agreement: api.SeekerAgreement, workflow?: SeekerWorkflow) {
  const deliveryStatus = agreement.delivery_status?.trim().toLowerCase() ?? "";
  const settlementStatus = agreement.settlement_status?.trim().toLowerCase() ?? "";
  const settlements = [agreement.workflow?.settlement, workflow?.settlement.data];
  return agreement.status === "completed" ||
    !inactiveDeliveryStatuses.includes(deliveryStatus) ||
    !!agreement.workflow?.deliveries?.length || !!workflow?.deliveries.data?.length ||
    !inactiveSettlementStatuses.includes(settlementStatus) ||
    settlements.some(record => !!record && (
      !!record.recorded_at || !!record.reference ||
      !record.status || !inactiveSettlementStatuses.includes(record.status.trim().toLowerCase())
    ));
}
function changeStageAvailable(agreement: api.SeekerAgreement, workflow?: SeekerWorkflow) {
  return agreement.status === "in_progress" && !!workflow?.deliveries.data &&
    !workflow.deliveries.error && !workflow.settlement.error &&
    !deliveryOrPayoutStarted(agreement, workflow);
}
const changeStageError = "درخواست تغییر شرایط فقط در مرحله انجام کار، پیش از تحویل و تسویه، امکان‌پذیر است.";
const employerApproved = (c: ServerChange) => c.decisions?.some(d => employerRole(d.role) && ["approve", "approved"].includes(d.decision ?? ""));
const awaitingEmployer = (c: ServerChange) => c.proposed_by === "job_seeker" && pendingChange(c) && !paymentStatuses.includes(c.status ?? "") && !employerApproved(c) && c.status !== "awaiting_job_seeker_approval" && !waitingParentChange(c);
const canSeekerDecideChange = (c: ServerChange) => pendingChange(c) && !paymentStatuses.includes(c.status ?? "") && !waitingParentChange(c) && !["awaiting_employer", "awaiting_employer_approval"].includes(c.status ?? "") && !c.decisions?.some(d => d.role === "job_seeker") && (employerRole(c.proposed_by) || (c.proposed_by === "job_seeker" && (["awaiting_seeker", "awaiting_job_seeker_approval"].includes(c.status ?? "") || employerApproved(c))));
const deliveryMime = (file: File) => {
  const ext = file.name.split(".").pop()?.toLowerCase();
  const expected = ext === "pdf" ? "application/pdf" : ext === "png" ? "image/png" : ext === "jpg" || ext === "jpeg" ? "image/jpeg" : undefined;
  return expected && (!file.type || file.type === "application/octet-stream" || file.type === expected) ? expected : undefined;
};
const rating = (r?: ServerRating) => r && Number.isInteger(r.score) && r.score >= 1 && r.score <= 5 ? {stars:r.score,comment:r.comment??"",at:r.created_at??""} : undefined;
const expired = (value?: string) => !!value && Number.isFinite(Date.parse(value)) && Date.parse(value)<=Date.now();
const amount = (n?:number) => typeof n === "number" ? formatToman(n) : "—";
const date = (v?:string) => formatJalaliDate(v??"");
const deliveryChannels = { platform: "در سامانه", onsite: "حضوری", external: "خارج از سامانه" } as const;
type Action = {kind:"decision";decision:"approve"|"reject";version:number}|{kind:"cancel"}|{kind:"change";change:ServerChange;decision:"approve"|"reject"}|{kind:"delivery"}|{kind:"report"}|{kind:"dispute"};
function Row({title,children}:{title:string;children:ReactNode}) {return <div className="flex flex-wrap items-baseline justify-between gap-2 text-label"><span className="text-text-secondary">{title}</span><span className="font-medium break-words">{children}</span></div>;}
function Item({children}:{children:ReactNode}) {return <article className="flex flex-col gap-2 rounded-xl border border-border-soft p-3 text-label">{children}</article>;}
function ErrorNote({error}:{error?:string}) {return error?<Notice tone="error">{error}</Notice>:null;}

export default function SeekerCollabDetailPage({contractId,requestContext,agreementRoute=false,embedded=false}:{contractId?:string;embedded?:boolean;agreementRoute?:boolean;requestContext?:{id:string;message:string;sentAt:string}} = {}) {
  const params = useParams(); const collabId=contractId??params.collabId; const q=useSeekerAgreement(collabId); const raw=q.data;
  const navigate=useNavigate();
  const identity=useSeekerIdentity();
  const workflow=useSeekerWorkflow(raw?String(raw.id):undefined, raw?.opportunity_type==="internship");
  const cards=useSeekerCollaborationCards();
  const card=cards.data?.data.find(item=>item.contract_id===raw?.id);
  const opportunity=useOpportunity(raw&&(!card?.employer_name||isNegotiating(raw.status))?String(raw.job_posting_id):undefined);
  const client=useQueryClient(); const toast=useToastStore(s=>s.showToast);
  const [dialog,setDialog]=useState<Action|null>(null), [editing,setEditing]=useState<EmployerAgreement|null>(null);
  const [description,setDescription]=useState(""), [subject,setSubject]=useState(""), [links,setLinks]=useState(""), [files,setFiles]=useState<File[]>([]), [channel,setChannel]=useState<"platform"|"onsite"|"external">("platform");
  const [busy,setBusy]=useState(false), [error,setError]=useState(""); const lock=useRef(false);
  const close=()=>{if(!lock.current){setDialog(null);setEditing(null);}};
  const open=(action:Action)=>{setDescription("");setSubject("");setLinks("");setFiles([]);setChannel("platform");setError("");setDialog(action);};
  async function refresh(){await Promise.all([client.invalidateQueries({queryKey:seekerAgreementKey}),client.invalidateQueries({queryKey:seekerWorkflowKey}),client.invalidateQueries({queryKey:seekerApplicationKey})]);}
  async function run(task:()=>Promise<unknown>,done?:()=>void){if(lock.current)return false;lock.current=true;setBusy(true);setError("");try{await task();done?.();toast({tone:"success",title:"عملیات ثبت شد"});await refresh();return true;}catch(e){const msg=api.seekerApiError(e);setError(msg);toast({tone:"error",title:msg});await Promise.allSettled([refresh()]);return false;}finally{lock.current=false;setBusy(false);}}
  if(!collabId||!/^\d+$/.test(collabId))return <SectionCard>شناسه همکاری معتبر نیست.<ButtonLink to="/seeker/collabs" variant="secondary">بازگشت</ButtonLink></SectionCard>;
  if(q.isPending)return <SectionCard>در حال دریافت قرارداد...</SectionCard>;
  if(!raw)return <SectionCard><Notice tone="error">{api.seekerApiError(q.error)}</Notice><Button variant="secondary" onClick={()=>void q.refetch()}>تلاش مجدد</Button><ButtonLink to="/seeker/collabs" variant="text">بازگشت</ButtonLink></SectionCard>;
  const id=String(raw.id), a=agreementFromApi(raw), w=workflow.data;
  if(raw.opportunity_type!=="internship")return <Navigate replace to={`/seeker/${isNegotiating(raw.status)?"agreements":"collabs"}/work/${id}`}/>;
  // Negotiation takes precedence over the legacy request phase (the statuses overlap).
  if(!busy && isNegotiating(raw.status) && !agreementRoute) return <Navigate to={`/seeker/agreements/${id}`} replace/>;
  if(!busy && !requestContext && !isNegotiating(raw.status) && isRequestPhase(raw.status) && raw.job_application_id) return <Navigate to={`/seeker/requests/${raw.job_application_id}`} replace/>;
  if(!busy && (requestContext || agreementRoute) && ["awaiting_employer_payment","scheduled","in_progress","completed","awaiting_work_funding"].includes(raw.status)) return <Navigate to={`/seeker/internships/${raw.job_posting_id}/${id}`} replace/>;
  const versions=w?.versions.data??raw.workflow?.versions??[], changes=w?.changes.data??raw.workflow?.change_requests??[], deliveries=w?.deliveries.data??raw.workflow?.deliveries??[], reports=w?.reports.data??raw.workflow?.reports??[], ratings=[...(w?.ratings.data??[]),...(raw.workflow?.ratings??[])];
  const dispute=w?.dispute.data??raw.workflow?.dispute, settlement=w?.settlement.data??raw.workflow?.settlement, schedule=w?.schedule.data??raw.payment_schedule;
  const preview:SettlementPreview|undefined=undefined as SettlementPreview|undefined;
  const baseView=agreementView(raw,!!preview);
  const activeVersion=versions.find(v=>v.id===raw.active_version_id), terms=activeVersion?.terms??a.serverTerms;
  const profileRequiresParent = identity.data && String(identity.data.id) === String(raw.job_seeker_id) ? identity.data.parent_approval_required : undefined;
  const consent = parentConsent(raw.requires_parent_approval, raw.status, raw.active_version_id, versions, profileRequiresParent);
  const inconsistentParent = profileRequiresParent === true && raw.requires_parent_approval !== true;
  const canApproveParentRequirement = raw.requires_parent_approval === true || (raw.requires_parent_approval === false && profileRequiresParent === false);
  const parentUnverified = afterSeekerApproval.includes(raw.status) && (consent === "pending" || consent === "unknown" || consent === "rejected");
  const parentWaiting = waitingParent(raw, changes);
  const latestChange = [...changes].sort((x,y)=>y.id-x.id)[0];
  const latestParentChangeDecision = latestChange?.decisions?.filter(d=>d.role === "parent").at(-1)?.decision;
  const parentChangeApproved = ["approve", "approved"].includes(latestParentChangeDecision ?? "");
  const parentChangeRejected = ["reject", "rejected"].includes(latestParentChangeDecision ?? "");
  const showParentStep = raw.requires_parent_approval === true || profileRequiresParent === true || parentWaiting || raw.status === "parent_rejected";
  const earlyStage = ["awaiting_job_seeker_approval", "awaiting_parent_approval", "awaiting_employer_payment"].includes(raw.status);
  const parentStepActive = showParentStep && earlyStage && parentWaiting;
  const view = parentWaiting && !earlyStage ? {...baseView,label:"در انتظار تأیید والد برای تغییر شرایط",tone:"warning" as const} : parentStepActive ? { ...baseView, label: "در انتظار تأیید والد", tone: "warning" as const } : showParentStep && raw.status === "awaiting_employer_payment" && parentUnverified ? { ...baseView, label: "نیازمند بررسی تأیید والد", tone: "warning" as const } : baseView;
  const steps: typeof baseView.steps = !showParentStep ? baseView.steps :
    parentStepActive ? ["done", "current", "upcoming", "upcoming", "upcoming", "upcoming"] :
    raw.status === "parent_rejected" ? ["done", "failed", "upcoming", "upcoming", "upcoming", "upcoming"] :
    raw.status === "awaiting_employer_payment" && parentUnverified ? ["done", "current", "upcoming", "upcoming", "upcoming", "upcoming"] :
    [baseView.steps[0], baseView.steps[0] === "done" ? "done" : "upcoming", ...baseView.steps.slice(1)];
  const visible:EmployerAgreement={...a,serverTerms:terms,deliverables:(Array.isArray(terms?.deliverables)?terms.deliverables.join("\n"):a.deliverables)||a.deliverables,versions:versions.map((v,i)=>({id:String(v.id),number:i+1,actor:"unknown",amount:v.terms?.amount_toman??0,deliveryDate:v.terms?.delivery_deadline??"—",isCurrent:v.id===a.activeVersionId}))};
  const active=!preview&&liveStatuses.includes(raw.status), working=!preview&&raw.status==="in_progress", ready=!q.isError&&!busy&&!!w;
  const disputeOpen=(!!dispute?.id&&!['resolved','completed','closed','cancelled'].includes(dispute.status??""))||["open","pending","under_review"].includes(raw.dispute_status??"");
  const currentChange=changes.some(c=>pendingChange(c)||(c.status==="approved"&&!!c.financial_reference));
  const latest=[...deliveries].sort((x,y)=>x.id-y.id).at(-1);
  const deliveryWaiting=!!latest&&!latest.decided_at&&(!latest.decision||["pending","submitted","awaiting_review"].includes(latest.decision));
  const canDecide=ready&&!parentWaiting&&actionAllowed(raw,"decide_agreement")&&raw.status==="awaiting_job_seeker_approval"&&!!raw.active_version_id&&!expired(raw.seeker_decision_deadline)&&!!w?.changes.data&&!changes.some(pendingChange);
  const changeStageBlocked=deliveryOrPayoutStarted(raw,w);
  const canChange=ready&&!parentWaiting&&!parentUnverified&&actionAllowed(raw,"propose_change")&&changeStageAvailable(raw,w)&&!disputeOpen&&!currentChange&&!!raw.active_version_id&&!!w?.versions.data&&!!w?.changes.data;
  const canDeliver=ready&&!parentWaiting&&!parentUnverified&&working&&!disputeOpen&&!deliveryWaiting&&!!w?.deliveries.data&&(!latest||["request_revision","revision_requested"].includes(latest.decision??""));
  const unpaidAfterDeadline = (value: api.SeekerAgreement) => value.status === "awaiting_employer_payment" && expired(value.payment_deadline) && !["held", "simulated", "requires_reconciliation"].includes(value.payment_status ?? "") && !(typeof value.held_amount_toman === "number" && value.held_amount_toman > 0);
  const canCancel=ready&&!parentWaiting&&!parentUnverified&&unpaidAfterDeadline(raw);
  const ownRating=ratings.find(r=>r.role==="job_seeker");
  async function submit(event:FormEvent){event.preventDefault(); if(!dialog)return;const d=dialog;
    if(d.kind==="delivery") {if(files.length>5||files.some(f=>!deliveryMime(f))){setError("حداکثر ۵ فایل PDF، PNG یا JPEG مجاز است.");return;}if(!description.trim()&&!links.trim()&&!files.length){setError("توضیح، پیوند یا فایل تحویل را وارد کنید.");return;}if(links.split(/\n+/).filter(s=>s.trim()).length>20){setError("حداکثر ۲۰ پیوند مجاز است.");return;}}
    const ok = await run(async()=>{const fresh=await api.getSeekerAgreement(id);if(fresh.status!==raw!.status)throw new Error("وضعیت قرارداد تغییر کرده است. دوباره بررسی کنید.");
      switch(d.kind){
        case "decision": {
          if(fresh.active_version_id!==d.version||fresh.status!=="awaiting_job_seeker_approval"||expired(fresh.seeker_decision_deadline))throw new Error("نسخه یا مهلت قرارداد تغییر کرده است.");
          const freshWorkflow = await api.getWorkflow(id,fresh.opportunity_type==="internship");
          if (!freshWorkflow.changes.data || freshWorkflow.changes.error) throw new Error("وضعیت تغییر شرایط قابل بررسی نیست؛ دوباره تلاش کنید.");
          if (waitingParent(fresh,freshWorkflow.changes.data) || freshWorkflow.changes.data.some(pendingChange) || !actionAllowed(fresh,"decide_agreement")) throw new Error("درخواست تغییر شرایط هنوز در حال بررسی است؛ پذیرش مجدد مجاز نیست.");
          if(d.decision === "approve" && fresh.requires_parent_approval !== true) {
            const currentIdentity = await identity.refetch();
            if(currentIdentity.isError || String(currentIdentity.data?.id) !== String(fresh.job_seeker_id) || currentIdentity.data?.parent_approval_required !== false || fresh.requires_parent_approval !== false) throw new Error("نیاز به تأیید والد در پروفایل و قرارداد باید پیش از پذیرش مشخص و هماهنگ باشد.");
          }
          return api.decideAgreement(id,d.decision,d.version,description.trim());
        }
        case "cancel":if(waitingParent(fresh,fresh.workflow?.change_requests??[])||!unpaidAfterDeadline(fresh))throw new Error("لغو در این وضعیت مجاز نیست.");return api.cancelAgreement(id,description.trim());
        case "change": {const freshWorkflow=await api.getWorkflow(id,fresh.opportunity_type==="internship");const change=freshWorkflow.changes.data?.find(c=>c.id===d.change.id);if(!change||waitingParent(fresh,freshWorkflow.changes.data??[])||!canSeekerDecideChange(change))throw new Error("وضعیت پیشنهاد تغییر کرده است.");return api.decideChange(id,d.change.id,d.decision,description.trim());}
        case "delivery": {const freshConsent=parentConsent(fresh.requires_parent_approval,fresh.status,fresh.active_version_id,fresh.workflow?.versions??versions,profileRequiresParent); if(waitingParent(fresh,fresh.workflow?.change_requests??[]) || fresh.status!=="in_progress" || !["approved","not-required"].includes(freshConsent))throw new Error("وضعیت تأیید والد یا شروع قرارداد معتبر نیست.");return api.submitDelivery(id,description.trim(),links.split(/\n+/).map(s=>s.trim()).filter(Boolean),files.map(f=>f.type===deliveryMime(f)?f:new File([f],f.name,{type:deliveryMime(f),lastModified:f.lastModified})),channel); }
        case "report":return api.reportProblem(id,subject.trim(),description.trim());
        case "dispute":return api.openDispute(id,description.trim());
      }
    },()=>setDialog(null));
    if(ok&&d.kind==="decision"&&d.decision==="approve"){
      // Do not move on a failed request or assume a successful response changed the stage.
      try{const confirmed=await api.getSeekerAgreement(id);if(!isRequestPhase(confirmed.status)&&!isNegotiating(confirmed.status)){toast({tone:"success",title:"شرایط را تأیید کردید",description:"ادامه فرایند از بخش کارآموزی‌ها قابل پیگیری است."});navigate(`/seeker/internships/${confirmed.job_posting_id}/${id}`,{replace:true});}else{toast({tone:"info",title:"تصمیم ثبت شد",description:"منتظر به‌روزرسانی وضعیت قرارداد از سرور باشید."});}}catch{toast({tone:"info",title:"تصمیم ثبت شد",description:"برای مشاهده وضعیت جدید، صفحه را به‌روز کنید."});}
    }
  }
  const dialogTitle=dialog?.kind==="decision"?(dialog.decision==="approve"?"تأیید شرایط قرارداد":"رد شرایط قرارداد"):dialog?.kind==="change"?(dialog.decision==="approve"?"تأیید تغییر شرایط":"رد تغییر شرایط"):dialog?.kind==="delivery"?"ثبت تحویل":dialog?.kind==="report"?"گزارش مشکل":dialog?.kind==="dispute"?"ثبت اختلاف":"لغو همکاری";
  const internshipNegotiation=!requestContext&&a.opportunityType==="internship"&&isNegotiating(raw.status);
  const internshipExecution=!requestContext&&!internshipNegotiation&&a.opportunityType==="internship";
  const studio=internshipNegotiation||internshipExecution;
  const internshipSteps:CollaborationStepState[]=baseView.steps[0]==="failed"?["failed","upcoming","upcoming"]:raw.status==="completed"?["done","done",settlement?.status==="completed"||schedule?.mode==="unpaid"?"done":"current"]:raw.status==="awaiting_employer_payment"?["current","upcoming","upcoming"]:latest?.decision==="approve"?["done","done","current"]:["done","current","upcoming"];
  return <div dir="rtl" className={internshipNegotiation?"ag-studio ag-seeker ag-negotiation ag-internship-contract":internshipExecution?"ag-studio ag-seeker ag-workspace ag-internship":"flex flex-col gap-4 lg:gap-5"}>
    {internshipNegotiation?<InternshipAgreementHero title={a.title} role="seeker"/>:internshipExecution?<ExecutionHero role="seeker" title={a.title} internship back={embedded?`/seeker/internships`:undefined}/>:<PageHeader breadcrumb={requestContext?[{label:"درخواست‌های من",to:"/seeker/requests"},{label:"جزئیات درخواست"}]:[{label:isNegotiating(raw.status)?"تنظیم قراردادها":"همکاری‌ها",to:isNegotiating(raw.status)?"/seeker/agreements":"/seeker/collabs"},{label:isNegotiating(raw.status)?"جزئیات قرارداد":"جزئیات همکاری"}]} title={a.title} subtitle={card?.employer_name??opportunity.data?.employerName??`شناسه کارفرما: ${raw.employer_id??"—"}`} eyebrow={<><AdKindTag kind={a.opportunityType==="internship"?"internship":"work"}/><StatusChip tone={view.tone}>{requestContext&&raw.status==="awaiting_job_seeker_approval"&&!parentWaiting?"پذیرفته‌شده؛ نیازمند تأیید شما":view.label}</StatusChip></>} />}
    {internshipNegotiation?<AgreementNegotiationStepper internship stage={raw.status==="awaiting_parent_approval"?1:0}/>:internshipExecution?<CollaborationStepper steps={internshipSteps} labels={[schedule?.mode==="unpaid"?"شروع دوره":"تأمین کمک‌هزینه","انجام و تحویل نسخه‌ها","پایان دوره و گواهی"]}/>:<CollabStepper steps={steps} requiresParent={showParentStep}/>} 
    {requestContext&&raw.status==="awaiting_job_seeker_approval"&&!parentWaiting&&<Notice tone="warning">کارفرما درخواست شما را پذیرفته است. شرایط قرارداد را بررسی کنید و در صورت موافقت، آن را تأیید کنید. بعد از تأیید، ادامه مراحل در بخش همکاری‌ها نمایش داده می‌شود.</Notice>}
    {!requestContext&&!parentWaiting&&raw.status==="awaiting_employer_payment"&&!parentUnverified&&<Notice tone="info">تأییدهای لازم انجام شده است. اکنون نوبت پرداخت کارفرماست؛ فعلاً نیازی به اقدام شما نیست.</Notice>}
    {!requestContext&&!parentWaiting&&raw.status==="in_progress"&&!preview&&<Notice tone="info">{disputeOpen?"اختلاف ثبت شده است و در انتظار رسیدگی است.":deliveryWaiting?"خروجی ارسال شده؛ منتظر بررسی کارفرما باشید.":canDeliver?(latest?"اصلاحات خواسته‌شده را بررسی و نسخه اصلاح‌شده را تحویل دهید.":"همکاری آغاز شده است. خروجی را تا مهلت تحویل در همین صفحه ارسال کنید."):"وضعیت فعلی همکاری و مراحل تحویل را در همین صفحه پیگیری کنید."}</Notice>}
    {raw.status==="parent_rejected"&&<Notice tone="error">والد شرایط این همکاری را تأیید نکرده است. این همکاری در بخش همکاری‌های پایان‌یافته باقی می‌ماند.</Notice>}
    
    {preview&&<Notice tone="success">{preview.unpaid?"تبریک! دوره بدون کمک‌هزینه به پایان رسید.":"تبریک! تحویل نهایی شما تأیید شد."}</Notice>}
    {q.isError&&<Notice tone="error">{api.seekerApiError(q.error)}</Notice>}
    {inconsistentParent&&<Notice tone="error">طبق وضعیت حساب شما تأیید والد الزامی است، اما اطلاعات قرارداد از سرور با آن مطابقت ندارد. لطفاً برای اصلاح قرارداد با پشتیبانی تماس بگیرید.</Notice>}
    {parentUnverified&&<Notice tone="warning">تأیید لازم والد برای نسخه فعال قرارداد احراز نشده است. ادامه همکاری باید پس از بررسی این وضعیت انجام شود.</Notice>}
    <div className={studio?"ag-layout":`grid items-start gap-4 lg:gap-5 ${requestContext?"lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]":"lg:grid-cols-[minmax(0,1fr)_20rem]"}`}>
      <div className={studio?"ag-content":`flex min-w-0 flex-col gap-4 ${requestContext?"order-2":""}`}>
        {internshipNegotiation&&<><div className="ag-heading"><Wallet/><h2>شرایط اصلی کارآموزی</h2></div><section className="ag-panel"><div className="ag-contract-facts"><Row title="مبلغ قرارداد">{amount(raw.amount_toman)}</Row>{raw.payment_status!=="simulated"&&<Row title="مبلغ در امانت">{amount(raw.held_amount_toman)}</Row>}<Row title="تاریخ شروع">{date(a.startDate)}</Row><Row title="مهلت تحویل">{date(a.deliveryDate)}</Row>{terms?.duration_months!==undefined&&<Row title="مدت (ماه)">{terms.duration_months}</Row>}{(terms?.payment_mode??raw.payment_mode)&&<Row title="شیوه پرداخت">{serverLabel(terms?.payment_mode??raw.payment_mode)}</Row>}<Row title="نیاز به تأیید والد">{consent === "unknown" ? "نامشخص" : consent === "not-required" ? "ندارد" : "دارد"}</Row>{consent !== "not-required"&&<Row title="وضعیت تأیید والد">{parentWaiting ? "در انتظار تأیید والد" : raw.status === "awaiting_job_seeker_approval" && consent === "pending" ? "پس از تأیید کارجو" : parentConsentLabels[consent]}</Row>}{terms?.description&&<p className="whitespace-pre-wrap break-words text-label">{terms.description}</p>}<b className="text-label">خروجی‌های مورد انتظار</b><p className="whitespace-pre-wrap break-words text-label">{visible.deliverables}</p></div></section></>}
        <SectionCard title={requestContext?"تأیید شرایط همکاری":"وضعیت همکاری"}><div className="flex flex-col gap-3"><Notice tone={view.tone==="error"?"error":view.tone==="warning"?"warning":view.tone==="success"?"success":"info"}>{view.label}{raw.reason?` — ${raw.reason}`:""}</Notice>
          {raw.status==="scheduled"&&<Row title="تاریخ شروع">{date(raw.starts_at)}</Row>}
          {raw.status==="awaiting_job_seeker_approval"&&!parentWaiting&&<Row title="مهلت تصمیم کارجو">{date(raw.seeker_decision_deadline)}</Row>}
          {parentWaiting&&<><Notice tone="info">{raw.status==="in_progress"?"شرایط پیشنهادی جدید در انتظار تأیید والد است. تا اعلام نتیجه و اعمال نسخه جدید، شرایط فعلی قرارداد معتبر می‌ماند.":parentWaitMessage}</Notice>{raw.parent_decision_deadline&&<Row title="مهلت تصمیم والد">{date(raw.parent_decision_deadline)}</Row>}</>}
          {!parentWaiting&&parentChangeApproved&&<Notice tone="success">والد پیشنهاد تغییر شرایط همکاری را تأیید کرده است.{raw.status === "awaiting_employer_payment" ? " وضعیت پرداخت در همین صفحه نمایش داده می‌شود." : " وضعیت فعلی قرارداد را در بالا مشاهده کنید."}</Notice>}
          {!parentWaiting&&parentChangeRejected&&<Notice tone="warning">والد پیشنهاد تغییر شرایط همکاری را رد کرده است. وضعیت فعلی قرارداد را در بالا مشاهده کنید.</Notice>}
          {!parentWaiting&&!parentChangeApproved&&!parentChangeRejected&&consent === "approved"&&<Notice tone="success">والد نسخه فعال قرارداد را تأیید کرده است.</Notice>}
          {raw.status==="awaiting_employer_payment"&&!parentWaiting&&!parentUnverified&&<Row title="مهلت پرداخت کارفرما">{date(raw.payment_deadline)}</Row>}
          {canDecide&&!canApproveParentRequirement&&!inconsistentParent&&<Notice tone="warning">در حال حاضر وضعیت نیاز به تأیید والد مشخص نیست. پس از دریافت اطلاعات معتبر، پذیرش شرایط فعال می‌شود.</Notice>}{canDecide&&<div className={internshipNegotiation?"flex justify-center pt-3":"flex flex-wrap gap-2"}><Button disabled={!canApproveParentRequirement} onClick={()=>open({kind:"decision",decision:"approve",version:raw.active_version_id!})}>{internshipNegotiation?"پذیرش شرایط قرارداد":"پذیرش شرایط"}</Button>{!internshipNegotiation&&<Button color="error" variant="secondary" onClick={()=>open({kind:"decision",decision:"reject",version:raw.active_version_id!})}>رد شرایط</Button>}</div>}
          {canCancel&&<Button color="error" variant="secondary" onClick={()=>open({kind:"cancel"})}>لغو همکاری پس از مهلت پرداخت</Button>}
        </div></SectionCard>
        <SectionCard title="تغییر شرایط و نسخه‌های قرارداد"><div className="flex flex-col gap-3"><ErrorNote error={w?.changes.error??w?.versions.error}/>
          {canChange&&<Button variant="secondary" onClick={()=>setEditing(visible)}>درخواست تغییر شرایط</Button>}
          {(changeStageBlocked||raw.status!=="in_progress")&&<Notice tone="info">{changeStageError}</Notice>}
          {changes.map(c=><Item key={c.id}><b>پیشنهاد {serverLabel(c.proposed_by)}</b><Row title="وضعیت">{waitingParentChange(c)?"در انتظار تأیید والد":serverLabel(c.status)}</Row>{awaitingEmployer(c)&&<Notice tone="info">درخواست تغییر شرایط شما ثبت شد؛ کارفرما در حال بررسی است.</Notice>}{c.proposed_by==="job_seeker"&&canSeekerDecideChange(c)&&<Notice tone="success">کارفرما تغییر شرایط را پذیرفته است. شرایط را دوباره بررسی و تأیید کنید.</Notice>}<Row title="مبلغ پیشنهادی">{amount(c.terms?.amount_toman)}</Row><Row title="تحویل">{date(c.terms?.delivery_deadline)}</Row>{c.terms?.start_date&&<Row title="شروع">{date(c.terms.start_date)}</Row>}{c.terms?.duration_months!==undefined&&<Row title="مدت (ماه)">{c.terms.duration_months}</Row>}{c.terms?.payment_mode&&<Row title="شیوه پرداخت">{serverLabel(c.terms.payment_mode)}</Row>}{c.terms?.description&&<p className="whitespace-pre-wrap break-words">{c.terms.description}</p>}{Array.isArray(c.terms?.deliverables)&&c.terms.deliverables.length>0&&<Row title="خروجی‌های پیشنهادی"><span className="whitespace-pre-wrap">{c.terms.deliverables.join("\n")}</span></Row>}{c.reason&&<p className="break-words">{c.reason}</p>}{active&&ready&&!parentWaiting&&!!w?.changes.data&&canSeekerDecideChange(c)&&<div className="flex gap-2"><Button onClick={()=>open({kind:"change",change:c,decision:"approve"})}>تأیید تغییر</Button><Button variant="secondary" color="error" onClick={()=>open({kind:"change",change:c,decision:"reject"})}>رد تغییر</Button></div>}</Item>)}
          {!changes.length&&!w?.changes.error&&<p className="text-caption text-text-secondary">درخواست تغییر ثبت نشده است.</p>}
        </div></SectionCard>
        {versions.length>0&&(internshipExecution?<details className="ag-panel"><summary className="cursor-pointer font-bold">تاریخچه قرارداد</summary><AgreementVersionList agreement={visible}/></details>:<AgreementVersionList agreement={visible}/>)}
        {internshipExecution&&<ExecutionStagePlan key={id+":"+raw.active_version_id} value={visible.deliverables} deadline={a.deliveryDate}/>}
        {(working||deliveries.length>0)&&<SectionCard title="تحویل کار و اصلاحات"><div className="flex flex-col gap-3"><ErrorNote error={w?.deliveries.error}/>{canDeliver&&<Button onClick={()=>open({kind:"delivery"})}>{latest?"ارسال نسخه اصلاح‌شده":"ثبت تحویل"}</Button>}{deliveries.map(d=><Item key={d.id}><Row title="تاریخ تحویل">{date(d.created_at)}</Row><Row title="ثبت‌کننده">{serverLabel(d.submitted_by)}</Row><Row title="روش تحویل">{serverLabel(d.channel)}</Row><Row title="نتیجه">{serverLabel(d.decision)}</Row>{d.description&&<p className="whitespace-pre-wrap break-words">{d.description}</p>}{d.comment&&<p className="break-words">نظر کارفرما: {d.comment}</p>}{(d as typeof d & {revision_deadline?:string}).revision_deadline&&<Row title="مهلت اصلاح">{date((d as typeof d & {revision_deadline?:string}).revision_deadline)}</Row>}{d.links?.map((link,i)=><p key={i} className="break-all">{link}</p>)}{d.files?.map((name,i)=><p key={i} className="flex items-center gap-2 break-all"><FileText size={16} className="shrink-0" aria-hidden="true"/>{name}</p>)}{d.attachments?.map(f=><Button key={f.id} variant="secondary" size="sm" startIcon={<FileText size={16} aria-hidden="true"/>} onClick={()=>void api.attachmentUrl(id,d.id,f.id).then(url=>{window.location.assign(url);}).catch(e=>toast({tone:"error",title:api.seekerApiError(e)}))}>دریافت {f.name}</Button>)}</Item>)}{!deliveries.length&&!w?.deliveries.error&&<p className="text-caption text-text-secondary">هنوز تحویلی ثبت نشده است.</p>}</div></SectionCard>}
        {a.opportunityType==="internship"&&<SectionCard title="برنامه کمک‌هزینه کارآموزی"><div className="flex flex-col gap-3"><ErrorNote error={w?.schedule.error}/>{schedule&&<><Row title="شیوه پرداخت">{serverLabel(schedule.mode)}</Row><Row title="کل کمک‌هزینه">{amount(schedule.total_toman)}</Row><Row title="مبلغ تأمین‌شده">{amount(schedule.funded_toman)}</Row><Row title={preview?"مبلغ مورد انتظار برای واریز":"مبلغ واریزشده"}>{amount(preview?.amount??schedule.paid_out_toman)}</Row>{schedule.installments?.map(p=><Item key={p.id}><b>قسط {p.number.toLocaleString("fa-IR")}</b><Row title="مبلغ">{amount(p.amount_toman)}</Row><Row title="موعد تأمین">{date(p.due_at)}</Row><Row title="موعد واریز">{date(p.payout_due_at)}</Row><Row title="تأمین">{serverLabel(p.funding_status)}</Row><Row title="واریز">{preview?"در انتظار تأیید واریز":serverLabel(p.payout_status)}</Row></Item>)}</>}</div></SectionCard>}
        {(settlement||raw.settlement_status||raw.status==="completed")&&<SectionCard title="پایان کار و تسویه"><div className="flex flex-col gap-3"><ErrorNote error={w?.settlement.error}/><Row title="وضعیت تسویه">{preview?(preview.unpaid?"بدون کمک‌هزینه":"در انتظار تأیید واریز"):serverLabel(settlement?.status??raw.settlement_status)}</Row><Row title={preview?"مبلغ توافق‌شده کارجو":"سهم کارجو"}>{amount(preview?.amount??settlement?.seeker_amount_toman)}</Row><Row title="سهم کارفرما">{amount(settlement?.employer_amount_toman)}</Row>{settlement?.recorded_at&&<Row title="تاریخ ثبت">{date(settlement.recorded_at)}</Row>}</div></SectionCard>}
        <SectionCard title="پیگیری و پشتیبانی"><div className="flex flex-col gap-3"><ErrorNote error={w?.reports.error??w?.dispute.error}/>{active&&ready&&!!w?.reports.data&&<Button variant="secondary" onClick={()=>open({kind:"report"})}>گزارش مشکل</Button>}{working&&ready&&!disputeOpen&&!w?.dispute.error&&<Button variant="secondary" color="error" onClick={()=>open({kind:"dispute"})}>ثبت اختلاف</Button>}{reports.map(r=><Item key={r.id}><b>{r.subject}</b><Row title="وضعیت">{serverLabel(r.status)}</Row><p className="break-words whitespace-pre-wrap">{r.description}</p></Item>)}{dispute?.id&&<Item><b>اختلاف همکاری</b><Row title="وضعیت">{serverLabel(dispute.status)}</Row><p className="break-words">{dispute.reason}</p>{dispute.decision&&<Row title="نتیجه">{serverLabel(dispute.decision)}</Row>}{dispute.comment&&<p>{dispute.comment}</p>}{dispute.seeker_amount_toman!==undefined&&<Row title={preview?"مبلغ توافق‌شده کارجو":"سهم کارجو"}>{amount(dispute.seeker_amount_toman)}</Row>}{dispute.employer_amount_toman!==undefined&&<Row title="سهم کارفرما">{amount(dispute.employer_amount_toman)}</Row>}</Item>}</div></SectionCard>
        {preview&&<PreviewRatingCard key={preview.key} storageKey={preview.key} role="seeker" canSubmit={!busy&&!q.isError} ownServerRating={rating(ownRating)} otherServerRating={rating(ratings.find(r=>employerRole(r.role)))}/>}
        {!preview&&(raw.status==="completed"||ratings.length>0)&&<SectionCard title="ارزیابی همکاری"><div className="flex flex-col gap-3"><ErrorNote error={w?.ratings.error}/><CollaborationRatingForm title="نظر کارجو درباره کارفرما" value={rating(ownRating)} onSubmit={ready&&!!w?.ratings.data&&raw.status==="completed"&&!ownRating?(score,comment)=>{void run(()=>api.rateAgreement(id,score,comment));return true;}:undefined}/><CollaborationRatingForm title="نظر کارفرما درباره کارجو" value={rating(ratings.find(r=>employerRole(r.role)))}/></div></SectionCard>}
      </div>
      <div className={studio?"ag-summary ag-chat-open":`flex min-w-0 flex-col gap-4 ${requestContext?"order-1":""}`}>{studio&&<WorkspaceChat/>}{studio&&<><div className="ag-summary-top"><ShieldCheck size={19}/> {internshipNegotiation?"خلاصه قرارداد":"خلاصه کارآموزی"}</div><div className="ag-amount"><small>مبلغ توافق</small><strong>{amount(raw.amount_toman)}</strong></div></>}{internshipExecution?<details className="ag-panel"><summary className="cursor-pointer font-bold">مشاهده قرارداد</summary><SectionCard title={requestContext?"شرایط پیشنهادی قرارداد":"شرایط توافق‌شده"}><div className="flex flex-col gap-3"><Row title="مبلغ قرارداد">{amount(raw.amount_toman)}</Row>{raw.payment_status!=="simulated"&&<Row title="مبلغ در امانت">{amount(raw.held_amount_toman)}</Row>}<Row title="تاریخ شروع">{date(a.startDate)}</Row><Row title="مهلت تحویل">{date(a.deliveryDate)}</Row>{terms?.duration_months!==undefined&&<Row title="مدت (ماه)">{terms.duration_months}</Row>}{(terms?.payment_mode??raw.payment_mode)&&<Row title="شیوه پرداخت">{serverLabel(terms?.payment_mode??raw.payment_mode)}</Row>}<Row title="نیاز به تأیید والد">{consent === "unknown" ? "نامشخص" : consent === "not-required" ? "ندارد" : "دارد"}</Row>{consent !== "not-required"&&<Row title="وضعیت تأیید والد">{parentWaiting ? "در انتظار تأیید والد" : raw.status === "awaiting_job_seeker_approval" && consent === "pending" ? "پس از تأیید کارجو" : parentConsentLabels[consent]}</Row>}{terms?.description&&<p className="whitespace-pre-wrap break-words text-label">{terms.description}</p>}<b className="text-label">خروجی‌های مورد انتظار</b><p className="whitespace-pre-wrap break-words text-label">{visible.deliverables}</p></div></SectionCard></details>:!internshipNegotiation?<SectionCard title={requestContext?"شرایط پیشنهادی قرارداد":"شرایط توافق‌شده"}><div className="flex flex-col gap-3"><Row title="مبلغ قرارداد">{amount(raw.amount_toman)}</Row>{raw.payment_status!=="simulated"&&<Row title="مبلغ در امانت">{amount(raw.held_amount_toman)}</Row>}<Row title="تاریخ شروع">{date(a.startDate)}</Row><Row title="مهلت تحویل">{date(a.deliveryDate)}</Row>{terms?.duration_months!==undefined&&<Row title="مدت (ماه)">{terms.duration_months}</Row>}{(terms?.payment_mode??raw.payment_mode)&&<Row title="شیوه پرداخت">{serverLabel(terms?.payment_mode??raw.payment_mode)}</Row>}<Row title="نیاز به تأیید والد">{consent === "unknown" ? "نامشخص" : consent === "not-required" ? "ندارد" : "دارد"}</Row>{consent !== "not-required"&&<Row title="وضعیت تأیید والد">{parentWaiting ? "در انتظار تأیید والد" : raw.status === "awaiting_job_seeker_approval" && consent === "pending" ? "پس از تأیید کارجو" : parentConsentLabels[consent]}</Row>}{terms?.description&&<p className="whitespace-pre-wrap break-words text-label">{terms.description}</p>}<b className="text-label">خروجی‌های مورد انتظار</b><p className="whitespace-pre-wrap break-words text-label">{visible.deliverables}</p></div></SectionCard>:null}{requestContext&&<MyMessageCard message={requestContext.message||"پیامی برای کارفرما ثبت نشده است."}/>}<SectionCard title="کارفرما"><p className="text-label">{card?.employer_name??opportunity.data?.employerName??`شناسه کارفرما: ${raw.employer_id??"—"}`}</p><ButtonLink to={`/seeker/ads/${raw.job_posting_id}`} variant="secondary" size="sm" className="mt-3">مشاهده آگهی</ButtonLink></SectionCard>{internshipNegotiation&&canDecide&&<Button color="error" variant="secondary" onClick={()=>open({kind:"decision",decision:"reject",version:raw.active_version_id!})}>رد شرایط</Button>}</div>
    </div>
    {editing&&!preview&&<SeekerChangeTermsDialog agreement={editing} requiresParent={showParentStep} onClose={close} onSubmit={(proposed,reason)=>run(async()=>{const fresh=await api.getSeekerAgreement(id);if(fresh.active_version_id!==editing.activeVersionId||fresh.status!=="in_progress"||!editing.activeVersionId)throw new Error("نسخه یا مرحله قرارداد تغییر کرده است. دوباره فرم را باز کنید.");const freshWorkflow=await api.getWorkflow(id,fresh.opportunity_type==="internship");if(!freshWorkflow.changes.data||freshWorkflow.changes.error||waitingParent(fresh,freshWorkflow.changes.data)||freshWorkflow.changes.data.some(pendingChange)||!actionAllowed(fresh,"propose_change"))throw new Error("تا پایان بررسی شرایط فعلی، ثبت درخواست تغییر جدید مجاز نیست.");const freshConsent=parentConsent(fresh.requires_parent_approval,fresh.status,fresh.active_version_id,freshWorkflow.versions.data??fresh.workflow?.versions,profileRequiresParent);if(!["approved","not-required"].includes(freshConsent))throw new Error("وضعیت تأیید والد برای نسخه فعال معتبر نیست.");if(!changeStageAvailable(fresh,freshWorkflow))throw new Error(changeStageError);return api.proposeChange(id,editing.activeVersionId,proposed,reason);},()=>setEditing(null))}/> }
    {dialog&&!preview&&<Dialog isOpen title={dialogTitle} onClose={close} isDismissible={!busy}><form className="flex flex-col gap-3" onSubmit={submit}>{dialog.kind==="decision"&&<Notice tone="info">تصمیم شما برای نسخه فعلی قرارداد ثبت می‌شود.</Notice>}{dialog.kind==="report"&&<AdFormField label="موضوع" value={subject} onChange={setSubject} required maxLength={200}/>}{dialog.kind==="delivery"&&<><div className="flex flex-col gap-1.5"><label htmlFor="seeker-delivery-channel" className="text-label font-bold">روش تحویل</label><Dropdown id="seeker-delivery-channel" value={deliveryChannels[channel]} options={Object.values(deliveryChannels)} onChange={label=>{const next=(Object.keys(deliveryChannels) as (keyof typeof deliveryChannels)[]).find(k=>deliveryChannels[k]===label);if(next)setChannel(next);}} colors={seekerDropdownColors} disabled={busy}/></div><FileDropZone label="فایل‌های پیوست (حداکثر ۵ فایل PDF، PNG یا JPEG)" files={files} onChange={setFiles} accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"/><AdFormField label="پیوندها (هر پیوند در یک خط)" type="textarea" rows={3} value={links} onChange={setLinks}/></>}
      <AdFormField label={dialog.kind==="delivery"?"توضیحات تحویل":"توضیحات"} type="textarea" rows={4} maxLength={dialog.kind==="delivery"||dialog.kind==="report"?5000:dialog.kind==="decision"?1000:2000} required={dialog.kind==="report"||dialog.kind==="dispute"} value={description} onChange={setDescription}/><ErrorNote error={error}/><div className="flex gap-2"><Button type="submit" loading={busy} disabled={busy||(dialog.kind==="report"&&(!subject.trim()||!description.trim()))||(dialog.kind==="dispute"&&!description.trim())}>ثبت</Button><Button variant="secondary" disabled={busy} onClick={close}>انصراف</Button></div></form></Dialog>}
  </div>;
}
