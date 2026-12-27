import { useState } from "react";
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

export function ExecutionStagePlan({ value, deadline, amount, completed, decision, hasDelivery }: {
  value: string;
  deadline?: string;
  amount?: number;
  completed: boolean;
  decision?: string | null;
  hasDelivery?: boolean;
}) {
  const stages = hasDeliveryPlan(value) ? decodePlan(value) : [
    { title: "تحویل نهایی", output: value, criteria: "", deadline, percent: 100 },
  ];
  const [selected, setSelected] = useState(0);
  const reduced = useReducedMotion();
  const index = Math.min(selected, stages.length - 1);
  const stage = stages[index];
  // The internship API exposes a final delivery decision, with no per-version decisions.
  const approved = completed || (stages.length === 1 && decision === "approve");
  const correction = stages.length === 1 && ["request_revision", "request_correction"].includes(decision ?? "");
  const status = approved ? "تأیید شده" : correction ? "نیازمند اصلاح" : stages.length === 1 && hasDelivery ? "در انتظار بررسی" : "در انتظار تحویل";

  return <section className="ag-active-deliveries" aria-label="انجام و تحویل نسخه‌ها">
    <div className="ag-heading"><Layers/><div><h2>انجام و تحویل نسخه‌ها</h2><p>{number(approved ? stages.length : 0)} از {number(stages.length)} نسخه تأیید شده</p></div></div>
    <div className="ag-version-nav">
      <div className="ag-nav-top"><span>مسیر تحویل پروژه</span><strong>{number(index + 1)} از {number(stages.length)}</strong></div>
      <div className="ag-carousel">
        <button type="button" aria-label="نسخه قبلی" className="ag-nav-arrow" disabled={index === 0} onClick={() => setSelected(index - 1)}><ArrowRight size={20}/></button>
        <div className="ag-nav-track">
          <div className="ag-nav-line" aria-hidden="true"/>
          {[index - 1, index, index + 1].map((n, slot) => stages[n] ? (
            <motion.button layout={reduced ? false : "position"} type="button" key={n} className={n === index ? "ag-nav-node active" : "ag-nav-node"} aria-current={n === index ? "step" : undefined} onClick={() => setSelected(n)}>
              <span className="ag-nav-circle">{approved && n !== index ? <Check size={19}/> : number(n + 1)}</span>
              <span className="ag-nav-label">نسخه {number(n + 1)}</span>
              <small>{approved ? "تأیید شده" : n === index ? "در جریان" : "قابل مشاهده"}</small>
            </motion.button>
          ) : <span key={`empty-${slot}`} className="ag-carousel-empty"/>)}
        </div>
        <button type="button" aria-label="نسخه بعدی" className="ag-nav-arrow" disabled={index === stages.length - 1} onClick={() => setSelected(index + 1)}><ArrowLeft size={20}/></button>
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
        {contractRow("مهلت تحویل", formatJalaliDate(stage.deadline || deadline || ""))}
        {contractRow("سهم پرداخت", number(stage.percent) + "٪")}
        {contractRow("مبلغ این نسخه", amount === undefined ? "—" : formatToman(Math.round(amount * stage.percent / 100)))}
      </dl>
      {stages.length === 1 && hasDelivery === false && !approved && <p>هنوز خروجی این نسخه ثبت نشده است.</p>}
    </motion.div>
  </section>;
}
