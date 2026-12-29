import { internshipProgressPercent } from "@/utils/collaborationProgress";
import { internshipFundingLabel } from "@/utils/internshipProgress";
import { internshipAtStart, internshipUsesAgreement, isUnpaidInternship, unpaidInternshipStartLabel, unpaidInternshipSteps } from "@/features/internship/workspaceRoute";
import { InternshipSignaturePanel } from "@/components/features/Agreement/InternshipSignaturePanel";
import { ContractConfirmationDialog } from "@/components/features/Agreement/ContractConfirmationDialog";
import { InternshipRevisionForm } from "./InternshipRevisionForm";
import { InternshipContractVersions } from "@/components/features/Agreement/InternshipContractVersions";
import { CollaborationProgress } from "@/components/features/Agreement/CollaborationSummaryCards";
import { InternshipContractSummary } from "@/components/features/Agreement/InternshipContractSummary";
import { InternshipExtensionCard, InternshipDeadlineNotice } from "@/components/features/Agreement/InternshipExtensionCard";
import { ContractDeliveryDetails, ContractFacts, ContractNotice, ContractSummary, ContractTermsOverview, contractRow } from "@/components/features/Agreement/ContractNegotiationUI";
import { generalOutput } from "@/components/features/Agreement/deliveryPlan";
import { internshipModeLabels } from "@/services/Employer/internshipPlan";
import { WorkspaceChat } from "@/components/features/Agreement/WorkspaceChat";
import { ExecutionStagePlan } from "@/components/features/Agreement/ExecutionStagePlan";
import { AgreementNegotiationStepper } from "@/components/features/Agreement/AgreementNegotiationStepper";
import { isNegotiating } from "@/components/features/Agreement/model";
import { parentConsent, parentPaymentAllowed, parentPaymentError, parentConsentLabels } from "@/utils/contractParentApproval";
import { Notice } from "@/components/ui/Notice";
import { FileCheck2, ShieldCheck, LifeBuoy, ChevronDown, X, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useToastStore } from "@/store/ui/useToastStore";
import { readAgreementChangeRequest, saveAgreementChangeRequest } from "@/services/Employer/agreementChangeRequests";
import { AgreementChangeTermsDialog } from "./AgreementChangeTermsDialog";
import { Button, ButtonLink } from "@/components/ui/Button";
import { SectionCard } from "@/components/ui/SectionCard";
import { StatusChip, type StatusTone } from "@/components/ui/StatusChip";
import { CollaborationStepper, type CollaborationStepState } from "@/components/features/Collaboration/CollaborationStepper";
import { CollaborationPartyCard } from "@/components/features/Collaboration/CollaborationPartyCard";
import { AgreementTermsCard } from "./AgreementTermsCard";
import { AgreementVersionList } from "./AgreementVersionList";
import type { AgreementScenario, EmployerAgreement } from "@/types/Agreement/agreement";
import { InternshipPaymentPlan } from "./InternshipPaymentPlan";
import { formatJalaliDate, formatToman } from "@/utils/formatToman";

import { AgreementDeadlineNotice, AgreementWorkflowPanel, type WorkflowDispatch } from "./AgreementWorkflowPanel";
import { settlementPreview } from "@/services/Collaboration/settlementPreview";
import { RealAgreementWorkflow } from "./RealAgreementWorkflow";
import { contractChangeStepAllowed, contractChangeStatusAllowed, contractHistoryAllowed, receiptStepAllowed } from "./validation";
import type { AgreementWorkflow } from "@/services/Employer/agreementWorkflow";
import { AgreementPaymentPanel, type AgreementPaymentView } from "./AgreementPaymentPanel";

interface EmployerAgreementDetailProps { agreement: EmployerAgreement; onPay: () => void; onCancel: () => void; payment?: AgreementPaymentView; cancelBusy?: boolean; workflow?: AgreementWorkflow; onWorkflowAction?: WorkflowDispatch; onRefresh?: () => Promise<unknown>; }
type PageMeta = { label: string; tone: StatusTone; steps: CollaborationStepState[]; banner?: string; bannerTone?: StatusTone; };
const paymentScenarios: AgreementScenario[] = ["payment", "insufficient-balance", "payment-failed", "payment-cancelled", "payment-held"];
const workScenarios: AgreementScenario[] = ["in-progress", "late", "delivery-review", "revision-requested", "revision-progress", "revision-history", "payout", "completed", "dispute-review", "dispute-split", "dispute-refund", "cancel-settlement", "cancelled-by-seeker", "internship-unpaid", "internship-paid", "internship-completed"];

function metaFor(scenario: AgreementScenario): PageMeta {
  if (scenario === "awaiting-parent") return { label: "منتظر تأیید والد", tone: "warning", steps: ["current", "upcoming", "upcoming", "upcoming", "upcoming"], banner: "کارجو نیازمند تأیید والد است. تا تأیید والد، همکاری به مرحله پرداخت نمی‌رود.", bannerTone: "info" };
  if (["editing-terms", "seeker-change-requested", "seeker-counter-offer"].includes(scenario)) return { label: "در توافق", tone: "warning", steps: ["current", "upcoming", "upcoming", "upcoming", "upcoming"], banner: "توافق در انتظار تأیید است. امکان درخواست تغییر شرایط پس از تأیید اولیه فراهم می‌شود.", bannerTone: "warning" };
  if (["seeker-change-rejected", "cancelled-by-seeker"].includes(scenario)) return { label: "رد شده", tone: "error", steps: ["failed", "upcoming", "upcoming", "upcoming", "upcoming"], banner: "کارجو شرایط این توافق را نپذیرفته است.", bannerTone: "error" };
  if (paymentScenarios.includes(scenario)) return { label: scenario === "payment-held" ? "پول در امانت" : "منتظر پرداخت", tone: scenario === "payment-held" ? "success" : "warning", steps: scenario === "payment-held" ? ["done", "done", "current", "upcoming", "upcoming"] : ["done", "current", "upcoming", "upcoming", "upcoming"], banner: scenario === "payment-held" ? "پرداخت با موفقیت انجام شد؛ مبلغ تا تأیید تحویل در امانت زدلنسر می‌ماند." : "پس از پرداخت، مبلغ پروژه تا تأیید تحویل به‌صورت امن در امانت نگه‌داری می‌شود.", bannerTone: scenario === "payment-held" ? "success" : "warning" };
  if (scenario === "completed" || scenario === "internship-completed") return { label: "تمام‌شده", tone: "success", steps: ["done", "done", "done", "done", "done"], banner: "همکاری با موفقیت تمام شد.", bannerTone: "success" };
  if (["dispute-refund", "cancel-settlement"].includes(scenario)) return { label: "لغو شده", tone: "error", steps: ["done", "done", "failed", "upcoming", "upcoming"], banner: "تسویه این همکاری بر اساس تصمیم ثبت‌شده انجام می‌شود.", bannerTone: "error" };
  if (["dispute-review", "dispute-split"].includes(scenario)) return { label: "اختلاف در بررسی", tone: "warning", steps: ["done", "done", "done", "current", "upcoming"], banner: "پرونده برای بررسی و تصمیم‌گیری در اختیار پشتیبانی است.", bannerTone: "warning" };
  if (scenario === "revision-requested" || scenario === "revision-progress") return {label:"در حال اصلاح",tone:"warning",steps:["done","done","current","upcoming","upcoming"],banner:"درخواست اصلاح ثبت شده است. پس از آماده شدن نسخه جدید، کارجو آن را برای بررسی ارسال می‌کند.",bannerTone:"info"};
  if (scenario === "late") return { label: "تأخیر در تحویل", tone: "warning", steps: ["done", "done", "current", "upcoming", "upcoming"], banner: "مهلت تحویل گذشته است؛ می‌توانید وضعیت کار را پیگیری کنید.", bannerTone: "warning" };
  if (["delivery-review", "revision-requested", "revision-progress", "revision-history", "payout"].includes(scenario)) return { label: scenario === "payout" ? "در انتظار تسویه" : "تحویل در بررسی", tone: "info", steps: scenario === "payout" ? ["done", "done", "done", "done", "current"] : ["done", "done", "done", "current", "upcoming"], banner: scenario === "payout" ? "تحویل تأیید شده و همکاری در انتظار تسویه است." : "نسخه تحویلی کارجو برای بررسی شما آماده است.", bannerTone: "info" };
  if (workScenarios.includes(scenario)) return { label: "در حال انجام", tone: "info", steps: ["done", "done", "current", "upcoming", "upcoming"], banner: "کارجو در حال انجام همکاری است.", bannerTone: "info" };
  return { label: "منتظر پاسخ کارجو", tone: "warning", steps: ["current", "upcoming", "upcoming", "upcoming", "upcoming"], banner: "توافق برای بررسی کارجو ارسال شده است.", bannerTone: "info" };
}

function actualMeta(agreement: EmployerAgreement): PageMeta {
  const status = agreement.status;
  if (status === "awaiting_revisions") {
    return { label: "در انتظار اصلاح کارفرما", tone: "warning", steps: ["current", "upcoming", "upcoming", "upcoming", "upcoming"], banner: "کارآموز درخواست اصلاح شرایط را ثبت کرده است.", bannerTone: "warning" };
  }
  if (status === "awaiting_signatures") {
    return { label: "در انتظار امضای قرارداد", tone: "info", steps: ["current", "upcoming", "upcoming", "upcoming", "upcoming"] };
  }
  if(status==="in_progress") {const last=agreement.serverWorkflow?.deliveries?.at(-1);const dispute=agreement.serverWorkflow?.dispute; if(dispute?.id&&!["resolved","completed","closed","cancelled"].includes(dispute.status??""))return metaFor("dispute-review");if(last?.decision==="request_revision")return metaFor("revision-progress");if(last?.decision==="approve")return metaFor("payout");if(last&&!last.decided_at&&!last.decision)return metaFor("delivery-review");}
  if (status === "scheduled" || status === "in_progress") {
    return { label: status === "scheduled" ? "منتظر شروع همکاری" : "در حال انجام", tone: "success", steps: ["done", "done", "current", "upcoming", "upcoming"], banner: status === "scheduled" ? `همکاری در تاریخ ${formatJalaliDate(agreement.startDate ?? "—")} آغاز می‌شود.` : "همکاری آغاز شده است.", bannerTone: "success" };
  }
  if (status === "awaiting_employer_payment") {
    const reconciling = agreement.paymentStatus === "requires_reconciliation";
    const pending = agreement.paymentStatus === "pending";
    return { label: "منتظر پرداخت کارفرما", tone: "warning", steps: ["done", "current", "upcoming", "upcoming", "upcoming"],
      banner: agreement.opportunityType==="internship" ? "کمک‌هزینه را طبق برنامه پرداخت همکاری تأمین کنید." : reconciling ? "پرداخت نیازمند بررسی است. تا مشخص شدن نتیجه، پرداخت مجدد انجام ندهید." : pending ? "پرداخت هنوز تأیید نشده است. برای تکمیل فرایند، ادامه پرداخت را انتخاب کنید." : "توافق تأیید شده است. برای شروع همکاری مبلغ توافق را پرداخت کنید.",
      bannerTone: reconciling ? "warning" : "info" };
  }
  const terminalLabels: Partial<Record<EmployerAgreement["status"], string>> = { job_seeker_rejected: "رد توسط کارجو", parent_rejected: "رد توسط والد", cancelled_by_employer: "لغو توسط کارفرما", cancelled_by_job_seeker: "لغو توسط کارجو", expired: "منقضی شده", cancelled: "لغو شده" };
  if (terminalLabels[status]) return { label: terminalLabels[status]!, tone: "error", steps: ["failed", "upcoming", "upcoming", "upcoming", "upcoming"] };
  if(status === "completed") {const settled=agreement.paymentMode==="unpaid"||agreement.settlementStatus==="completed"||agreement.serverWorkflow?.settlement?.status==="completed";return { label:"همکاری پایان یافته",tone:"success",steps:["done","done","done","done",settled?"done":"current"],banner:settled?"همکاری پایان یافته است.":"وضعیت تسویه را در اطلاعات همکاری بررسی کنید.",bannerTone:"info"};}
  return metaFor(agreement.scenario);
}

export function EmployerAgreementDetail({ agreement, onPay, onCancel, payment = { mode: "mock", walletBalance: 4_200_000 }, cancelBusy = false, workflow, onWorkflowAction, onRefresh }: EmployerAgreementDetailProps) {
  const [supportSlot,setSupportSlot]=useState<HTMLDivElement|null>(null);
  const [allowanceSlot, setAllowanceSlot] = useState<HTMLDivElement | null>(null);
  const [paymentSlot,setPaymentSlot]=useState<HTMLDivElement|null>(null);
  const [editOpen, setEditOpen] = useState(false); const [cancelOpen, setCancelOpen] = useState(false);
  const real = payment.mode === "checkout";
  const preview = undefined as ReturnType<typeof settlementPreview>;
  const meta = useMemo(() => real ? actualMeta(agreement) : metaFor(agreement.scenario), [agreement, real]);
  const internship=workflow?.internship;
  const isInternship=!!internship||agreement.opportunityType==="internship";
  const mode=internship?.mode??agreement.paymentMode;
  const unpaidInternship = isInternship && isUnpaidInternship(mode, agreement.amount);
  const scheduled=workflow ? workflow.phase==="scheduled" : agreement.status==="scheduled";
  const working=workflow ? ["work","revision"].includes(workflow.phase) : agreement.status==="in_progress";
  const internshipFunding = real && isInternship && mode !== "unpaid" && agreement.amount > 0;
  const canPay = real
    ? agreement.status === "awaiting_employer_payment" && parentPaymentAllowed(agreement) && (!isInternship || internshipFunding)
    : !isInternship && paymentScenarios.includes(agreement.scenario) && agreement.scenario !== "payment-held";
  const showContractHistory = contractHistoryAllowed(agreement.status, meta.steps, workflow?.phase);
  const canEdit = contractChangeStepAllowed(meta.steps) && (!workflow || ["payment", "scheduled", "work", "revision"].includes(workflow.phase)) && contractChangeStatusAllowed(agreement.status) && !["dispute-review", "dispute-split", "payout", "seeker-change-rejected"].includes(agreement.scenario);
  const canChat = (!workflow || !["cancelled"].includes(workflow.phase)) && ["awaiting_job_seeker_approval", "awaiting_parent_approval", "awaiting_employer_payment", "scheduled", "in_progress"].includes(agreement.status);
  const [chatOpen, setChatOpen] = useState(true);
  const navigate = useNavigate();
  const showToast = useToastStore(state => state.showToast);
  const [changeRequest, setChangeRequest] = useState(() => real ? null : readAgreementChangeRequest(agreement));
  const chatUrl = `/employer/chat?${new URLSearchParams({ contractId: agreement.id, adId: agreement.adId ?? "" })}`;
  const canCancel = real ? agreement.status === "awaiting_job_seeker_approval" : ["awaiting-jobseeker", "editing-terms", "cancel-dialog"].includes(agreement.scenario);
  // Persistent payment notices replace the banner, rather than duplicating it below.
  const banner = preview ? "تبریک! تحویل نهایی تأیید شد." : scheduled || working ? undefined : internship && ["unpaid","end"].includes(internship.mode) && workflow?.phase==="parent" ? "توافق کارآموزی در انتظار تأیید والد است." : internship && workflow?.phase==="payment" ? "شرایط کارآموزی تأیید شده است. کمک‌هزینه را طبق برنامه پرداخت کنید." : internship && workflow?.phase==="completed" && internship.mode==="unpaid" ? "دوره کارآموزی با موفقیت پایان یافت." : canPay && payment.notice ? payment.notice : meta.banner;
  const showStatusCard=canPay||canCancel||(real && agreement.status==="awaiting_employer_payment")||agreement.status==="awaiting_parent_approval"||(!scheduled&&!working&&!workflow&&!banner);
  const bannerTone = canPay && payment.notice ? payment.noticeTone ?? "info" : meta.bannerTone;
  const noticeTone = bannerTone === "error" || bannerTone === "warning" || bannerTone === "success" ? bannerTone : "info";
  const internshipNegotiation=real&&isInternship&&internshipUsesAgreement(agreement.status, unpaidInternship);
  const internshipSigning = internshipNegotiation && ["awaiting_parent_approval", "awaiting_signatures"].includes(agreement.status);
  const internshipExecution=real&&isInternship&&!internshipNegotiation;
  const awaitingInternshipFunding = internshipExecution && !unpaidInternship && agreement.status === "awaiting_employer_payment";
  const internshipStarting = internshipExecution && internshipAtStart(agreement.status);
  const openInternshipComments = (agreement.serverWorkflow?.internship_comments ?? [])
    .filter(comment => comment.version_id === agreement.activeVersionId && !comment.resolved_at && !comment.resolution);
  const studio=internshipNegotiation||internshipExecution;
  const internshipProgress = internshipProgressPercent(agreement.deliverables, agreement.status === "completed", agreement.serverWorkflow?.internship_progress, agreement.serverWorkflow?.deliveries);
  const internshipSteps:CollaborationStepState[]=unpaidInternship ? unpaidInternshipSteps(agreement.status, internshipProgress === 100) : meta.steps[0]==="failed"?["failed","upcoming","upcoming"]:agreement.status==="completed"?["done","done",meta.steps[4]==="done"?"done":"current"]:internshipStarting?["current","upcoming","upcoming"]:meta.steps[4]==="current"?["done","done","current"]:["done","current","upcoming"];
  const negotiationFacts=<ContractFacts>{contractRow("مبلغ کل",formatToman(agreement.amount))}{contractRow("شروع",formatJalaliDate(agreement.startDate??"—"))}{contractRow("پایان",formatJalaliDate(agreement.deliveryDate))}{contractRow("شیوه پرداخت",mode?internshipModeLabels[mode==="funded_monthly"?"upfront-monthly":mode as keyof typeof internshipModeLabels]??mode:"—")}{contractRow("تأیید والد",agreement.requiresParentApproval===undefined?"—":agreement.requiresParentApproval?"الزامی":"نیاز ندارد")}</ContractFacts>;
  const internshipTerms = agreement.serverWorkflow?.versions?.find(version => version.id === agreement.activeVersionId)
    ?.internship_snapshot?.internship;
  const negotiationOverview = <>
    <ContractTermsOverview amount={formatToman(agreement.amount)}>{negotiationFacts}</ContractTermsOverview>
    <ContractDeliveryDetails outputLabel="اهداف یادگیری" output={internshipTerms?.learning_outcomes || generalOutput(agreement.deliverables)}
      format={internshipTerms?.delivery_format}/>
  </>;
  return <div dir="rtl" className={internshipNegotiation?"ag-studio ag-employer ag-negotiation":"flex min-w-0 flex-col gap-5"}>
    {internshipNegotiation?<AgreementNegotiationStepper internship stage={internshipSigning?1:0} parentStage={agreement.status==="awaiting_parent_approval"?"waiting":undefined}/>:internshipExecution?<CollaborationStepper steps={internshipSteps} labels={[unpaidInternship?"شروع کارآموزی":"تأمین کمک‌هزینه","انجام و تحویل نسخه‌ها","پایان دوره و گواهی"]}/>:<CollaborationStepper steps={meta.steps} labels={["توافق", mode==="unpaid"?"بدون کمک‌هزینه":mode==="end"?"برنامه پرداخت":"پرداخت", isInternship?"دوره کارآموزی":"انجام کار", "تحویل", mode==="unpaid"?"پایان دوره":"پایان کار و تسویه"]} />}
    {real && agreement.status === "awaiting_employer_payment" && !parentPaymentAllowed(agreement) ? <Notice tone="error">{parentPaymentError}</Notice> : !studio && banner && <Notice tone={noticeTone}>{banner}</Notice>}
    {unpaidInternship && (internshipStarting || agreement.status === "scheduled")
      ? <ContractNotice title={unpaidInternshipStartLabel(agreement.status)}>
        {agreement.status === "scheduled" ? `تاریخ شروع: ${formatJalaliDate(agreement.startDate ?? "")}` : undefined}
      </ContractNotice>
      : internshipNegotiation
      ? <AgreementDeadlineNotice agreement={agreement} flow={workflow} status={{
        label: meta.label, message: banner ?? "منتظر اقدام طرف مقابل باشید.", layout: "contract",
      }}/>
      : awaitingInternshipFunding
        ? parentPaymentAllowed(agreement) && <AgreementDeadlineNotice agreement={agreement} flow={workflow}
          status={{ label: internshipFundingLabel, message: payment.notice ?? (agreement.paymentStatus === "requires_reconciliation" ? "پرداخت نیازمند بررسی است؛ پرداخت مجدد انجام ندهید." : undefined), layout: "contract" }}/>
      : !preview && <AgreementDeadlineNotice agreement={agreement} flow={workflow}
        status={internshipExecution ? { label: meta.label, message: banner } : undefined}/>}
    {preview && internshipExecution && <ContractNotice title={meta.label}>{banner}</ContractNotice>}

    {internshipExecution && agreement.status === "in_progress" && <InternshipDeadlineNotice role="employer" agreementId={agreement.id} workflow={agreement.serverWorkflow}/>}
    <div className={studio?"ag-layout":"grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_19rem]"}>
      <div className={studio?"ag-content":"flex min-w-0 flex-col gap-5"}>
        {internshipSigning && onRefresh && <InternshipSignaturePanel key={agreement.activeVersionId} agreement={agreement} role="employer" onRefresh={onRefresh}/>}
        {internshipNegotiation && !internshipSigning && <>
          <div className="ag-heading"><Wallet/><div><h2>شرایط اصلی کارآموزی</h2></div></div>
          {!unpaidInternship && openInternshipComments.length > 0 && onRefresh
            ? <InternshipRevisionForm key={agreement.activeVersionId} agreement={agreement} comments={openInternshipComments}
              overview={negotiationOverview} paid={mode !== "unpaid" && agreement.amount > 0} onRefresh={onRefresh}/>
            : <>
              <div className="ag-panel">{negotiationOverview}</div>
              <InternshipContractVersions value={agreement.deliverables} paid={mode !== "unpaid" && agreement.amount > 0}/>
            </>}
        </>}
        {!internshipNegotiation && showStatusCard && (!internshipStarting || canPay) && <SectionCard title={canPay ? internshipFunding ? "تأمین وجه کارآموزی" : real ? "پرداخت امن توافق" : "پرداخت امن از کیف پول" : "وضعیت توافق"} icon={canPay ? <ShieldCheck size={16} /> : <FileCheck2 size={16} />}>
          {canPay ? <AgreementPaymentPanel agreement={agreement} payment={payment} onPay={onPay} /> : <StatusPanel agreement={agreement} meta={meta} real={real} />}
        </SectionCard>}
        {internship&&workflow&&onWorkflowAction&&<InternshipPaymentPlan flow={workflow} dispatch={onWorkflowAction}/>}
        {(!internshipNegotiation && !real && showContractHistory) && agreement.versions.length > 0 ? <AgreementVersionList agreement={agreement} /> : null}
        {internshipExecution&&!internshipStarting&&<ExecutionStagePlan key={agreement.id+":"+agreement.activeVersionId} value={agreement.deliverables} deadline={agreement.deliveryDate} amount={agreement.amount} completed={agreement.status === "completed"} progress={agreement.serverWorkflow?.internship_progress} deliveries={agreement.serverWorkflow?.deliveries} decision={agreement.serverWorkflow?.deliveries?.at(-1)?.decision} hasDelivery={agreement.serverWorkflow?.deliveries && agreement.serverWorkflow.deliveries.length > 0}/>}
        {workflow && onWorkflowAction ? <AgreementWorkflowPanel agreement={agreement} flow={workflow} dispatch={onWorkflowAction}/> : real && onRefresh ? <RealAgreementWorkflow agreement={agreement} onRefresh={onRefresh} showContractHistory={!isInternship && showContractHistory} hideSupport={isInternship} supportSlot={supportSlot} allowanceSlot={allowanceSlot} paymentSlot={studio?paymentSlot:null} movePayment={internshipNegotiation} contractChangeStepAllowed={contractChangeStepAllowed(meta.steps)} receiptStepAllowed={receiptStepAllowed(meta.steps)}/> : null}
      </div>
      <aside className={studio?`ag-summary${chatOpen ? " ag-chat-open" : ""}`:"flex flex-col gap-5"}>{studio&&<WorkspaceChat onOpenChange={setChatOpen}/>}{internshipNegotiation&&<ContractSummary amount={formatToman(agreement.amount)} ticket={`/employer/support/new?category=internship&agreement=${agreement.id}`}>{negotiationFacts}<div ref={setPaymentSlot}/></ContractSummary>}{internshipExecution&&<><div className="ag-summary-top"><ShieldCheck size={23}/> {internshipNegotiation?"خلاصه قرارداد":"خلاصه همکاری"}</div><div className="ag-amount"><small>مبلغ توافق</small><strong>{formatToman(agreement.amount)}</strong></div></>}{!studio&&<CollaborationPartyCard title="کارجو" name={agreement.applicantName} initial={agreement.applicantInitial} meta={agreement.applicantAge ? `${agreement.applicantRole} · ${agreement.applicantAge} ساله` : agreement.applicantRole || (["scheduled", "in_progress", "completed"].includes(agreement.status) ? "همکار پروژه" : "کارجوی منتخب")} onChat={!studio&&canChat ? () => navigate(chatUrl) : undefined} />}{internshipExecution?<>{!internshipStarting&&<span className="ag-status-pill">{meta.label}</span>}<dl>{contractRow("شروع همکاری",formatJalaliDate(agreement.startDate??"—"))}{contractRow("مهلت نهایی",formatJalaliDate(agreement.deliveryDate))}{contractRow("نوع تحویل","کارآموزی")}</dl>{!unpaidInternship&&<><InternshipContractSummary showDeliveryPlan={!internshipStarting} value={agreement.deliverables} paid={mode !== "unpaid" && agreement.amount > 0}>{negotiationFacts}</InternshipContractSummary><div ref={setPaymentSlot}/></>}</>:!studio?<AgreementTermsCard agreement={agreement} changeRequest={!isInternship && showContractHistory ? changeRequest : null} internship={internship} onRequestChange={!real && canEdit ? () => setEditOpen(true) : undefined} />:null}
        {internshipExecution && <>{!internshipStarting&&<div><CollaborationProgress percent={internshipProgress}/></div>}<div className="ag-management">
          {!unpaidInternship&&<div ref={setAllowanceSlot} className="empty:hidden"/>}
          {internshipExecution && agreement.status === "in_progress" && <InternshipExtensionCard deadline={agreement.deliveryDate} role="employer" agreementId={agreement.id} workflow={agreement.serverWorkflow} onRefresh={onRefresh}/> }
          <details className="ag-management-card"><summary><span className="ag-management-icon"><LifeBuoy size={17}/></span><span>پشتیبانی همکاری</span><ChevronDown className="ag-management-chevron" size={17}/></summary><div className="ag-management-form"><p className="ag-management-help">برای پیگیری قرارداد یا گزارش مشکل، درخواست خود را ثبت کنید.</p><ButtonLink variant="secondary" className="ag-btn secondary" to={`/employer/support/new?category=internship&agreement=${agreement.id}`}>ثبت تیکت پشتیبانی</ButtonLink><div ref={setSupportSlot}/></div></details>
        </div></>}
        {internshipNegotiation&&canCancel&&<button type="button" className="ag-btn secondary" disabled={cancelBusy} onClick={()=>setCancelOpen(true)}><X size={16}/> انصراف از قرارداد</button>}{!internshipNegotiation&&canCancel && <Button fullWidth variant="secondary" color="error" loading={cancelBusy} onClick={() => setCancelOpen(true)}>لغو همکاری</Button>}
      </aside>
    </div>
    {editOpen && canEdit && <AgreementChangeTermsDialog agreement={agreement} previous={changeRequest} onClose={() => setEditOpen(false)} onSubmit={(terms, reason) => {
      setChangeRequest(saveAgreementChangeRequest(agreement, terms, reason));
      setEditOpen(false);
      showToast({ tone: "success", title: real ? "پیشنهاد تغییر ذخیره شد" : "درخواست تغییر شرایط ثبت شد" });
    }} />}
    {cancelOpen && <ContractConfirmationDialog title={internshipNegotiation?"انصراف از قرارداد":"لغو همکاری"}
      message="با لغو توافق، کارجو دیگر نمی‌تواند آن را تأیید کند. آیا مطمئن هستید؟"
      confirmLabel={internshipNegotiation?"تأیید انصراف":"تأیید لغو"} busy={cancelBusy} disabled={!canCancel}
      onClose={()=>setCancelOpen(false)} onConfirm={()=>{setCancelOpen(false);onCancel();}}/>}
  </div>;
}

function StatusPanel({ agreement, meta, real }: { agreement: EmployerAgreement; meta: PageMeta; real: boolean }) {
  const tone = meta.tone === "warning" || meta.tone === "success" || meta.tone === "error" ? meta.tone : "info";
  const awaitingSeeker = agreement.status === "awaiting_job_seeker_approval";
  const awaitingParent = agreement.status === "awaiting_parent_approval";
  const consent = parentConsent(agreement.requiresParentApproval, agreement.status, agreement.activeVersionId, agreement.serverWorkflow?.versions);
  const parentApproved = real ? consent === "approved" : ["awaiting_employer_payment", "scheduled", "in_progress", "completed"].includes(agreement.status);
  const parentRejected = real ? consent === "rejected" : agreement.status === "parent_rejected";
  const description = awaitingSeeker
    ? "در این مرحله نیازی به پرداخت نیست؛ پس از پاسخ کارجو، وضعیت توافق به‌روزرسانی می‌شود."
    : awaitingParent
      ? "ادامه فرایند همکاری منوط به پاسخ والد است."
      : undefined;

  return <div className="flex flex-col gap-3">
    <Notice tone={tone}>
      <p className="ag-notice-title">{meta.label}</p>
      {description && <p>{description}</p>}
    </Notice>
    {(real ? consent !== "not-required" : agreement.requiresParentApproval) && <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border-soft p-3.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-green-8 text-green-2"><ShieldCheck size={18} aria-hidden="true" /></span>
      <div className="min-w-0 flex-1">
        <p className="text-label font-bold">تأیید والد {agreement.parentName ?? ""}</p>
        <p className="mt-1 text-caption leading-6 text-text-secondary">{real ? (awaitingSeeker && consent === "pending" ? "پس از تأیید کارجو، والد باید قرارداد را بررسی کند." : parentConsentLabels[consent]) : agreement.scenario === "awaiting-parent" ? "در انتظار پاسخ والد" : parentApproved ? "تأیید والد انجام شده است" : parentRejected ? "والد توافق را رد کرده است" : "پس از تأیید کارجو بررسی می‌شود"}</p>
      </div>
      <StatusChip tone={agreement.scenario === "awaiting-parent" ? "warning" : parentApproved ? "success" : parentRejected ? "error" : "neutral"}>{real && consent === "unknown" ? "نامشخص" : agreement.scenario === "awaiting-parent" ? "در انتظار" : parentApproved ? "تأیید شده" : parentRejected ? "رد شده" : "نیازمند تأیید"}</StatusChip>
    </div>}
  </div>;
}
