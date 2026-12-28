import { CalendarDays, CheckCircle2, Clock, Layers, Wallet } from "lucide-react";
import "./agreementStudio.css";

type DeliveryItem = { id: string; title: string; output: string; criteria?: string; deadline: string; percent?: number; amount?: string };
const fa = (n: number) => n.toLocaleString("fa-IR");
export function ContractDeliveryCards({items, versioned = true}: {items: DeliveryItem[]; versioned?: boolean}) {
  const shares = items.length > 0 && items.every(item => typeof item.percent === "number" && Number.isFinite(item.percent));
  const total = items.reduce((sum, item) => sum + (item.percent ?? 0), 0);
  return <section className="ag-final-deliveries" dir="rtl">
    <header className="ag-final-heading"><Layers size={19}/><h4>{versioned ? "برنامه تحویل مورد توافق" : "خروجی نهایی"}</h4>{versioned && <small>{fa(items.length)} نسخه</small>}</header>
    {!items.length && <p>برنامه تحویل ثبت نشده است.</p>}
    <div className="ag-final-track">{items.map((item, index) => <div className="ag-final-track-row" key={item.id}>
      {versioned && <div className="ag-final-marker"><span>{fa(index + 1)}</span>{index < items.length - 1 && <i/>}</div>}
      <article className="ag-final-version">
        <header><span>{versioned ? `نسخه ${fa(index + 1)}` : "تحویل نهایی"}</span></header>
        <dl className="ag-final-fields"><div><dt>عنوان {versioned ? "نسخه" : "خروجی"}</dt><dd>{item.title || "—"}</dd></div><div><dt>خروجی مورد انتظار</dt><dd>{item.output || "—"}</dd></div><div><dt>معیار تأیید</dt><dd>{item.criteria || "—"}</dd></div></dl>
        <div className="ag-final-metrics"><div><span><CalendarDays size={16}/> مهلت تحویل</span><strong>{item.deadline || "—"}</strong></div>{(item.percent !== undefined || item.amount !== undefined) && <div><span><Wallet size={16}/> سهم از مبلغ قرارداد</span>{item.percent !== undefined && <strong>{fa(item.percent)}٪</strong>}{item.amount !== undefined && <b>{item.amount}</b>}{item.percent !== undefined && Number.isFinite(item.percent) && <progress max={100} value={Math.max(0, Math.min(100,item.percent))} aria-label="سهم پرداخت"/>}</div>}</div>
      </article>
    </div>)}</div>
    {shares && <footer className="ag-final-total"><span>مجموع سهم پرداخت نسخه‌ها</span><strong>{fa(total)}٪</strong></footer>}
  </section>;
}
export function ContractApprovalCards({employer, seeker}: {employer?: boolean; seeker?: boolean}) {
  const parties = [{name:"کارفرما", approved:employer},{name:"کارجو",approved:seeker}];
  const status = employer === undefined || seeker === undefined ? "وضعیت کامل تأیید طرفین در دسترس نیست." : employer && seeker ? "هر دو طرف قرارداد را تأیید کرده‌اند." : employer ? "در انتظار تأیید نهایی کارجو" : seeker ? "در انتظار تأیید نهایی کارفرما" : "در انتظار تأیید هر دو طرف";
  return <section className="ag-final-approvals" dir="rtl" role="status"><header className="ag-final-heading"><CheckCircle2 size={19}/><h4>وضعیت تأیید قرارداد</h4></header><div className="ag-final-parties">{parties.map(p => <div key={p.name} className={"ag-final-party " + (p.approved ? "approved" : "pending")}><span className="ag-final-party-icon">{p.approved ? <CheckCircle2 size={22}/> : <Clock size={22}/>}</span><strong>{p.name}</strong><small>{p.approved === undefined ? "نامشخص" : p.approved ? "تأیید کرده است" : "در انتظار تأیید"}</small></div>)}</div><p className="ag-final-status"><Clock size={16}/>{status}</p></section>;
}
