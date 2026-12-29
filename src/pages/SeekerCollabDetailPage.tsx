import { internshipProgressPercent } from "@/utils/collaborationProgress";
import { internshipFundingLabel } from "@/utils/internshipProgress";
import { formatDeadline } from "@/utils/formatDeadline";
import { ContractFinanceStatement } from "@/components/features/Agreement/ContractFinanceStatement";
import { InternshipSignaturePanel } from "@/components/features/Agreement/InternshipSignaturePanel";
import { InternshipCorrectionComments, InternshipCorrectionForm } from "@/components/features/Agreement/InternshipCorrectionForm";
import { ContractConfirmationDialog } from "@/components/features/Agreement/ContractConfirmationDialog";
import { DeliveryActionDialog, DeliveryAttachment, DeliveryDetails, DeliveryFeedback, DeliveryPrimaryAction, DeliverySection, DeliverySubmissionDialog } from "@/components/features/Agreement/DeliveryActionDialog";
import { InternshipContractVersions } from "@/components/features/Agreement/InternshipContractVersions";
import { internshipContractPlan } from "@/services/Employer/agreementApi";
import { InternshipAllowanceCard } from "@/components/features/Agreement/InternshipAllowanceCard";
import { CollaborationFinance, FinanceInstallment } from "@/components/features/Agreement/CollaborationSummaryCards";
import { CollaborationProgress } from "@/components/features/Agreement/CollaborationSummaryCards";
import { InternshipContractSummary } from "@/components/features/Agreement/InternshipContractSummary";
import { InternshipExtensionCard, InternshipDeadlineNotice } from "@/components/features/Agreement/InternshipExtensionCard";
import { ContractDeliveryDetails, ContractFacts, ContractNotice, ContractSummary, ContractTermsOverview, contractRow } from "@/components/features/Agreement/ContractNegotiationUI";
import { decodePlan, generalOutput, hasDeliveryPlan } from "@/components/features/Agreement/deliveryPlan";
import { internshipAgreementUrl, internshipAtStart, internshipInWorkspace, internshipUsesAgreement, internshipWorkspaceUrl, isUnpaidInternship, unpaidInternshipStartLabel, unpaidInternshipSteps } from "@/features/internship/workspaceRoute";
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
import { FileText, ShieldCheck, Wallet, LifeBuoy, ChevronDown, Clock, X, MessageCircle, GraduationCap, Check } from "lucide-react";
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
import { employerRole, type InternshipContractComment, type ServerRating, type ServerChange } from "@/services/Employer/agreementWorkflowApi";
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
type Action = {kind:"decision";decision:"approve"|"reject";version:number|undefined}|{kind:"cancel"}|{kind:"change";change:ServerChange;decision:"approve"|"reject"}|{kind:"delivery"}|{kind:"report"}|{kind:"dispute"};
function Row({title,children}:{title:string;children:ReactNode}) {return <div className="flex flex-wrap items-baseline justify-between gap-2 text-label"><span className="text-text-secondary">{title}</span><span className="font-medium break-words">{children}</span></div>;}
function Item({children}:{children:ReactNode}) {return <article className="flex flex-col gap-2 rounded-xl border border-border-soft p-3 text-label">{children}</article>;}
function ErrorNote({error}:{error?:string}) {return error?<Notice tone="error">{error}</Notice>:null;}

export default function SeekerCollabDetailPage({contractId,requestContext,agreementRoute=false,embedded=false}:{contractId?:string;embedded?:boolean;agreementRoute?:boolean;requestContext?:{id:string;message:string;sentAt:string}} = {}) {
  const params = useParams(); const collabId=contractId??params.collabId; const q=useSeekerAgreement(collabId); const raw=q.data;
  const navigate=useNavigate();
  const identity=useSeekerIdentity();
  const [chatOpen, setChatOpen] = useState(true);
  const workflow=useSeekerWorkflow(raw?String(raw.id):undefined, raw?.opportunity_type==="internship");
  const cards=useSeekerCollaborationCards();
  const card=cards.data?.data.find(item=>item.contract_id===raw?.id);
  const opportunity=useOpportunity(raw&&(!card?.employer_name||isNegotiating(raw.status))?String(raw.job_posting_id):undefined);
  const client=useQueryClient(); const toast=useToastStore(s=>s.showToast);
  const [dialog,setDialog]=useState<Action|null>(null), [editing,setEditing]=useState<EmployerAgreement|null>(null);
  const [description,setDescription]=useState(""), [subject,setSubject]=useState(""), [links,setLinks]=useState(""), [files,setFiles]=useState<File[]>([]), [channel,setChannel]=useState<"platform"|"onsite"|"external">("platform");
  const [correctionTarget, setCorrectionTarget] = useState<string | null>(null);
  const [submittedCorrection, setSubmittedCorrection] = useState<{ contractId: number; comment: InternshipContractComment }>();

  const [busy,setBusy]=useState(false), [error,setError]=useState(""); const lock=useRef(false);
  const close=()=>{if(!lock.current){setDialog(null);setEditing(null);}};
  const open=(action:Action)=>{setDescription("");setSubject("");setLinks("");setFiles([]);setChannel("platform");setError("");setDialog(action);};
  async function refresh(){await Promise.all([client.invalidateQueries({queryKey:seekerAgreementKey}),client.invalidateQueries({queryKey:seekerWorkflowKey}),client.invalidateQueries({queryKey:seekerApplicationKey}),client.invalidateQueries({queryKey:["internship-progress-contract","seeker"]})]);}
  async function run(task:()=>Promise<unknown>,done?:()=>void,successTitle="عملیات ثبت شد"){if(lock.current)return false;lock.current=true;setBusy(true);setError("");try{await task();done?.();toast({tone:"success",title:successTitle});await refresh();return true;}catch(e){const msg=api.seekerApiError(e);setError(msg);toast({tone:"error",title:msg});await Promise.allSettled([refresh()]);return false;}finally{lock.current=false;setBusy(false);}}
  if(!collabId||!/^\d+$/.test(collabId))return <SectionCard>شناسه همکاری معتبر نیست.<ButtonLink to="/seeker/collabs" variant="secondary">بازگشت</ButtonLink></SectionCard>;
  if(q.isPending)return <SectionCard>در حال دریافت قرارداد...</SectionCard>;
  if(!raw)return <SectionCard><Notice tone="error">{api.seekerApiError(q.error)}</Notice><Button variant="secondary" onClick={()=>void q.refetch()}>تلاش مجدد</Button><ButtonLink to="/seeker/collabs" variant="text">بازگشت</ButtonLink></SectionCard>;
  const id=String(raw.id), a=agreementFromApi(raw), w=workflow.data;
  if(raw.opportunity_type!=="internship")return <Navigate replace to={`/seeker/${isNegotiating(raw.status)?"agreements":"collabs"}/work/${id}`}/>;
  const unpaidInternship = isUnpaidInternship(raw.payment_mode, raw.amount_toman);
  const internshipNegotiation = internshipUsesAgreement(raw.status, unpaidInternship);
  if (!busy && !embedded && (!requestContext || unpaidInternship) && internshipInWorkspace(raw.status, unpaidInternship)) {
    return <Navigate replace to={internshipWorkspaceUrl("seeker", String(raw.job_posting_id), id)} />;
  }
  // Negotiation takes precedence over the legacy request phase (the statuses overlap).
  if(!busy && internshipNegotiation && !agreementRoute) return <Navigate to={internshipAgreementUrl("seeker", String(raw.job_posting_id), id)} replace/>;
  if(!busy && !requestContext && !isNegotiating(raw.status) && isRequestPhase(raw.status) && raw.job_application_id) return <Navigate to={`/seeker/requests/${raw.job_application_id}`} replace/>;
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
  const visible:EmployerAgreement={...a,serverTerms:terms,deliverables:internshipContractPlan(activeVersion) ?? internshipContractPlan(raw.workflow?.versions?.find(v => v.id === raw.active_version_id)) ?? ((Array.isArray(terms?.deliverables)?terms.deliverables.join("\n"):a.deliverables)||a.deliverables),versions:versions.map((v,i)=>({id:String(v.id),number:i+1,actor:"unknown",amount:v.terms?.amount_toman??0,deliveryDate:v.terms?.delivery_deadline??"—",isCurrent:v.id===a.activeVersionId}))};
  const serverCorrections = raw.workflow?.internship_comments ?? [];
  const activeCorrections = serverCorrections.filter(comment => comment.version_id === raw.active_version_id);
  if (submittedCorrection?.contractId === raw.id && submittedCorrection.comment.version_id === raw.active_version_id &&
    !activeCorrections.some(comment => comment.id === submittedCorrection.comment.id)) {
    activeCorrections.push(submittedCorrection.comment);
  }
  const waitingForCorrection = raw.status === "awaiting_revisions" ||
    (raw.status === "awaiting_job_seeker_approval" && activeCorrections.some(comment => !comment.resolution && !comment.resolved_at));
  const resolvedCorrections = serverCorrections.filter(comment => comment.resolution || comment.resolved_at);
  const latestResolvedVersion = resolvedCorrections.reduce((latest, comment) => Math.max(latest, comment.version_id), 0);
  const displayedCorrections = activeCorrections.length ? activeCorrections :
    resolvedCorrections.filter(comment => comment.version_id === latestResolvedVersion);
  const listedStageIds = new Set(hasDeliveryPlan(visible.deliverables) ? decodePlan(visible.deliverables).map(stage => stage.stageId) : []);
  const generalCorrections = displayedCorrections.filter(comment => !comment.stage_id || !listedStageIds.has(comment.stage_id));
  const active=!preview&&liveStatuses.includes(raw.status), working=!preview&&raw.status==="in_progress", ready=!q.isError&&!busy&&!!w;
  const disputeOpen=(!!dispute?.id&&!['resolved','completed','closed','cancelled'].includes(dispute.status??""))||["open","pending","under_review"].includes(raw.dispute_status??"");
  const currentChange=changes.some(c=>pendingChange(c)||(c.status==="approved"&&!!c.financial_reference));
  const currentStageId = raw.workflow?.internship_progress?.current_stage_id;
  const orderedDeliveries = [...deliveries].sort((x, y) => x.id - y.id);
  const latest = (currentStageId ? orderedDeliveries.filter(delivery => delivery.stage_id === currentStageId) : orderedDeliveries).at(-1);
  const deliveryLoading = workflow.isPending && !w?.deliveries.data && !deliveries.length;
  const deliveryError = w?.deliveries.error ?? (workflow.isError ? api.seekerApiError(workflow.error) : undefined);


  const renderDelivery = (d: (typeof orderedDeliveries)[number]) => <div className="flex flex-col gap-3 text-label"><Row title="تاریخ تحویل">{date(d.created_at)}</Row><Row title="ثبت‌کننده">{serverLabel(d.submitted_by)}</Row><Row title="روش تحویل">{serverLabel(d.channel)}</Row><Row title="نتیجه">{serverLabel(d.decision)}</Row>{d.description&&<p className="whitespace-pre-wrap break-words">{d.description}</p>}{(d.comment||d.revision_deadline)&&<DeliveryFeedback title="نظر کارفرما" comment={d.comment}
    correction={d.decision==="request_revision"||d.decision==="revision_requested"} deadline={d.revision_deadline?formatDeadline(d.revision_deadline):undefined}/>}{d.links?.map((link,i)=><p key={i} className="break-all">{link}</p>)}{d.files?.map((name,i)=><p key={i} className="flex items-center gap-2 break-all"><FileText size={16} className="shrink-0" aria-hidden="true"/>{name}</p>)}{d.attachments?.map(f=><DeliveryAttachment key={f.id} name={f.name} onDownload={()=>void api.attachmentUrl(id,d.id,f.id).then(url=>{window.location.assign(url);}).catch(e=>toast({tone:"error",title:api.seekerApiError(e)}))}/>)}</div>;
  const deliveryWaiting=!!latest&&!latest.decided_at&&(!latest.decision||["pending","submitted","awaiting_review"].includes(latest.decision));
  const canConfirmStart = unpaidInternship && !q.isError && !busy && actionAllowed(raw,"decide_agreement")
    && raw.status === "awaiting_job_seeker_approval" && !expired(raw.seeker_decision_deadline);
  const canDecide=!unpaidInternship&&ready&&!parentWaiting&&!waitingForCorrection&&actionAllowed(raw,"decide_agreement")&&raw.status==="awaiting_job_seeker_approval"&&!!raw.active_version_id&&!expired(raw.seeker_decision_deadline)&&!!w?.changes.data&&!changes.some(pendingChange);
  const changeStageBlocked=deliveryOrPayoutStarted(raw,w);
  const canRequestNegotiationChange = canDecide && !disputeOpen;
  const canChange=!unpaidInternship&&ready&&!parentWaiting&&!parentUnverified&&actionAllowed(raw,"propose_change")&&changeStageAvailable(raw,w)&&!disputeOpen&&!currentChange&&!!raw.active_version_id&&!!w?.versions.data&&!!w?.changes.data;
  const canDeliver=ready&&!parentWaiting&&!parentUnverified&&working&&!disputeOpen&&!deliveryWaiting&&!!w?.deliveries.data&&(!raw.workflow?.internship_progress?.stages?.length||!!currentStageId)&&(!latest||["request_revision","request_correction","revision_requested"].includes(latest.decision??""));
  const unpaidAfterDeadline = (value: api.SeekerAgreement) => value.status === "awaiting_employer_payment" && expired(value.payment_deadline) && !["held", "simulated", "requires_reconciliation"].includes(value.payment_status ?? "") && !(typeof value.held_amount_toman === "number" && value.held_amount_toman > 0);
  const canCancel=ready&&!parentWaiting&&!parentUnverified&&unpaidAfterDeadline(raw);
  const ownRating=ratings.find(r=>r.role==="job_seeker");
  async function submit(event?:FormEvent, direct?:Action){event?.preventDefault(); const d=direct??dialog;if(!d)return;
    if(d.kind==="delivery") {if(!description.trim()){setError("گزارش فعالیت و نتیجه این تحویل را وارد کنید.");return;}if(files.length>5||files.some(f=>!deliveryMime(f))){setError("حداکثر ۵ فایل PDF، PNG یا JPEG مجاز است.");return;}if(links.split(/\n+/).filter(s=>s.trim()).length>20){setError("حداکثر ۲۰ پیوند مجاز است.");return;}}
    const ok = await run(async()=>{const fresh=await api.getSeekerAgreement(id);if(fresh.status!==raw!.status)throw new Error("وضعیت قرارداد تغییر کرده است. دوباره بررسی کنید.");
      switch(d.kind){
        case "decision": {
          if((fresh.active_version_id || undefined)!==d.version||fresh.status!=="awaiting_job_seeker_approval"||expired(fresh.seeker_decision_deadline)||!actionAllowed(fresh,"decide_agreement"))throw new Error("وضعیت یا مهلت تأیید تغییر کرده است.");
          if (isUnpaidInternship(fresh.payment_mode, fresh.amount_toman) !== unpaidInternship) throw new Error("شیوه پرداخت کارآموزی تغییر کرده است.");
          if (!unpaidInternship) {
            const freshWorkflow = await api.getWorkflow(id,true);
            if (!freshWorkflow.changes.data || freshWorkflow.changes.error) throw new Error("وضعیت تغییر شرایط قابل بررسی نیست؛ دوباره تلاش کنید.");
            if (waitingParent(fresh,freshWorkflow.changes.data) || freshWorkflow.changes.data.some(pendingChange)) throw new Error("درخواست تغییر شرایط هنوز در حال بررسی است؛ پذیرش مجدد مجاز نیست.");
          }
          if(d.decision === "approve" && fresh.requires_parent_approval !== true) {
            const currentIdentity = await identity.refetch();
            if(currentIdentity.isError || String(currentIdentity.data?.id) !== String(fresh.job_seeker_id) || currentIdentity.data?.parent_approval_required !== false || fresh.requires_parent_approval !== false) throw new Error("نیاز به تأیید والد در پروفایل و قرارداد باید پیش از پذیرش مشخص و هماهنگ باشد.");
          }
          return api.decideAgreement(id,d.decision,d.version,direct?"":description.trim());
        }
        case "cancel":if(waitingParent(fresh,fresh.workflow?.change_requests??[])||!unpaidAfterDeadline(fresh))throw new Error("لغو در این وضعیت مجاز نیست.");return api.cancelAgreement(id,description.trim());
        case "change": {const freshWorkflow=await api.getWorkflow(id,fresh.opportunity_type==="internship");const change=freshWorkflow.changes.data?.find(c=>c.id===d.change.id);if(!change||waitingParent(fresh,freshWorkflow.changes.data??[])||!canSeekerDecideChange(change))throw new Error("وضعیت پیشنهاد تغییر کرده است.");return api.decideChange(id,d.change.id,d.decision,description.trim());}
        case "delivery": {const freshConsent=parentConsent(fresh.requires_parent_approval,fresh.status,fresh.active_version_id,fresh.workflow?.versions??versions,profileRequiresParent); if(waitingParent(fresh,fresh.workflow?.change_requests??[]) || fresh.status!=="in_progress" || !["approved","not-required"].includes(freshConsent))throw new Error("وضعیت تأیید والد یا شروع قرارداد معتبر نیست.");return api.submitDelivery(id,description.trim(),links.split(/\n+/).map(s=>s.trim()).filter(Boolean),files.map(f=>f.type===deliveryMime(f)?f:new File([f],f.name,{type:deliveryMime(f),lastModified:f.lastModified})),channel,fresh.workflow?.internship_progress?.current_stage_id); }
        case "report":return api.reportProblem(id,subject.trim(),description.trim());
        case "dispute":return api.openDispute(id,description.trim());
      }
    },()=>setDialog(null),d.kind === "decision" ? d.decision === "reject" ? "رد قرارداد ثبت شد" : unpaidInternship ? "تأیید شروع کارآموزی ثبت شد" : undefined : undefined);
    if(ok&&d.kind==="decision"&&d.decision==="approve"){
      // Do not move on a failed request or assume a successful response changed the stage.
      try{const confirmed=await api.getSeekerAgreement(id);if(!isRequestPhase(confirmed.status)&&!isNegotiating(confirmed.status)){toast({tone:"success",title:"شرایط را تأیید کردید",description:"ادامه فرایند از بخش کارآموزی‌ها قابل پیگیری است."});navigate(`/seeker/internships/${confirmed.job_posting_id}/${id}`,{replace:true});}else{toast({tone:"info",title:"تصمیم ثبت شد",description:"منتظر به‌روزرسانی وضعیت قرارداد از سرور باشید."});}}catch{toast({tone:"info",title:"تصمیم ثبت شد",description:"برای مشاهده وضعیت جدید، صفحه را به‌روز کنید."});}
    }
  }
  const dialogTitle=dialog?.kind==="decision"?(dialog.decision==="approve"?"تأیید شرایط قرارداد":"رد شرایط قرارداد"):dialog?.kind==="change"?(dialog.decision==="approve"?"تأیید تغییر شرایط":"رد تغییر شرایط"):dialog?.kind==="delivery"?"ثبت تحویل":dialog?.kind==="report"?"گزارش مشکل":dialog?.kind==="dispute"?"ثبت اختلاف":"لغو همکاری";
  const rejectContractDialog = dialog?.kind === "decision" && dialog.decision === "reject";
  const internshipExecution=!requestContext&&!internshipNegotiation&&a.opportunityType==="internship";
  const awaitingInternshipFunding = internshipExecution && !unpaidInternship && raw.status === "awaiting_employer_payment";
  const internshipStarting = internshipExecution && internshipAtStart(raw.status);
  const studio=internshipNegotiation||internshipExecution;
  const internshipSigning = internshipNegotiation && ["awaiting_parent_approval", "awaiting_signatures"].includes(raw.status);
  const signingAgreement = { ...visible, serverWorkflow: { ...raw.workflow, versions } };
  const allowanceCard = <InternshipAllowanceCard><div className="flex flex-col gap-3"><ErrorNote error={w?.schedule.error}/>{schedule&&<><Row title="شیوه پرداخت">{serverLabel(schedule.mode)}</Row><Row title="کل کمک‌هزینه">{amount(schedule.total_toman)}</Row><Row title="مبلغ تأمین‌شده">{amount(schedule.funded_toman)}</Row><Row title={preview?"مبلغ مورد انتظار برای واریز":"مبلغ تسویه‌شده"}>{amount(preview?.amount??schedule.paid_out_toman)}</Row>{schedule.installments?.map(p=><FinanceInstallment key={p.id} number={p.number} amount={amount(p.amount_toman)} due={date(p.due_at)} payout={date(p.payout_due_at)} fundingStatus={serverLabel(p.funding_status)} payoutStatus={serverLabel(p.payout_status)}/>)}</>}{(internshipExecution || raw.status === "awaiting_employer_payment") && <ContractFinanceStatement role="seeker" id={Number(id)} internship embedded />}</div></InternshipAllowanceCard>;
  const internshipProgress = internshipProgressPercent(visible.deliverables, raw.status === "completed", raw.workflow?.internship_progress, w?.deliveries.data ?? raw.workflow?.deliveries);
  const internshipSteps:CollaborationStepState[]=unpaidInternship ? unpaidInternshipSteps(raw.status, internshipProgress === 100) : baseView.steps[0]==="failed"?["failed","upcoming","upcoming"]:raw.status==="completed"?["done","done",settlement?.status==="completed"||unpaidInternship?"done":"current"]:internshipStarting?["current","upcoming","upcoming"]:latest?.decision==="approve"?["done","done","current"]:["done","current","upcoming"];
  const negotiationFacts=<ContractFacts>{contractRow("مبلغ کل",amount(raw.amount_toman))}{contractRow("شروع",date(a.startDate))}{contractRow("پایان",date(a.deliveryDate))}{contractRow("شیوه پرداخت",serverLabel(terms?.payment_mode??raw.payment_mode))}{contractRow("تأیید والد",consent==="not-required"?"نیاز ندارد":parentConsentLabels[consent])}</ContractFacts>;
  const internshipTerms = activeVersion?.internship_snapshot?.internship ??
    raw.workflow?.versions?.find(version => version.id === raw.active_version_id)?.internship_snapshot?.internship;
  const acceptedRequest = requestContext && raw.status === "awaiting_job_seeker_approval" && !parentWaiting;
  const renderCorrection = (stageId?: string) => {
    const target = stageId ?? "";
    const open = correctionTarget === target;
    return (
      <div className="ag-version-actions">
        <button type="button" className="ag-btn secondary" disabled={busy} aria-haspopup="dialog" aria-expanded={open}
          onClick={() => { setError(""); setCorrectionTarget(open ? null : target); }}>
          <MessageCircle size={16}/> {stageId ? "درخواست اصلاح نسخه" : "درخواست اصلاح شرایط کلی"}
        </button>
      </div>
    );
  };
  const correctionDialog = internshipNegotiation && canRequestNegotiationChange && correctionTarget !== null && (
      <InternshipCorrectionForm
        key={`${raw.active_version_id}:${correctionTarget}`}
        stageId={correctionTarget || undefined}
        paid={!unpaidInternship}
        busy={busy}
        error={error}
        onCancel={() => setCorrectionTarget(null)}
        onSubmit={comment => void run(async () => {
          const fresh = await api.getSeekerAgreement(id);
          if (!fresh.active_version_id || fresh.status !== "awaiting_job_seeker_approval" ||
            fresh.active_version_id !== raw.active_version_id || expired(fresh.seeker_decision_deadline)) {
            throw new Error("نسخه یا مهلت بررسی قرارداد تغییر کرده است. قرارداد را دوباره بررسی کنید.");
          }
          const { data } = await api.commentOnInternship(id, fresh.active_version_id, comment);
          setSubmittedCorrection({
            contractId: raw.id,
            comment: { ...comment, ...data, version_id: fresh.active_version_id },
          });
        }, () => setCorrectionTarget(null), "درخواست اصلاح ارسال شد")}
      />
  );
  return <div dir="rtl" className={`ag-collaboration ${internshipNegotiation?"ag-studio ag-seeker ag-negotiation":internshipExecution?"ag-studio ag-seeker ag-workspace":"flex flex-col gap-4 lg:gap-5"}`}>
    {internshipNegotiation?<InternshipAgreementHero title={a.title} role="seeker"/>:internshipExecution?!embedded&&<ExecutionHero role="seeker" title={a.title} internship/>:<PageHeader breadcrumb={requestContext?[{label:"درخواست‌های من",to:"/seeker/requests"},{label:"جزئیات درخواست"}]:[{label:isNegotiating(raw.status)?"تنظیم قراردادها":"همکاری‌ها",to:isNegotiating(raw.status)?"/seeker/agreements":"/seeker/collabs"},{label:isNegotiating(raw.status)?"جزئیات قرارداد":"جزئیات همکاری"}]} title={a.title} subtitle={card?.employer_name??opportunity.data?.employerName??`شناسه کارفرما: ${raw.employer_id??"—"}`} eyebrow={<><AdKindTag kind={a.opportunityType==="internship"?"internship":"work"}/><StatusChip tone={view.tone}>{requestContext&&raw.status==="awaiting_job_seeker_approval"&&!parentWaiting?"پذیرفته‌شده؛ نیازمند تأیید شما":view.label}</StatusChip></>} />}
    {internshipNegotiation?<AgreementNegotiationStepper internship stage={internshipSigning?1:0} parentStage={raw.status==="awaiting_parent_approval"?"waiting":undefined}/>:internshipExecution?<CollaborationStepper steps={internshipSteps} labels={[unpaidInternship?"شروع کارآموزی":"تأمین کمک‌هزینه","انجام و تحویل نسخه‌ها","پایان دوره و گواهی"]}/>:<CollabStepper steps={steps} requiresParent={showParentStep}/>}
    {!internshipNegotiation && acceptedRequest && <Notice tone="warning">کارفرما درخواست شما را پذیرفته است. شرایط قرارداد را بررسی کنید و در صورت موافقت، آن را تأیید کنید. بعد از تأیید، ادامه مراحل در بخش همکاری‌ها نمایش داده می‌شود.</Notice>}
    {!awaitingInternshipFunding&&!requestContext&&!parentWaiting&&raw.status==="awaiting_employer_payment"&&!parentUnverified&&<Notice tone="info">تأییدهای لازم انجام شده است. اکنون نوبت پرداخت کارفرماست؛ فعلاً نیازی به اقدام شما نیست.</Notice>}
    {!internshipExecution&&!requestContext&&!parentWaiting&&raw.status==="in_progress"&&!preview&&<Notice tone="info">{disputeOpen?"اختلاف ثبت شده است و در انتظار رسیدگی است.":deliveryWaiting?"خروجی ارسال شده؛ منتظر بررسی کارفرما باشید.":canDeliver?(latest?"اصلاحات خواسته‌شده را بررسی و نسخه اصلاح‌شده را تحویل دهید.":"همکاری آغاز شده است. خروجی را تا مهلت تحویل در همین صفحه ارسال کنید."):"وضعیت فعلی همکاری و مراحل تحویل را در همین صفحه پیگیری کنید."}</Notice>}
    {raw.status==="parent_rejected"&&<Notice tone="error">والد شرایط این همکاری را تأیید نکرده است. این همکاری در بخش همکاری‌های پایان‌یافته باقی می‌ماند.</Notice>}
    
    {preview&&<Notice tone="success">{preview.unpaid?"تبریک! دوره بدون کمک‌هزینه به پایان رسید.":"تبریک! تحویل نهایی شما تأیید شد."}</Notice>}
    {q.isError&&<Notice tone="error">{api.seekerApiError(q.error)}</Notice>}
    {inconsistentParent&&<Notice tone="error">طبق وضعیت حساب شما تأیید والد الزامی است، اما اطلاعات قرارداد از سرور با آن مطابقت ندارد. لطفاً برای اصلاح قرارداد با پشتیبانی تماس بگیرید.</Notice>}
    {parentUnverified&&<Notice tone="warning">تأیید لازم والد برای نسخه فعال قرارداد احراز نشده است. ادامه همکاری باید پس از بررسی این وضعیت انجام شود.</Notice>}
    {internshipNegotiation && <ContractNotice title={waitingForCorrection ? "در انتظار پاسخ کارفرما" : view.label}>
      {waitingForCorrection ? "درخواست اصلاح ثبت شده و در انتظار پاسخ کارفرماست."
        : parentWaiting ? parentWaitMessage
        : raw.status === "awaiting_job_seeker_approval" && displayedCorrections.some(comment => comment.resolution || comment.resolved_at)
          ? "کارفرما به درخواست اصلاح شما پاسخ داده است. شرایط نسخهٔ فعلی را دوباره بررسی کنید."
        : acceptedRequest ? "کارفرما درخواست شما را پذیرفته است. شرایط قرارداد را بررسی کنید و در صورت موافقت، آن را تأیید کنید. بعد از تأیید، ادامه مراحل در بخش همکاری‌ها نمایش داده می‌شود."
        : raw.reason ?? "اقدام‌های مجاز در این مرحله در همین صفحه نمایش داده می‌شوند."}
      {canDecide && !canApproveParentRequirement && !inconsistentParent && !parentUnverified &&
        <span className="block font-semibold">وضعیت تأیید والد هنوز مشخص نیست.</span>}
    </ContractNotice>}
    {awaitingInternshipFunding && !parentWaiting && !parentUnverified && <ContractNotice title={internshipFundingLabel}/>}
    {unpaidInternship && (internshipStarting || raw.status === "scheduled") && <ContractNotice title={unpaidInternshipStartLabel(raw.status)}>
      {raw.status === "scheduled" ? `نسخه‌ها قابل مشاهده‌اند. ارسال خروجی از تاریخ شروع دوره فعال می‌شود: ${date(a.startDate)}` : undefined}
    </ContractNotice>}
    {internshipExecution && !awaitingInternshipFunding && !(unpaidInternship && (internshipStarting || raw.status === "scheduled")) && <ContractNotice title={view.label}>{!requestContext&&!parentWaiting&&raw.status==="in_progress"&&!preview ? disputeOpen?"اختلاف ثبت شده است و در انتظار رسیدگی است.":deliveryWaiting?"خروجی ارسال شده؛ منتظر بررسی کارفرما باشید.":canDeliver?(latest?"اصلاحات خواسته‌شده را بررسی و نسخه اصلاح‌شده را تحویل دهید.":"همکاری آغاز شده است. خروجی را تا مهلت تحویل در همین صفحه ارسال کنید."):"وضعیت فعلی همکاری و مراحل تحویل را در همین صفحه پیگیری کنید." : raw.reason}</ContractNotice>}
    {internshipExecution && raw.status === "in_progress" && <InternshipDeadlineNotice role="seeker" agreementId={id} workflow={raw.workflow}/>}
    <div className={studio?"ag-layout":`grid items-start gap-4 lg:gap-5 ${requestContext?"lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]":"lg:grid-cols-[minmax(0,1fr)_20rem]"}`}>
      <div className={studio?"ag-content":`flex min-w-0 flex-col gap-4 ${requestContext?"order-2":""}`}>
        {internshipSigning && <InternshipSignaturePanel key={raw.active_version_id} agreement={signingAgreement} role="seeker" onRefresh={refresh}/>}
        {internshipNegotiation&&!internshipSigning&&<><div className="ag-heading"><Wallet/><div><h2>شرایط اصلی کارآموزی</h2></div></div><div className="ag-panel">
        <ContractTermsOverview amount={amount(raw.amount_toman)}>{negotiationFacts}</ContractTermsOverview>
        <ContractDeliveryDetails outputLabel="اهداف یادگیری" output={internshipTerms?.learning_outcomes || generalOutput(visible.deliverables)}
          format={internshipTerms?.delivery_format}/>
        {terms?.description&&<p className="mt-4 whitespace-pre-wrap break-words">{terms.description}</p>}
        {generalCorrections.length > 0 && <div className="mt-4">
          <InternshipCorrectionComments comments={generalCorrections} outsideVersions/>
        </div>}
        {canRequestNegotiationChange && <div className="my-4 space-y-3">{renderCorrection()}</div>}
        </div>
        <InternshipContractVersions value={visible.deliverables} paid={!unpaidInternship}
          renderVersionActions={stageId => <>
            <InternshipCorrectionComments comments={displayedCorrections.filter(comment => comment.stage_id === stageId)}/>
            {canRequestNegotiationChange && renderCorrection(stageId)}
          </>}/>
        {canDecide && <div className="ag-panel ag-version-actions">
          <button type="button" className="ag-btn" disabled={busy || !canApproveParentRequirement || (canRequestNegotiationChange && correctionTarget !== null)}
            onClick={() => void submit(undefined, { kind: "decision", decision: "approve", version: raw.active_version_id! })}>تأیید شرایط</button>
        </div>}</>}
        {unpaidInternship&&raw.status==="awaiting_job_seeker_approval"&&<section className="ag-panel grid gap-4">
          <div className="ag-heading">
            <GraduationCap size={24} aria-hidden="true"/>
            <div className="min-w-0">
              <h2>آمادگی برای شروع</h2>
              <p>{showParentStep ? "پس از اعلام آمادگی شما، قرارداد برای تأیید به والد ارسال می‌شود." : "با اعلام آمادگی، وارد مرحلهٔ بررسی و امضای قرارداد می‌شوید."}</p>
            </div>
          </div>
          {raw.seeker_decision_deadline&&<div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-peach-6 bg-peach-8 px-3 py-2.5 text-label text-peach-2">
            <span className="inline-flex items-center gap-2"><Clock size={17} aria-hidden="true"/>مهلت تأیید شروع</span>
            <strong>{formatDeadline(raw.seeker_decision_deadline)}</strong>
          </div>}
          {error&&<Notice tone="error">{error}</Notice>}
          {!canApproveParentRequirement&&<Notice tone="warning">وضعیت نیاز به تأیید والد هنوز مشخص نیست.</Notice>}
          <div className="flex justify-center">
            <Button startIcon={<Check size={18} aria-hidden="true"/>} loading={busy} disabled={!canConfirmStart || !canApproveParentRequirement}
              onClick={()=>void submit(undefined,{kind:"decision",decision:"approve",version:raw.active_version_id || undefined})}>تأیید شروع کارآموزی</Button>
          </div>
        </section>}
        {!internshipNegotiation&&!unpaidInternship&&<SectionCard title={requestContext?"تأیید شرایط همکاری":"وضعیت همکاری"}><div className="flex flex-col gap-3">{!studio&&<Notice tone={view.tone==="error"?"error":view.tone==="warning"?"warning":view.tone==="success"?"success":"info"}>{view.label}{raw.reason?` — ${raw.reason}`:""}</Notice>}
          {raw.status==="scheduled"&&<Row title="تاریخ شروع">{date(raw.starts_at)}</Row>}
          {raw.status==="awaiting_job_seeker_approval"&&!parentWaiting&&<Row title="مهلت تصمیم کارجو">{formatDeadline(raw.seeker_decision_deadline)}</Row>}
          {parentWaiting&&<><Notice tone="info">{raw.status==="in_progress"?"شرایط پیشنهادی جدید در انتظار تأیید والد است. تا اعلام نتیجه و اعمال نسخه جدید، شرایط فعلی قرارداد معتبر می‌ماند.":parentWaitMessage}</Notice>{raw.parent_decision_deadline&&<Row title="مهلت تصمیم والد">{formatDeadline(raw.parent_decision_deadline)}</Row>}</>}
          {!parentWaiting&&parentChangeApproved&&<Notice tone="success">والد پیشنهاد تغییر شرایط همکاری را تأیید کرده است.{raw.status === "awaiting_employer_payment" ? " وضعیت پرداخت در همین صفحه نمایش داده می‌شود." : " وضعیت فعلی قرارداد را در بالا مشاهده کنید."}</Notice>}
          {!parentWaiting&&parentChangeRejected&&<Notice tone="warning">والد پیشنهاد تغییر شرایط همکاری را رد کرده است. وضعیت فعلی قرارداد را در بالا مشاهده کنید.</Notice>}
          {!parentWaiting&&!parentChangeApproved&&!parentChangeRejected&&consent === "approved"&&<Notice tone="success">والد نسخه فعال قرارداد را تأیید کرده است.</Notice>}
          {raw.status==="awaiting_employer_payment"&&!parentWaiting&&!parentUnverified&&<Row title="مهلت پرداخت کارفرما">{formatDeadline(raw.payment_deadline)}</Row>}
          {canDecide&&!canApproveParentRequirement&&!inconsistentParent&&<Notice tone="warning">در حال حاضر وضعیت نیاز به تأیید والد مشخص نیست. پس از دریافت اطلاعات معتبر، پذیرش شرایط فعال می‌شود.</Notice>}{canDecide&&<div className={internshipNegotiation?"ag-actions mt-4":"flex flex-wrap gap-2"}>{internshipNegotiation?<button type="button" className="ag-btn" disabled={busy||!canApproveParentRequirement} onClick={()=>void submit(undefined,{kind:"decision",decision:"approve",version:raw.active_version_id!})}>{unpaidInternship?"شروع کارآموزی":"تأیید شرایط قرارداد"}</button>:<Button disabled={!canApproveParentRequirement} onClick={()=>{const action:Action={kind:"decision",decision:"approve",version:raw.active_version_id!};if(a.opportunityType==="internship")void submit(undefined,action);else open(action);}}>{unpaidInternship?"شروع کارآموزی":internshipNegotiation?"پذیرش شرایط قرارداد":"پذیرش شرایط"}</Button>}{!internshipNegotiation&&<Button color="error" variant="secondary" onClick={()=>open({kind:"decision",decision:"reject",version:raw.active_version_id!})}>رد شرایط</Button>}</div>}
          {canCancel&&<Button color="error" variant="secondary" onClick={()=>open({kind:"cancel"})}>لغو همکاری پس از مهلت پرداخت</Button>}
        </div></SectionCard>}
        {a.opportunityType!=="internship"&&<SectionCard title="درخواست تغییر شرایط"><div className="flex flex-col gap-3"><ErrorNote error={w?.changes.error??w?.versions.error}/>
          {canChange&&<Button variant="secondary" onClick={()=>setEditing(visible)}>درخواست تغییر شرایط</Button>}
          {(changeStageBlocked||raw.status!=="in_progress")&&<Notice tone="info">{changeStageError}</Notice>}
          {changes.map(c=><Item key={c.id}><b>پیشنهاد {serverLabel(c.proposed_by)}</b><Row title="وضعیت">{waitingParentChange(c)?"در انتظار تأیید والد":serverLabel(c.status)}</Row>{awaitingEmployer(c)&&<Notice tone="info">درخواست تغییر شرایط شما ثبت شد؛ کارفرما در حال بررسی است.</Notice>}{c.proposed_by==="job_seeker"&&canSeekerDecideChange(c)&&<Notice tone="success">کارفرما تغییر شرایط را پذیرفته است. شرایط را دوباره بررسی و تأیید کنید.</Notice>}<Row title="مبلغ پیشنهادی">{amount(c.terms?.amount_toman)}</Row><Row title="تحویل">{date(c.terms?.delivery_deadline)}</Row>{c.terms?.start_date&&<Row title="شروع">{date(c.terms.start_date)}</Row>}{c.terms?.duration_months!==undefined&&<Row title="مدت (ماه)">{c.terms.duration_months}</Row>}{c.terms?.payment_mode&&<Row title="شیوه پرداخت">{serverLabel(c.terms.payment_mode)}</Row>}{c.terms?.description&&<p className="whitespace-pre-wrap break-words">{c.terms.description}</p>}{Array.isArray(c.terms?.deliverables)&&c.terms.deliverables.length>0&&<Row title="خروجی‌های پیشنهادی"><span className="whitespace-pre-wrap">{c.terms.deliverables.join("\n")}</span></Row>}{c.reason&&<p className="break-words">{c.reason}</p>}{active&&ready&&!parentWaiting&&!!w?.changes.data&&canSeekerDecideChange(c)&&<div className="flex gap-2"><Button onClick={()=>open({kind:"change",change:c,decision:"approve"})}>تأیید تغییر</Button><Button variant="secondary" color="error" onClick={()=>open({kind:"change",change:c,decision:"reject"})}>رد تغییر</Button></div>}</Item>)}
          {!changes.length&&!w?.changes.error&&<p className="text-caption text-text-secondary">درخواست تغییر ثبت نشده است.</p>}
        </div></SectionCard>}
        {internshipExecution&&!internshipStarting&&<ExecutionStagePlan key={id+":"+raw.active_version_id} value={visible.deliverables} deadline={a.deliveryDate} amount={raw.amount_toman} completed={raw.status === "completed"} progress={raw.workflow?.internship_progress} deliveries={w?.deliveries.data ?? raw.workflow?.deliveries} decision={latest?.decision} hasDelivery={w?.deliveries.data ? deliveries.length > 0 : undefined}/>}
        {!internshipStarting&&(working||deliveries.length>0||deliveryLoading||!!deliveryError)&&<DeliverySection><ErrorNote error={deliveryError}/>{deliveryLoading && <div role="status" aria-busy="true" className="flex items-center gap-2 rounded-xl border border-border-soft p-4 text-label text-text-secondary"><span className="size-5 animate-spin rounded-full border-2 border-border-soft border-t-current" aria-hidden="true"/>در حال دریافت اطلاعات تحویل...</div>}{deliveryError && <Button variant="secondary" onClick={()=>void workflow.refetch()}>تلاش مجدد</Button>}{canDeliver&&<DeliveryPrimaryAction disabled={busy} onClick={()=>open({kind:"delivery"})}>{busy?"در حال ارسال…":latest?"ارسال نسخه اصلاح‌شده":"ارسال خروجی نسخه"}</DeliveryPrimaryAction>}{latest&&<DeliveryDetails key={latest.id}>{renderDelivery(latest)}</DeliveryDetails>}{orderedDeliveries.filter(d=>d.id!==latest?.id).reverse().map(d=><DeliveryDetails key={d.id} label={date(d.created_at)}>{renderDelivery(d)}</DeliveryDetails>)}{!deliveryLoading&&!deliveryError&&workflow.isSuccess&&!deliveries.length&&<p className="text-caption text-text-secondary">هنوز تحویلی ثبت نشده است.</p>}</DeliverySection>}
        {a.opportunityType==="internship"&&!studio&&allowanceCard}
        {unpaidInternship&&raw.status==="completed"&&<SectionCard title="پایان کارآموزی"><p>دورهٔ کارآموزی پایان یافت.</p></SectionCard>}
        {!unpaidInternship&&(settlement||raw.settlement_status||raw.status==="completed")&&<SectionCard title="پایان کار و تسویه"><div className="flex flex-col gap-3"><ErrorNote error={w?.settlement.error}/><Row title="وضعیت تسویه">{preview?(preview.unpaid?"بدون کمک‌هزینه":"در انتظار تأیید واریز"):serverLabel(settlement?.status??raw.settlement_status)}</Row><Row title={preview?"مبلغ توافق‌شده کارجو":"سهم کارجو"}>{amount(preview?.amount??settlement?.seeker_amount_toman)}</Row><Row title="سهم کارفرما">{amount(settlement?.employer_amount_toman)}</Row>{settlement?.recorded_at&&<Row title="تاریخ ثبت">{date(settlement.recorded_at)}</Row>}</div></SectionCard>}
        {preview&&<PreviewRatingCard key={preview.key} storageKey={preview.key} role="seeker" canSubmit={!busy&&!q.isError} ownServerRating={rating(ownRating)} otherServerRating={rating(ratings.find(r=>employerRole(r.role)))}/>}
        {!preview&&(raw.status==="completed"||ratings.length>0)&&<SectionCard title="ارزیابی همکاری"><div className="flex flex-col gap-3"><ErrorNote error={w?.ratings.error}/><CollaborationRatingForm title="نظر کارجو درباره کارفرما" value={rating(ownRating)} onSubmit={ready&&!!w?.ratings.data&&raw.status==="completed"&&!ownRating?(score,comment)=>{void run(()=>api.rateAgreement(id,score,comment));return true;}:undefined}/><CollaborationRatingForm title="نظر کارفرما درباره کارجو" value={rating(ratings.find(r=>employerRole(r.role)))}/></div></SectionCard>}
      </div>
      <div className={studio?`ag-summary${chatOpen ? " ag-chat-open" : ""}`:`flex min-w-0 flex-col gap-4 ${requestContext?"order-1":""}`}>{studio&&<WorkspaceChat onOpenChange={setChatOpen}/>}{internshipNegotiation&&<ContractSummary amount={amount(raw.amount_toman)} ticket={`/seeker/support/new?category=internship&agreement=${id}`}>{negotiationFacts}<div className="ag-heading"><Wallet/><h2>برنامه پرداخت</h2></div><ErrorNote error={w?.schedule.error}/>{schedule&&<ContractFacts>{contractRow("شیوه پرداخت",serverLabel(schedule.mode))}{contractRow("کل کمک‌هزینه",amount(schedule.total_toman))}{contractRow("مبلغ تأمین‌شده",amount(schedule.funded_toman))}{contractRow("مبلغ تسویه‌شده",amount(schedule.paid_out_toman))}</ContractFacts>}</ContractSummary>}{internshipExecution&&<><div className="ag-summary-top"><ShieldCheck size={23}/> {internshipNegotiation?"خلاصه قرارداد":"خلاصه همکاری"}</div><div className="ag-amount"><small>مبلغ توافق</small><strong>{amount(raw.amount_toman)}</strong></div></>}{internshipExecution?<>{!internshipStarting&&<span className="ag-status-pill">{view.label}</span>}<dl>{contractRow("شروع همکاری",date(a.startDate))}{contractRow("مهلت نهایی",date(a.deliveryDate))}{contractRow("نوع تحویل","کارآموزی")}</dl>{!unpaidInternship&&<InternshipContractSummary showDeliveryPlan={!internshipStarting} value={visible.deliverables} paid={!unpaidInternship}>{negotiationFacts}{terms?.description&&<p className="mt-3 whitespace-pre-wrap break-words">{terms.description}</p>}</InternshipContractSummary>}{!unpaidInternship&&schedule&&<CollaborationFinance label="مبلغ تسویه‌شده" amount={amount(schedule.paid_out_toman)} remaining={typeof schedule.total_toman === "number" && typeof schedule.paid_out_toman === "number" ? amount(Math.max(0, schedule.total_toman - schedule.paid_out_toman)) : "—"}>{contractRow("کل کمک‌هزینه",amount(schedule.total_toman))}{contractRow("مبلغ تأمین‌شده",amount(schedule.funded_toman))}{contractRow("شیوه پرداخت",serverLabel(schedule.mode))}</CollaborationFinance>}</>:!internshipNegotiation?<SectionCard title={requestContext?"شرایط پیشنهادی قرارداد":"شرایط توافق‌شده"}><div className="flex flex-col gap-3"><Row title="مبلغ قرارداد">{amount(raw.amount_toman)}</Row>{raw.payment_status!=="simulated"&&<Row title="مبلغ در امانت">{amount(raw.held_amount_toman)}</Row>}<Row title="تاریخ شروع">{date(a.startDate)}</Row><Row title="مهلت تحویل">{date(a.deliveryDate)}</Row>{terms?.duration_months!==undefined&&<Row title="مدت (ماه)">{terms.duration_months}</Row>}{(terms?.payment_mode??raw.payment_mode)&&<Row title="شیوه پرداخت">{serverLabel(terms?.payment_mode??raw.payment_mode)}</Row>}<Row title="نیاز به تأیید والد">{consent === "unknown" ? "نامشخص" : consent === "not-required" ? "ندارد" : "دارد"}</Row>{consent !== "not-required"&&<Row title="وضعیت تأیید والد">{parentWaiting ? "در انتظار تأیید والد" : raw.status === "awaiting_job_seeker_approval" && consent === "pending" ? "پس از تأیید کارجو" : parentConsentLabels[consent]}</Row>}{terms?.description&&<p className="whitespace-pre-wrap break-words text-label">{terms.description}</p>}<b className="text-label">خروجی‌های مورد انتظار</b><p className="whitespace-pre-wrap break-words text-label">{visible.deliverables}</p></div></SectionCard>:null}{requestContext&&<MyMessageCard message={requestContext.message||"پیامی برای کارفرما ثبت نشده است."}/>}{!studio&&<SectionCard title="کارفرما"><p className="text-label">{card?.employer_name??opportunity.data?.employerName??`شناسه کارفرما: ${raw.employer_id??"—"}`}</p><ButtonLink to={`/seeker/ads/${raw.job_posting_id}`} variant="secondary" size="sm" className="mt-3">مشاهده آگهی</ButtonLink></SectionCard>}{internshipExecution && <>{!internshipStarting&&<div><CollaborationProgress percent={internshipProgress}/></div>}<div className="ag-management">
        {!unpaidInternship&&allowanceCard}
        {internshipExecution && raw.status === "in_progress" && <InternshipExtensionCard deadline={terms?.delivery_deadline ?? a.deliveryDate} role="seeker" agreementId={id} workflow={raw.workflow} onRefresh={refresh}/> }
        <details className="ag-management-card"><summary><span className="ag-management-icon"><LifeBuoy size={17}/></span><span>پشتیبانی همکاری</span><ChevronDown className="ag-management-chevron" size={17}/></summary><div className="ag-management-form"><p className="ag-management-help">برای پیگیری قرارداد یا گزارش مشکل، درخواست خود را ثبت کنید.</p><ButtonLink variant="secondary" className="ag-btn secondary" to={`/seeker/support/new?category=internship&agreement=${id}`}>ثبت تیکت پشتیبانی</ButtonLink>{internshipExecution&&<div className="ag-panel"><div className="flex flex-col gap-3"><ErrorNote error={w?.reports.error??w?.dispute.error}/>{active&&<Button variant="secondary" onClick={()=>navigate(`/seeker/support/new?category=internship&agreement=${id}`)}>گزارش مشکل</Button>}{working&&ready&&!disputeOpen&&!w?.dispute.error&&<Button variant="secondary" color="error" onClick={()=>open({kind:"dispute"})}>ثبت اختلاف</Button>}{reports.map(r=><Item key={r.id}><b>{r.subject}</b><Row title="وضعیت">{serverLabel(r.status)}</Row><p className="break-words whitespace-pre-wrap">{r.description}</p></Item>)}{dispute?.id&&<Item><b>اختلاف همکاری</b><Row title="وضعیت">{serverLabel(dispute.status)}</Row><p className="break-words">{dispute.reason}</p>{dispute.decision&&<Row title="نتیجه">{serverLabel(dispute.decision)}</Row>}{dispute.comment&&<p>{dispute.comment}</p>}{dispute.seeker_amount_toman!==undefined&&<Row title={preview?"مبلغ توافق‌شده کارجو":"سهم کارجو"}>{amount(dispute.seeker_amount_toman)}</Row>}{dispute.employer_amount_toman!==undefined&&<Row title="سهم کارفرما">{amount(dispute.employer_amount_toman)}</Row>}</Item>}</div></div>}</div></details>
      </div></>}{internshipNegotiation&&canDecide&&<button type="button" className="ag-btn secondary" disabled={busy}
        aria-haspopup="dialog" onClick={()=>open({kind:"decision",decision:"reject",version:raw.active_version_id!})}><X size={16}/> رد قرارداد</button>}</div>
    </div>
    {!unpaidInternship&&editing&&!preview&&<SeekerChangeTermsDialog agreement={editing} requiresParent={showParentStep} onClose={close} onSubmit={(proposed,reason)=>run(async()=>{const fresh=await api.getSeekerAgreement(id);if(fresh.active_version_id!==editing.activeVersionId||(fresh.status!=="in_progress"&&!(fresh.status==="awaiting_job_seeker_approval"&&Array.isArray(fresh.allowed_actions)&&fresh.allowed_actions.includes("propose_change")))||!editing.activeVersionId)throw new Error("نسخه یا مرحله قرارداد تغییر کرده است. دوباره فرم را باز کنید.");const freshWorkflow=await api.getWorkflow(id,fresh.opportunity_type==="internship");if(!freshWorkflow.changes.data||freshWorkflow.changes.error||waitingParent(fresh,freshWorkflow.changes.data)||freshWorkflow.changes.data.some(pendingChange)||!actionAllowed(fresh,"propose_change"))throw new Error("تا پایان بررسی شرایط فعلی، ثبت درخواست تغییر جدید مجاز نیست.");const freshConsent=parentConsent(fresh.requires_parent_approval,fresh.status,fresh.active_version_id,freshWorkflow.versions.data??fresh.workflow?.versions,profileRequiresParent);if(fresh.status!=="awaiting_job_seeker_approval"&&!["approved","not-required"].includes(freshConsent))throw new Error("وضعیت تأیید والد برای نسخه فعال معتبر نیست.");if(fresh.status==="awaiting_job_seeker_approval"?expired(fresh.seeker_decision_deadline):!changeStageAvailable(fresh,freshWorkflow))throw new Error(changeStageError);return api.proposeChange(id,editing.activeVersionId,proposed,reason);},()=>setEditing(null))}/> }
    {correctionDialog}
    {rejectContractDialog && !preview && <ContractConfirmationDialog title="رد قرارداد"
      message="آیا از رد نسخهٔ فعلی قرارداد مطمئن هستید؟" confirmLabel="رد قرارداد"
      busy={busy} disabled={!canDecide} error={<ErrorNote error={error}/>} onClose={close} onConfirm={()=>void submit()}/>}
    {dialog?.kind==="delivery" && <DeliverySubmissionDialog revised={!!latest}
      busy={busy} disabled={!canDeliver||!description.trim()||(channel!=="external"&&!files.length)}
      error={error} onClose={close} onSubmit={()=>void submit()}
      external={channel==="external"} onExternalChange={external=>{
        setChannel(external?"external":"platform");
        if(external) setFiles([]);
      }}
      files={files} onFilesChange={setFiles} note={description} onNoteChange={setDescription} noteRequired
      externalLinks={<label className="ag-comment-editor">پیوند خروجی
        <textarea rows={2} value={links} disabled={busy} onChange={event=>setLinks(event.target.value)}/>
      </label>}/>}
    {dialog&&!preview&&!rejectContractDialog&&dialog.kind!=="delivery"&&<Dialog isOpen title={dialogTitle} onClose={close} isDismissible={!busy}><form className="flex flex-col gap-3" onSubmit={submit}>{dialog.kind==="decision"&&<Notice tone="info">تصمیم شما برای نسخه فعلی قرارداد ثبت می‌شود.</Notice>}{dialog.kind==="report"&&<AdFormField label="موضوع" value={subject} onChange={setSubject} required maxLength={200}/>}<AdFormField label="توضیحات" type="textarea" rows={4} maxLength={dialog.kind==="report"?5000:dialog.kind==="decision"?1000:2000} required={dialog.kind==="report"||dialog.kind==="dispute"} value={description} onChange={setDescription}/><ErrorNote error={error}/><div className="flex gap-2"><Button type="submit" loading={busy} disabled={busy||(dialog.kind==="report"&&(!subject.trim()||!description.trim()))||(dialog.kind==="dispute"&&!description.trim())}>ثبت</Button><Button variant="secondary" disabled={busy} onClick={close}>انصراف</Button></div></form></Dialog>}
  </div>;
}
