import { useState } from "react";
import { ArrowLeft, ArrowRight, Layers } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { decodePlan, hasDeliveryPlan } from "./deliveryPlan";
import { formatJalaliDate } from "@/utils/formatToman";
import "./agreementStudio.css";

/** The legacy internship API exposes the agreed plan but not individual execution state.
 * Render a read-only navigator and never infer milestone approvals from delivery attempts. */
export function ExecutionStagePlan({value, deadline}: {value:string;deadline?:string}) {
 const stages=hasDeliveryPlan(value)?decodePlan(value):[];
 const [selected,setSelected]=useState(0);
 const reduced=useReducedMotion();
 if(!stages.length)return <section className="ag-panel space-y-3"><div className="ag-heading"><Layers/><h2>برنامه دوره</h2></div><p className="whitespace-pre-wrap break-words">{value||"خروجی مرحله‌ای برای این قرارداد ثبت نشده است."}</p>{deadline&&<p className="text-caption">مهلت نهایی: {formatJalaliDate(deadline)}</p>}</section>;
 const index=Math.min(selected,stages.length-1), stage=stages[index];
 return <section className="space-y-3" aria-label="برنامه مراحل کارآموزی">
   <div className="ag-heading"><Layers/><div><h2>برنامه تحویل نسخه‌ها</h2><p>مراحل ثبت‌شده در قرارداد</p></div></div>
   <div className="ag-version-nav"><div className="ag-nav-top"><span>نسخه انتخاب‌شده</span><strong>{(index+1).toLocaleString("fa-IR")} از {stages.length.toLocaleString("fa-IR")}</strong></div><div className="ag-carousel">
    <button type="button" aria-label="نسخه قبلی" className="ag-nav-arrow" disabled={index===0} onClick={()=>setSelected(index-1)}><ArrowRight size={20}/></button>
    <div className="ag-nav-track"><div className="ag-nav-line" aria-hidden="true"/>{[index-1,index,index+1].map((n,slot)=>stages[n]?<motion.button layout={reduced?false:"position"} type="button" key={n} className={"ag-nav-node"+(n===index?" active":"")} aria-pressed={n===index} onClick={()=>setSelected(n)}><span className="ag-nav-circle">{(n+1).toLocaleString("fa-IR")}</span><span className="ag-nav-label">نسخه {(n+1).toLocaleString("fa-IR")}</span></motion.button>:<span key={"empty"+slot} className="ag-carousel-empty"/>)}</div>
    <button type="button" aria-label="نسخه بعدی" className="ag-nav-arrow" disabled={index===stages.length-1} onClick={()=>setSelected(index+1)}><ArrowLeft size={20}/></button>
   </div><div className="ag-nav-caption">{stage.title}</div></div>
   <motion.div key={index} initial={reduced?false:{opacity:0,y:5}} animate={{opacity:1,y:0}} className="ag-panel ag-delivery space-y-2"><h3 className="font-bold">{stage.title}</h3><p className="whitespace-pre-wrap break-words">{stage.output}</p>{stage.criteria&&<p className="whitespace-pre-wrap break-words">معیار تأیید: {stage.criteria}</p>}<p>مهلت: {formatJalaliDate(stage.deadline)}</p>{stage.percent>0&&<p>سهم مبلغ کل: {stage.percent.toLocaleString("fa-IR")}٪</p>}<p className="text-caption text-text-secondary">نمای برنامه قرارداد؛ تحویل و تأیید هر نسخه به API مرحله‌ای نیاز دارد. عملیات فعلی مربوط به کل قرارداد است.</p></motion.div>
 </section>;
}
