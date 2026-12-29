import { useQuery } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { AgreementNegotiationStepper } from "@/components/features/Agreement/AgreementNegotiationStepper";
import { CollaborationProgress } from "@/components/features/Agreement/CollaborationSummaryCards";
import { ContractAmount, ContractDeliveryDetails, ContractFacts, ContractNotice, ContractSummary, ContractTermsOverview, FinalContractDocument, contractRow } from "@/components/features/Agreement/ContractNegotiationUI";
import { ContractDeliveryCards } from "@/components/features/Agreement/ContractFinalCards";
import { ExecutionHero } from "@/components/features/Agreement/ExecutionHero";
import { ExecutionStagePlan } from "@/components/features/Agreement/ExecutionStagePlan";
import { InternshipAgreementHero } from "@/components/features/Agreement/InternshipAgreementHero";
import { InternshipContractSummary } from "@/components/features/Agreement/InternshipContractSummary";
import { InternshipContractVersions } from "@/components/features/Agreement/InternshipContractVersions";
import { decodePlan, encodePlan, generalOutput, hasDeliveryPlan } from "@/components/features/Agreement/deliveryPlan";
import { CollaborationStepper, type CollaborationStepState } from "@/components/features/Collaboration/CollaborationStepper";
import { getWork, workKey, workNegotiating } from "@/services/Collaboration/workApi";
import { isUnpaidParentInternship, type ParentAgreement } from "@/services/Parent/dashboardApi";
import { internshipAtStart, internshipUsesAgreement, unpaidInternshipStartLabel, unpaidInternshipSteps } from "@/features/internship/workspaceRoute";
import { serverLabel } from "@/services/Seeker/seekerAgreementView";
import { formatJalaliDate, formatToman } from "@/utils/formatToman";
import { internshipProgressPercent, workProgressPercent } from "@/utils/collaborationProgress";

const back = "/parent/dashboard?tab=collabs";
const money = (value?: number) => value === undefined ? "—" : formatToman(value);
const date = (value?: string) => formatJalaliDate(value ?? "");

export function ParentAgreementStudio({ agreement, child, statusLabel, children, finished }: {
  agreement: ParentAgreement;
  child: string;
  statusLabel: string;
  children?: ReactNode;
  finished: boolean;
}) {
  const internship = agreement.opportunity_type === "internship";
  const unpaidInternship = isUnpaidParentInternship(agreement);
  const { data: work } = useQuery({
    queryKey: [...workKey("parent", "agreements"), agreement.id],
    queryFn: () => getWork("parent", "agreements", agreement.id),
    enabled: agreement.opportunity_type === "work",
    retry: false,
    refetchInterval: 10000,
  });
  const status = agreement.status;
  const negotiating = internship ? internshipUsesAgreement(status, unpaidInternship) : workNegotiating(status);
  const waitingParent = status === "awaiting_parent_approval";
  const finalContract = waitingParent || status === "awaiting_signatures" || status === "awaiting_work_final_approval";
  const failed = ["cancelled", "cancelled_by_employer", "cancelled_by_job_seeker", "job_seeker_rejected", "parent_rejected", "expired"].includes(status);
  const contractVersions = agreement.workflow?.versions ?? [];
  const activeVersion = contractVersions.find(item => item.id === agreement.active_version_id);
  const signedVersion = contractVersions.filter(item => item.signed_at)
    .sort((a, b) => Date.parse(b.signed_at!) - Date.parse(a.signed_at!))[0];
  const version = activeVersion ?? signedVersion;
  const terms = version?.terms ?? signedVersion?.terms ?? agreement.terms;
  const snapshot = version?.internship_snapshot?.internship ?? signedVersion?.internship_snapshot?.internship;
  const deadline = work?.terms?.delivery_deadline ?? terms?.delivery_deadline ?? agreement.delivery_deadline ?? agreement.ends_at;
  const start = work?.terms?.start_date ?? terms?.start_date ?? snapshot?.start_date ?? terms?.internship?.start_date ?? agreement.starts_at;
  const amount = agreement.amount_toman ?? work?.terms?.amount_toman ?? terms?.amount_toman;
  const mode = agreement.payment_mode ?? terms?.payment_mode ?? snapshot?.payment_mode;
  const paid = mode !== "unpaid" && (amount ?? 0) > 0;
  const workVersions = work?.delivery_plan?.versions;
  const output = snapshot?.learning_outcomes ?? terms?.internship?.learning_outcomes ?? work?.expected_output ?? "";
  const plan = internship && snapshot?.stages?.length && snapshot.delivery_mode !== "final_only"
    ? encodePlan(snapshot.stages.map(stage => ({
      stageId: stage.id, title: stage.title, output: stage.expected_output, criteria: stage.acceptance_criteria ?? "",
      deadline: stage.deadline, percent: stage.payment_percent ?? 0,
    })), output)
    : workVersions?.length
      ? encodePlan(workVersions.map(stage => ({
        title: stage.title, output: stage.description, criteria: stage.acceptance_criteria ?? "",
        deadline: stage.delivery_date, percent: stage.payment_percent ?? 0,
      })), output)
      : terms?.deliverables?.join("\n") || signedVersion?.terms?.deliverables?.join("\n") || output;
  const deliveries = agreement.workflow?.deliveries ?? [];
  const latest = [...deliveries].sort((a, b) => b.id - a.id)[0];
  const progress = agreement.workflow?.internship_progress;
  const percent = internship ? internshipProgressPercent(plan, finished, progress, agreement.workflow?.deliveries)
    : workVersions?.length ? workProgressPercent(workVersions, finished, work?.deliveries) : finished ? 100 : undefined;
  const workStarted = status === "in_progress";
  const unpaidStarting = unpaidInternship && !negotiating && internshipAtStart(status);
  const steps: CollaborationStepState[] = unpaidInternship ? unpaidInternshipSteps(status, percent === 100)
    : failed ? ["failed", "upcoming", "upcoming"] : finished || status === "completed" ? ["done", "done", "current"]
    : workStarted || status === "scheduled" ? ["done", "current", "upcoming"] : ["current", "upcoming", "upcoming"];
  const facts = <ContractFacts>
    {contractRow("مبلغ کل", money(amount))}
    {contractRow("شروع", date(start))}
    {contractRow("پایان", date(deadline))}
    {contractRow("شیوه پرداخت", work?.terms?.release_mode === "per_version" ? "به ازای تأیید هر نسخه"
      : work?.terms?.release_mode === "end" ? "پایان همکاری" : mode ? serverLabel(mode) : "—")}
    {contractRow("تأیید والد", waitingParent ? "در انتظار" : agreement.requires_parent_approval === true ? "الزامی"
      : agreement.requires_parent_approval === false ? "نیاز ندارد" : "—")}
  </ContractFacts>;
  const schedule = agreement.payment_schedule;

  return <div dir="rtl" className={`ag-studio ag-employer ${negotiating ? "ag-negotiation" : "ag-workspace"}`}>
    {negotiating
      ? <InternshipAgreementHero role="parent" back={back} title={agreement.title} internship={internship}/>
      : <ExecutionHero role="parent" back={back} title={agreement.title} internship={internship}/>}
    {negotiating
      ? <AgreementNegotiationStepper internship={internship} stage={finalContract ? 1 : 0}
        parentStage={waitingParent ? "waiting" : undefined}/>
      : <CollaborationStepper steps={steps} labels={internship
        ? [paid ? "تأمین کمک‌هزینه" : "شروع کارآموزی", "انجام و تحویل نسخه‌ها", "پایان دوره و گواهی"]
        : ["تأمین مبلغ همکاری", "انجام و تحویل نسخه‌ها", "اتمام و تسویه حساب"]}/>}
    <ContractNotice title={unpaidStarting ? unpaidInternshipStartLabel(status) : statusLabel}>{agreement.reason}</ContractNotice>
    <div className="ag-layout">
      <div className="ag-content">
        {children}
        {finalContract ? <FinalContractDocument heading={internship ? "قرارداد نهایی کارآموزی" : "قرارداد نهایی کاری"} title={version?.title ?? agreement.title}>
          {facts}
          {(terms?.description || agreement.description) && <p className="whitespace-pre-wrap break-words">{terms?.description ?? agreement.description}</p>}
          <ContractDeliveryDetails outputLabel={internship ? "اهداف یادگیری" : "خروجی کلی"}
            output={generalOutput(plan)} format={snapshot?.delivery_format ?? work?.delivery_format}/>
          {hasDeliveryPlan(plan) && <ContractDeliveryCards items={decodePlan(plan).map((stage, index) => ({
            id: stage.stageId ?? String(index), title: stage.title, output: stage.output, criteria: stage.criteria,
            deadline: date(stage.deadline), percent: paid ? stage.percent : undefined,
          }))}/>}
          {snapshot?.responsibilities && <p className="whitespace-pre-wrap break-words"><b>مسئولیت‌های کارآموز:</b> {snapshot.responsibilities}</p>}
        </FinalContractDocument> : negotiating ? <>
          <div className="ag-heading"><ShieldCheck/><div><h2>{internship ? "شرایط اصلی کارآموزی" : "شرایط اصلی پروژه"}</h2></div></div>
          <div className="ag-panel">
            <ContractTermsOverview amount={money(amount)}>{facts}</ContractTermsOverview>
            <ContractDeliveryDetails outputLabel={internship ? "اهداف یادگیری" : "خروجی کلی"}
              output={generalOutput(plan)} format={snapshot?.delivery_format ?? work?.delivery_format}/>
            {(terms?.description || agreement.description) && <p className="mt-4 whitespace-pre-wrap break-words">{terms?.description ?? agreement.description}</p>}
          </div>
          <InternshipContractVersions value={plan} paid={paid} internship={internship}/>
        </> : <>
          {plan && (workStarted || finished || (unpaidInternship && status === "scheduled")) && <ExecutionStagePlan value={plan} deadline={deadline}
            amount={paid ? amount : undefined} completed={finished} progress={progress} deliveries={internship ? deliveries : undefined}
            decision={internship ? latest?.decision ?? agreement.delivery_status : undefined}
            hasDelivery={internship && agreement.workflow?.deliveries ? deliveries.length > 0 : undefined}
            unknownProgress={!finished && !progress && (hasDeliveryPlan(plan) || !latest)}/>}
          {latest && <section className="ag-panel ag-delivery">
            <div className="ag-delivery-heading"><h3>آخرین تحویل ثبت‌شده</h3></div>
            <p className="whitespace-pre-wrap break-words">{latest.description || "—"}</p>
            {latest.created_at && <p className="text-caption text-text-secondary">{date(latest.created_at)}</p>}
          </section>}
          {deliveries.length > 1 && <details className="ag-management-card">
            <summary>تاریخچهٔ تحویل‌ها</summary>
            <div className="ag-management-form">
              {deliveries.filter(delivery => delivery.id !== latest?.id).map(delivery => <article key={delivery.id} className="ag-panel">
                <p className="whitespace-pre-wrap break-words">{delivery.description || "—"}</p>
                <p className="text-caption text-text-secondary">{date(delivery.created_at)}</p>
              </article>)}
            </div>
          </details>}
        </>}
        {!unpaidInternship && !!agreement.workflow?.change_requests?.length && <details className="ag-management-card">
          <summary>تاریخچهٔ تغییر شرایط</summary>
          <div className="ag-management-form">
            {agreement.workflow.change_requests.map(change => <article key={change.id} className="ag-panel">
              <p className="whitespace-pre-wrap break-words">{change.reason || "تغییر شرایط قرارداد"}</p>
              <p className="text-caption text-text-secondary">{serverLabel(change.status)}</p>
            </article>)}
          </div>
        </details>}
      </div>
      <aside className="ag-summary">
        {negotiating ? <ContractSummary amount={money(amount)}>{facts}<p className="text-label">{child}</p></ContractSummary> : <>
          <div className="ag-summary-top"><ShieldCheck size={23}/> خلاصه همکاری</div>
          {!unpaidInternship && <ContractAmount amount={money(amount)}/>}
          <span className="ag-status-pill">{statusLabel}</span>
          <dl>{contractRow("فرزند", child)}{contractRow("شروع همکاری", date(start))}{contractRow("مهلت نهایی", date(deadline))}</dl>
          {!unpaidInternship && plan && <InternshipContractSummary value={plan} paid={paid} internship={internship}>{facts}</InternshipContractSummary>}
          {!unpaidStarting && plan && <CollaborationProgress percent={percent}/>}
          {!unpaidInternship && schedule && <ContractFacts>
            {contractRow("مبلغ تأمین‌شده", money(schedule.funded_toman))}
            {contractRow("مبلغ تسویه‌شده", money(schedule.paid_out_toman))}
          </ContractFacts>}
        </>}
      </aside>
    </div>
  </div>;
}
