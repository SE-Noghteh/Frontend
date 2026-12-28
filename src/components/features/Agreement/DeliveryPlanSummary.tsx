import { Layers, PackageCheck } from "lucide-react";
import { decodePlan, generalOutput, hasDeliveryPlan } from "./deliveryPlan";
import { formatJalaliDate } from "@/utils/formatToman";

function SummaryRow({label,value}:{label:string;value:string}) {
  return <div className="grid min-w-0 grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-2 py-0.5 text-caption sm:text-label">
    <dt className="min-w-0 break-words text-text-secondary">{label}</dt>
    <dd className="min-w-0 whitespace-pre-wrap break-words text-start font-medium leading-relaxed text-text-primary">{value || "—"}</dd>
  </div>;
}
export function DeliveryPlanSummary({value,format,internship=false,showShares=true, compact=false}:{value?:string;format?:string;internship?:boolean;showShares?:boolean;compact?:boolean}) {
  const text=value??"", enabled=hasDeliveryPlan(text), items=enabled?decodePlan(text):[];
  const general=generalOutput(text);
  return <div dir="rtl" className="flex min-w-0 flex-col gap-2">
    <div className="flex items-center gap-2 text-label font-bold text-blue">{enabled?<Layers size={17}/>:<PackageCheck size={17}/>} {enabled?"دارای نسخه‌بندی":"بدون نسخه‌بندی"}{enabled&&<span className="rounded-md bg-ocean-8 px-2 py-0.5 text-caption">{items.length.toLocaleString("fa-IR")} نسخه</span>}</div>
    {(!enabled || general) && <dl><SummaryRow label={internship?"اهداف یادگیری":"خروجی کلی پروژه"} value={general}/></dl>}
    {enabled && <div className={`grid min-w-0 items-start gap-3 ${compact ? "" : "sm:grid-cols-2"}`}>{items.map((m,i)=><article key={m.stageId ?? i} className="min-w-0 rounded-lg border border-border-soft bg-background-page p-2.5">
      <header className="mb-1.5 flex flex-wrap items-center gap-2 border-b border-border-soft pb-1.5 text-caption"><span className={`rounded-md px-2 py-0.5 font-bold ${compact ? "bg-[var(--ag-soft)] text-[var(--ag-accent)]" : "bg-ocean-8 text-blue"}`}>نسخه {(i+1).toLocaleString("fa-IR")}</span>{!compact && <strong className="min-w-0 flex-1 break-words">{m.title}</strong>}{showShares&&(!internship||m.percent>0)&&<span className="font-bold text-blue">{m.percent.toLocaleString("fa-IR")}٪ {internship?"کمک‌هزینه":"بودجه"}</span>}</header>
      {compact && <h4 className="mb-2 break-words text-label font-bold">{m.title}</h4>}
      <dl className="grid gap-1"><SummaryRow label={compact ? "خروجی مورد انتظار" : "انتظار کارفرما از خروجی"} value={m.output}/><SummaryRow label="معیار تأیید" value={m.criteria}/><SummaryRow label="مهلت تحویل" value={formatJalaliDate(m.deadline)}/></dl>
    </article>)}</div>}
    {format&&<dl><SummaryRow label="فرمت تحویل" value={format}/></dl>}
  </div>;
}
