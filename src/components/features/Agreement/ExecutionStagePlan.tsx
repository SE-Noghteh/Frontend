import { resolveInternshipProgress } from "@/utils/internshipProgress";
import type { InternshipProgress, ServerDelivery } from "@/services/Employer/agreementWorkflowApi";
import { useState } from "react";
import { deliveryStageSelection, deliveriesForStage } from "@/utils/deliveryStageSelection";
import { ArrowLeft, ArrowRight, Check, Clock, Layers } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { decodePlan, hasDeliveryPlan } from "./deliveryPlan";
import { contractRow } from "./ContractNegotiationUI";
import { formatJalaliDate, formatToman } from "@/utils/formatToman";
import "./agreementStudio.css";

const number = (value: number) => value.toLocaleString("fa-IR");

export function internshipVersionCount(value: string) {
  return hasDeliveryPlan(value) ? decodePlan(value).length : 1;
}

export function ExecutionStagePlan({ value, deadline, amount, completed, progress, decision, hasDelivery, deliveries, selectedIndex, onSelectStage }: {
  value: string;
  deadline?: string;
  amount?: number;
  completed: boolean;
  progress?: InternshipProgress;
  decision?: string | null;
  hasDelivery?: boolean;
  deliveries?: readonly ServerDelivery[];
  selectedIndex?: number;
  onSelectStage?: (index: number) => void;
}) {
  const stages = hasDeliveryPlan(value) ? decodePlan(value) : [
    { title: "تحویل نهایی", output: value, criteria: "", deadline, percent: 100 },
  ];
  const [selected, setSelected] = useState<number>();
  const reduced = useReducedMotion();
  const current = progress?.stages?.findIndex(stage => stage.stage_id === progress.current_stage_id) ?? -1;
  const index = Math.min(onSelectStage ? deliveryStageSelection(value, progress, selectedIndex).index : selected ?? Math.max(current, 0), stages.length - 1);
  const select = onSelectStage ?? setSelected;
  const stageDeliveries = deliveries ? deliveriesForStage(deliveries, deliveryStageSelection(value, progress, index)) : undefined;
  const stage = stages[index];
  const approvedCount = resolveInternshipProgress(stages.length, completed, progress, deliveries).approved ?? (stages.length === 1 && decision === "approve" ? 1 : undefined);
  const isApproved = (n: number) => completed || (progress?.stages?.[n]?.status ? progress.stages[n].status === "approved" : n < (approvedCount ?? 0));
  const stageStatus = progress?.stages?.[index]?.status;
  const approved = isApproved(index);
  const correction = stageStatus === "revision_requested" || ((index === current || stages.length === 1) && ["request_revision", "request_correction", "revision_requested"].includes(decision ?? ""));
  const awaitingReview = stageStatus === "awaiting_review" || (!stageStatus && stages.length === 1 && hasDelivery);
  const status = approved ? "تأیید شده" : correction ? "نیازمند اصلاح" : awaitingReview ? "در انتظار بررسی" : stageStatus === "locked" ? "قفل شده" : "در انتظار تحویل";

  return <section className="ag-active-deliveries" aria-label="انجام و تحویل نسخه‌ها">
    <div className="ag-heading"><Layers/><div><h2>انجام و تحویل نسخه‌ها</h2><p>{approvedCount === undefined ? "—" : number(approvedCount)} از {number(stages.length)} نسخه تأیید شده</p></div></div>
    <div className="ag-version-nav">
      <div className="ag-nav-top"><span>مسیر تحویل پروژه</span><strong>{number(index + 1)} از {number(stages.length)}</strong></div>
      <div className="ag-carousel">
        <button type="button" aria-label="نسخه قبلی" className="ag-nav-arrow" disabled={index === 0} onClick={() => select(index - 1)}><ArrowRight size={20}/></button>
        <div className="ag-nav-track">
          <div className="ag-nav-line" aria-hidden="true"/>
          {[index - 1, index, index + 1].map((n, slot) => stages[n] ? (
            <motion.button layout={reduced ? false : "position"} type="button" key={n} className={n === index ? "ag-nav-node active" : "ag-nav-node"} aria-current={n === index ? "step" : undefined} onClick={() => select(n)}>
              <span className="ag-nav-circle">{isApproved(n) && n !== index ? <Check size={19}/> : number(n + 1)}</span>
              <span className="ag-nav-label">نسخه {number(n + 1)}</span>
              <small>{isApproved(n) ? "تأیید شده" : n === index ? "در جریان" : "قابل مشاهده"}</small>
            </motion.button>
          ) : <span key={`empty-${slot}`} className="ag-carousel-empty"/>)}
        </div>
        <button type="button" aria-label="نسخه بعدی" className="ag-nav-arrow" disabled={index === stages.length - 1} onClick={() => select(index + 1)}><ArrowLeft size={20}/></button>
      </div>
      <div className="ag-nav-caption">{stage.title}</div>
    </div>
    <motion.div key={index} initial={reduced ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} className="ag-panel ag-delivery">
      <div className="ag-delivery-heading">
        <div><small>نسخه {number(index + 1)}</small><h3>{stage.title}</h3></div>
        <span className={`ag-delivery-status ${approved ? "approved" : correction ? "correction" : "pending"}`}>{approved ? <Check size={15}/> : <Clock size={15}/>} {status}</span>
      </div>
      <dl className="ag-delivery-facts">
        {contractRow("خروجی مورد انتظار", stage.output || "—")}
        {contractRow("معیار تأیید", stage.criteria || "—")}
        {contractRow("مهلت تحویل", formatJalaliDate(progress?.stages?.[index]?.effective_deadline || stage.deadline || deadline || ""))}
        {stage.percent > 0 && contractRow("سهم پرداخت", number(stage.percent) + "٪")}
        {!!amount && stage.percent > 0 && contractRow("مبلغ این نسخه", formatToman(Math.round(amount * stage.percent / 100)))}
      </dl>
      {(stageDeliveries ? stageDeliveries.length === 0 : (stages.length === 1 || index === current) && hasDelivery === false) && !approved && <p>هنوز خروجی این نسخه ثبت نشده است.</p>}
    </motion.div>
  </section>;
}
