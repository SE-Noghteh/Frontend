import { useId, useRef, useState } from "react";
import { FileText, PenLine, ShieldCheck } from "lucide-react";
import { ContractApprovalCards, ContractDeliveryCards } from "./ContractFinalCards";
import { decodePlan, generalOutput, hasDeliveryPlan } from "./deliveryPlan";
import type { EmployerAgreement } from "@/types/Agreement/agreement";
import { requestForRole } from "@/services/Collaboration/workApi";
import { formatJalaliDate, formatToman } from "@/utils/formatToman";
import { serverLabel } from "@/services/Seeker/seekerAgreementView";

interface Props {
  agreement: EmployerAgreement;
  role: "seeker" | "employer";
  onRefresh: () => Promise<unknown>;
}

export function InternshipSignaturePanel({ agreement, role, onRefresh }: Props) {
  const titleId = useId();
  const versionId = agreement.activeVersionId;
  const version = agreement.serverWorkflow?.versions?.find(item => item.id === versionId);
  const terms = version?.terms ?? agreement.serverTerms;
  const internship = version?.internship_snapshot?.internship;
  const plan = agreement.deliverables;
  const versioned = hasDeliveryPlan(plan);
  const total = terms?.amount_toman ?? agreement.amount;
  const paid = (terms?.payment_mode ?? agreement.paymentMode) !== "unpaid" && total > 0;
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const signedBy = (roles: string[]) => Boolean(version?.signed_at || version?.approvals?.some(approval =>
    roles.includes(approval.role ?? "") && ["sign", "signed", "signature"].includes(approval.decision ?? ""),
  ));
  const employerSigned = signedBy(["employer", "individual_employer", "legal_employer"]) || (role === "employer" && submitted);
  const seekerSigned = signedBy(["job_seeker"]) || (role === "seeker" && submitted);
  const signed = role === "employer" ? employerSigned : seekerSigned;
  const canSign = agreement.status === "awaiting_signatures" && Boolean(versionId && terms) && !signed;
  const date = (value?: string) => value ? formatJalaliDate(value) : "—";

  async function sign() {
    if (lock.current || !accepted || !canSign || !versionId) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await requestForRole(role, `/contracts/${agreement.id}/internship-signature`, {
        method: "PUT",
        body: JSON.stringify({ version_id: versionId }),
      });
      setSubmitted(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "امضای قرارداد ثبت نشد.");
    } finally {
      await onRefresh().catch(() => undefined);
      lock.current = false;
      setBusy(false);
    }
  }

  return <>
    <div className="ag-heading"><FileText/><div><h2 id={titleId}>قرارداد نهایی کارآموزی</h2><p>پیش از امضا، متن و برنامه تحویل قرارداد را بررسی کنید.</p></div></div>
    <section className="ag-panel ag-contract" aria-labelledby={titleId}>
      <div className="ag-contract-body">
        <div className="ag-contract-top"><ShieldCheck size={28}/><h3>{version?.title ?? agreement.title}</h3></div>
        <dl className="ag-contract-facts">
          {paid && <div><dt>کل کمک‌هزینه</dt><dd>{formatToman(total)}</dd></div>}
          <div><dt>شروع دوره</dt><dd>{date(terms?.start_date ?? agreement.startDate)}</dd></div>
          <div><dt>مهلت نهایی</dt><dd>{date(terms?.delivery_deadline ?? agreement.deliveryDate)}</dd></div>
          {paid && <div><dt>آزادسازی وجه</dt><dd>{serverLabel(terms?.payment_mode ?? agreement.paymentMode)}</dd></div>}
          {internship?.hours_per_week && <div><dt>ساعت کار در هفته</dt><dd>{internship.hours_per_week.toLocaleString("fa-IR")}</dd></div>}
        </dl>
        {terms?.description && <p className="whitespace-pre-wrap break-words">{terms.description}</p>}
        {versioned && generalOutput(plan) && <p className="whitespace-pre-wrap break-words"><b>اهداف یادگیری:</b> {generalOutput(plan)}</p>}
        <ContractDeliveryCards versioned={versioned} items={versioned ? decodePlan(plan).map((stage, index) => ({
          id: stage.stageId ?? String(index), title: stage.title, output: stage.output, criteria: stage.criteria,
          deadline: date(stage.deadline), percent: paid ? stage.percent : undefined,
          amount: paid ? formatToman(Math.round(total * stage.percent / 100)) : undefined,
        })) : [{ id: "final", title: "تحویل نهایی", output: plan, deadline: date(terms?.delivery_deadline ?? agreement.deliveryDate) }]} />
        {internship?.responsibilities && <p className="whitespace-pre-wrap break-words"><b>مسئولیت‌های کارآموز:</b> {internship.responsibilities}</p>}
        {internship?.onsite && <dl className="ag-contract-facts">
          <div><dt>محل حضور</dt><dd>{internship.onsite.address}</dd></div>
          <div><dt>سرپرست دوره</dt><dd>{internship.onsite.supervisor_name}</dd></div>
          <div><dt>ساعات حضور</dt><dd>{internship.onsite.attendance_hours}</dd></div>
        </dl>}
        <ContractApprovalCards employer={employerSigned} seeker={seekerSigned}/>
      </div>
    </section>
    <div className="ag-action-dock">
      {agreement.status === "awaiting_parent_approval" ? <p>امضا پس از تأیید والد فعال می‌شود.</p> : <>
        <label className="ag-check">
          <input type="checkbox" checked={accepted || signed} disabled={!canSign || busy} onChange={event => setAccepted(event.target.checked)}/>
          متن قرارداد و تعهدات را مطالعه کردم و می‌پذیرم.
        </label>
        <button type="button" className="ag-btn" disabled={!canSign || !accepted || busy} onClick={() => void sign()}>
          {signed ? "امضای شما ثبت شد" : busy ? "در حال ثبت امضا…" : "امضا و تأیید نهایی"} <PenLine size={17}/>
        </button>
      </>}
      {error && <p role="alert" className="ag-error">{error}</p>}
    </div>
  </>;
}
