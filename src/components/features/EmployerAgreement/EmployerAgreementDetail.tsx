import { Notice } from "@/components/ui/Notice";
import { CalendarDays, FileCheck2, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useToastStore } from "@/store/ui/useToastStore";
import { readAgreementChangeRequest, saveAgreementChangeRequest } from "@/services/Employer/agreementChangeRequests";
import { AgreementChangeTermsDialog } from "./AgreementChangeTermsDialog";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { SectionCard } from "@/components/ui/SectionCard";
import { StatusChip, type StatusTone } from "@/components/ui/StatusChip";
import { CollaborationStepper, type CollaborationStepState } from "@/components/features/Collaboration/CollaborationStepper";
import { CollaborationPartyCard } from "@/components/features/Collaboration/CollaborationPartyCard";
import { AgreementTermsCard } from "./AgreementTermsCard";
import { AgreementVersionList } from "./AgreementVersionList";
import type { AgreementScenario, EmployerAgreement } from "@/types/Agreement/agreement";
import { InternshipPaymentPlan } from "./InternshipPaymentPlan";
import { tehranDay } from "@/services/Employer/internshipPlan";
import { normalizeAdDeadline } from "@/utils/employerAdStatus";
import { formatJalaliDate } from "@/utils/formatToman";

import { AgreementDeadlineNotice, AgreementWorkflowPanel, RealWorkPanel, type WorkflowDispatch } from "./AgreementWorkflowPanel";
import type { AgreementWorkflow } from "@/services/Employer/agreementWorkflow";
import { AgreementPaymentPanel, type AgreementPaymentView } from "./AgreementPaymentPanel";

interface EmployerAgreementDetailProps { agreement: EmployerAgreement; onPay: () => void; onCancel: () => void; payment?: AgreementPaymentView; cancelBusy?: boolean; workflow?: AgreementWorkflow; onWorkflowAction?: WorkflowDispatch; }
type PageMeta = { label: string; tone: StatusTone; steps: CollaborationStepState[]; banner?: string; bannerTone?: StatusTone; };
const paymentScenarios: AgreementScenario[] = ["payment", "insufficient-balance", "payment-failed", "payment-cancelled", "payment-held"];
const workScenarios: AgreementScenario[] = ["in-progress", "late", "delivery-review", "revision-requested", "revision-progress", "revision-history", "payout", "completed", "dispute-review", "dispute-split", "dispute-refund", "cancel-settlement", "cancelled-by-seeker", "internship-unpaid", "internship-paid", "internship-completed"];

function metaFor(scenario: AgreementScenario): PageMeta {
  if (scenario === "awaiting-parent") return { label: "منتظر تأیید والد", tone: "warning", steps: ["current", "upcoming", "upcoming", "upcoming", "upcoming"], banner: "کارجو نیازمند تأیید والد است. تا تأیید والد، همکاری به مرحله پرداخت نمی‌رود.", bannerTone: "info" };
  if (["editing-terms", "seeker-change-requested", "seeker-counter-offer"].includes(scenario)) return { label: "در توافق", tone: "warning", steps: ["current", "upcoming", "upcoming", "upcoming", "upcoming"], banner: "هر یک از طرفین می‌تواند درخواست تغییر شرایط بدهد. شرایط جدید پس از تأیید طرف مقابل نهایی می‌شود.", bannerTone: "warning" };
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
  if (status === "scheduled" || status === "in_progress") {
    return { label: status === "scheduled" ? "پرداخت ثبت شد؛ منتظر شروع" : "در حال انجام", tone: "success", steps: ["done", "done", "current", "upcoming", "upcoming"], banner: status === "scheduled" ? `همکاری در تاریخ ${formatJalaliDate(agreement.startDate ?? "—")} آغاز می‌شود.` : "همکاری آغاز شده است.", bannerTone: "success" };
  }
  if (status === "awaiting_employer_payment") {
    const reconciling = agreement.paymentStatus === "requires_reconciliation";
    const pending = agreement.paymentStatus === "pending";
    return { label: "منتظر پرداخت کارفرما", tone: "warning", steps: ["done", "current", "upcoming", "upcoming", "upcoming"],
      banner: reconciling ? "پرداخت نیازمند بررسی است. تا مشخص شدن نتیجه، پرداخت مجدد انجام ندهید." : pending ? "پرداخت هنوز تأیید نشده است. برای تکمیل فرایند، ادامه پرداخت را انتخاب کنید." : "توافق تأیید شده است. برای شروع همکاری مبلغ توافق را پرداخت کنید.",
      bannerTone: reconciling ? "warning" : "info" };
  }
  const terminalLabels: Partial<Record<EmployerAgreement["status"], string>> = { job_seeker_rejected: "رد توسط کارجو", parent_rejected: "رد توسط والد", cancelled_by_employer: "لغو توسط کارفرما", expired: "منقضی شده", cancelled: "لغو شده" };
  if (terminalLabels[status]) return { label: terminalLabels[status]!, tone: "error", steps: ["failed", "upcoming", "upcoming", "upcoming", "upcoming"] };
  return metaFor(agreement.scenario);
}

export function EmployerAgreementDetail({ agreement, onPay, onCancel, payment = { mode: "mock", walletBalance: 4_200_000 }, cancelBusy = false, workflow, onWorkflowAction }: EmployerAgreementDetailProps) {
  const [editOpen, setEditOpen] = useState(false); const [earlyEdit,setEarlyEdit]=useState(false); const [cancelOpen, setCancelOpen] = useState(false); const [versionsOpen] = useState(agreement.scenario === "revision-history");
  const real = payment.mode === "checkout";
  const meta = useMemo(() => real ? actualMeta(agreement) : metaFor(agreement.scenario), [agreement, real]);
  const internship=workflow?.internship;
  const scheduled=workflow ? workflow.phase==="scheduled" : agreement.status==="scheduled";
  const working=workflow ? ["work","revision"].includes(workflow.phase) : agreement.status==="in_progress";
  const canPay = !internship && (real ? agreement.status === "awaiting_employer_payment" : paymentScenarios.includes(agreement.scenario) && agreement.scenario !== "payment-held");
  const canEdit = (!workflow || !["settlement","completed","cancelled","dispute"].includes(workflow.phase)) && ["awaiting_job_seeker_approval", "awaiting_parent_approval", "awaiting_employer_payment", "scheduled", "in_progress"].includes(agreement.status) && !["dispute-review", "dispute-split", "payout", "seeker-change-rejected"].includes(agreement.scenario);
  const canChat = (!workflow || !["cancelled"].includes(workflow.phase)) && ["awaiting_job_seeker_approval", "awaiting_parent_approval", "awaiting_employer_payment", "scheduled", "in_progress"].includes(agreement.status);
  const navigate = useNavigate();
  const showToast = useToastStore(state => state.showToast);
  const [changeRequest, setChangeRequest] = useState(() => readAgreementChangeRequest(agreement));
  const chatUrl = `/employer/chat?${new URLSearchParams({ contractId: agreement.id, adId: agreement.adId ?? "" })}`;
  const canCancel = real ? agreement.status === "awaiting_job_seeker_approval" : ["awaiting-jobseeker", "editing-terms", "cancel-dialog"].includes(agreement.scenario);
  // Persistent payment notices replace the banner, rather than duplicating it below.
  const banner = scheduled || working ? undefined : internship && ["unpaid","end"].includes(internship.mode) && workflow?.phase==="parent" ? "توافق کارآموزی در انتظار تأیید والد است." : internship && workflow?.phase==="payment" ? "شرایط کارآموزی تأیید شده است. کمک‌هزینه را طبق برنامه پرداخت کنید." : internship && workflow?.phase==="completed" && internship.mode==="unpaid" ? "دوره کارآموزی با موفقیت پایان یافت." : canPay && payment.notice ? payment.notice : meta.banner;
  const showStatusCard=canPay||canCancel||agreement.status==="awaiting_parent_approval"||(!scheduled&&!working&&!workflow&&!banner);
  const incoming=workflow?.incomingStart;
  const canEarly=scheduled && !!normalizeAdDeadline(agreement.startDate) && normalizeAdDeadline(agreement.startDate)>tehranDay();
  const requestEarly=()=>{setEarlyEdit(true);setEditOpen(true);};
  const bannerTone = canPay && payment.notice ? payment.noticeTone ?? "info" : meta.bannerTone;
  const noticeTone = bannerTone === "error" || bannerTone === "warning" || bannerTone === "success" ? bannerTone : "info";
  return <div dir="rtl" className="flex min-w-0 flex-col gap-5">
    <CollaborationStepper steps={meta.steps} labels={["توافق", internship?.mode==="unpaid"?"بدون کمک‌هزینه":internship?.mode==="end"?"برنامه پرداخت":"پرداخت", internship?"دوره کارآموزی":"انجام کار", "تحویل", internship?.mode==="unpaid"?"پایان دوره":"پایان کار و تسویه"]} />
    {banner && <Notice tone={noticeTone}>{banner}</Notice>}
    <AgreementDeadlineNotice agreement={agreement} flow={workflow}/>
    {canEarly&&<SectionCard title="تغییر تاریخ شروع" icon={<CalendarDays size={16}/>}><div className="flex flex-col gap-3 text-label leading-7"><div>در صورت توافق با کارجو، می‌توانید تاریخ شروع را جلو بیندازید. تاریخ فعلی تا تأیید تغییرات معتبر است.</div>{incoming&&!incoming.decision&&onWorkflowAction&&!agreement.requiresParentApproval&&!internship&&<Notice tone="info">کارجو پیشنهاد داده است همکاری از {formatJalaliDate(incoming.date)} آغاز شود.</Notice>}{incoming&&!incoming.decision&&onWorkflowAction&&!agreement.requiresParentApproval&&!internship?<div className="grid grid-cols-2 gap-2"><Button onClick={()=>onWorkflowAction({type:"decideStart",decision:"approve"})}>تأیید پیشنهاد</Button><Button variant="secondary" color="error" onClick={()=>onWorkflowAction({type:"decideStart",decision:"reject"})}>رد پیشنهاد</Button></div>:<Button fullWidth variant="secondary" onClick={requestEarly}>درخواست شروع زودتر</Button>}<Button variant="text" onClick={()=>navigate(chatUrl)}>گفت‌وگو با کارجو</Button></div></SectionCard>}
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_19rem]">
      <div className="flex min-w-0 flex-col gap-5">
        {showStatusCard && <SectionCard title={canPay ? real ? "پرداخت امن توافق" : "پرداخت امن از کیف پول" : "وضعیت توافق"} icon={canPay ? <ShieldCheck size={16} /> : <FileCheck2 size={16} />}>
          {canPay ? <AgreementPaymentPanel agreement={agreement} payment={payment} onPay={onPay} /> : <StatusPanel agreement={agreement} meta={meta} />}{!canPay && payment.error && <Notice tone="error" className="mt-3">{payment.error}</Notice>}
          {canCancel && <div className="mt-4"><Button variant="secondary" color="error" loading={cancelBusy} onClick={() => setCancelOpen(true)}>لغو همکاری</Button></div>}
        </SectionCard>}
        {internship&&workflow&&onWorkflowAction&&<InternshipPaymentPlan flow={workflow} dispatch={onWorkflowAction}/>}
        {(versionsOpen || (canEdit && agreement.status === "awaiting_job_seeker_approval")) && agreement.versions.length > 0 ? <AgreementVersionList agreement={agreement} /> : null}
        {workflow && onWorkflowAction ? <AgreementWorkflowPanel agreement={agreement} flow={workflow} dispatch={onWorkflowAction}/> : real && ["scheduled","in_progress"].includes(agreement.status) ? <RealWorkPanel agreement={agreement}/> : null}
      </div>
      <aside className="flex flex-col gap-5"><CollaborationPartyCard title="کارجو" name={agreement.applicantName} initial={agreement.applicantInitial} meta={agreement.applicantAge ? `${agreement.applicantRole} · ${agreement.applicantAge} ساله` : agreement.applicantRole || (["scheduled", "in_progress", "completed"].includes(agreement.status) ? "همکار پروژه" : "کارجوی منتخب")} onChat={canChat ? () => navigate(chatUrl) : undefined} /><AgreementTermsCard agreement={agreement} changeRequest={changeRequest} proposalDraft={real} internship={internship} onRequestChange={canEdit ? () => {setEarlyEdit(false);setEditOpen(true);} : undefined} /></aside>
    </div>
    {editOpen && canEdit && <AgreementChangeTermsDialog agreement={agreement} previous={changeRequest} earlyStart={earlyEdit} onClose={() => setEditOpen(false)} onSubmit={(terms, reason) => {
      setChangeRequest(saveAgreementChangeRequest(agreement, terms, reason));
      setEditOpen(false);
      showToast({ tone: "success", title: real ? "پیشنهاد تغییر ذخیره شد" : "درخواست تغییر شرایط ثبت شد" });
    }} />}
    <Dialog isOpen={cancelOpen} title="لغو همکاری" onClose={() => setCancelOpen(false)}><p className="text-label leading-7">با لغو توافق، کارجو دیگر نمی‌تواند آن را تأیید کند. آیا مطمئن هستید؟</p><div className="mt-5 flex gap-3"><Button variant="secondary" className="flex-1" onClick={() => setCancelOpen(false)}>انصراف</Button><Button color="error" className="flex-1" onClick={() => { setCancelOpen(false); onCancel(); }}>تأیید لغو</Button></div></Dialog>
  </div>;
}

function StatusPanel({ agreement, meta }: { agreement: EmployerAgreement; meta: PageMeta }) { return <div className="flex flex-col gap-3"><div className="flex items-center justify-between rounded-2xl border border-border-soft p-4"><div className="font-bold">{meta.label}</div></div>{agreement.requiresParentApproval && <div className="flex items-center justify-between rounded-2xl border border-border-soft p-4"><div><p className="font-bold">تأیید والد {agreement.parentName ? agreement.parentName : ""}</p><p className="mt-1 text-caption text-text-secondary">{agreement.scenario === "awaiting-parent" ? "در انتظار پاسخ والد" : ["awaiting_employer_payment", "scheduled", "in_progress", "completed"].includes(agreement.status) ? "تأیید والد انجام شده است" : agreement.status === "parent_rejected" ? "والد توافق را رد کرده است" : "پس از تأیید کارجو بررسی می‌شود"}</p></div><StatusChip tone={agreement.scenario === "awaiting-parent" ? "warning" : ["awaiting_employer_payment", "scheduled", "in_progress", "completed"].includes(agreement.status) ? "success" : agreement.status === "parent_rejected" ? "error" : "neutral"}>{agreement.scenario === "awaiting-parent" ? "در انتظار" : ["awaiting_employer_payment", "scheduled", "in_progress", "completed"].includes(agreement.status) ? "تأیید شده" : agreement.status === "parent_rejected" ? "رد شده" : "نیازمند تأیید"}</StatusChip></div>}</div>; }
