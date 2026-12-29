import { useId, type ReactNode } from "react";
import { Clock, FileText, Layers, ShieldCheck, LifeBuoy } from "lucide-react";
import { Link } from "react-router-dom";
import { Notice } from "@/components/ui/Notice";
import "./agreementStudio.css";
export const contractRow=(label:string,value:ReactNode)=><div key={label}><dt>{label}</dt><dd className="break-words">{value}</dd></div>;
export function ContractFacts({children}:{children:ReactNode}){return <dl className="ag-contract-facts">{children}</dl>;}
export function ContractNotice({title,children,tone="info"}:{title:string;children?:ReactNode;tone?:"info"|"warning"}){
  return <Notice tone={tone} icon={Clock} className="ag-collaboration-notice">
    <h3 className="ag-notice-title">{title}</h3>
    {children && <div>{children}</div>}
  </Notice>;
}

export function ContractAmount({ amount }: { amount: ReactNode }) {
  return <div className="ag-amount"><small>مبلغ توافق</small><strong>{amount}</strong></div>;
}

export function ContractTermsOverview({ amount, children }: { amount: ReactNode; children: ReactNode }) {
  return <div className="ag-project-terms"><ContractAmount amount={amount}/>{children}</div>;
}

export function ContractDeliveryDetails({ output, format, outputLabel = "خروجی کلی" }: {
  output?: string;
  format?: string;
  outputLabel?: string;
}) {
  if (!output?.trim() && !format?.trim()) return null;
  return <dl className="ag-project-delivery">
    {output?.trim() && <div><dt>{outputLabel}</dt><dd>{output}</dd></div>}
    {format?.trim() && <div><dt>فرمت تحویل</dt><dd>{format}</dd></div>}
  </dl>;
}

export function ContractDeliveryPlan({ children }: { children: ReactNode }) {
  return <section className="ag-content">
    <div className="ag-heading"><Layers/><div><h2>برنامه تحویل</h2><p>نسخه‌های ثبت‌شده در قرارداد</p></div></div>
    {children}
  </section>;
}

export function ContractSummary({ amount, children, ticket }: { amount: ReactNode; children: ReactNode; ticket?: string }) {
  return <div className="ag-summary-details">
    <div className="ag-summary-top"><ShieldCheck size={23}/> خلاصه قرارداد</div>
    <ContractAmount amount={amount}/>
    {children}
    {ticket && <Link className="ag-btn secondary" to={ticket}><LifeBuoy size={17}/> پشتیبانی قرارداد</Link>}
  </div>;
}

export function ContractClauses({ clauses }: { clauses: readonly string[] }) {
  return <div className="rounded-xl border border-current/10 p-4 text-text-primary" dir="rtl">
    <h3 className="mb-3 text-sm font-bold">تعهدات و شرایط طرفین</h3>
    <ol className="list-decimal space-y-2 pr-5 text-sm leading-7">
      {clauses.map(clause => <li key={clause}>{clause}</li>)}
    </ol>
  </div>;
}

export function FinalContractDocument({ heading, title, children, actions }: {
  heading: string;
  title: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  const headingId = useId();
  return <>
    <div className="ag-heading"><FileText/><div><h2 id={headingId}>{heading}</h2><p>پیش از تأیید، متن و برنامه تحویل قرارداد را بررسی کنید.</p></div></div>
    <section className="ag-panel ag-contract" aria-labelledby={headingId}>
      <div className="ag-contract-body">
        <div className="ag-contract-top"><ShieldCheck size={28}/><h3>{title}</h3></div>
        {children}
      </div>
    </section>
    {actions && <div className="ag-action-dock">{actions}</div>}
  </>;
}
