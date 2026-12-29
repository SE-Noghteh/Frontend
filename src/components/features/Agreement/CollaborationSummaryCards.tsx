import type { ReactNode } from "react";
import { Wallet } from "lucide-react";

export function CollaborationProgress({ percent }: { percent?: number }) {
  const value = percent === undefined ? undefined : Math.max(0, Math.min(100, percent));
  return <div className="ag-management-progress">
    <div className="ag-percent">
      <div><span>پیشرفت پروژه</span><b>{value === undefined ? "—" : value.toLocaleString("fa-IR", { maximumFractionDigits: 2 }) + "٪"}</b></div>
      <progress aria-label="پیشرفت پروژه" max={100} value={value}/>
    </div>
  </div>;
}

export function FinanceStatementCard({ title, children, embedded = false }: {
  title: string;
  children: ReactNode;
  embedded?: boolean;
}) {
  return <section className={`ag-finance-card${embedded ? " ag-finance-card-embedded" : ""}`}>
    <header className="ag-finance-heading"><span><Wallet size={17} aria-hidden="true"/></span><h2>{title}</h2></header>
    {children}
  </section>;
}

export function FinanceStatementAmount({ label, amount, detail }: {
  label: string;
  amount: ReactNode;
  detail?: ReactNode;
}) {
  return <div className="ag-finance-amount">
    <div><small>{label}</small><strong>{amount}</strong></div>
    {detail && <span>{detail}</span>}
  </div>;
}

export function FinanceStatementEntry({ title, amount, status, approved, children }: {
  title: ReactNode;
  amount: ReactNode;
  status?: string;
  approved?: boolean;
  children?: ReactNode;
}) {
  return <div className="ag-finance-entry">
    <div className="ag-finance-entry-heading"><b>{title}</b><strong>{amount}</strong></div>
    {status && <span className={`ag-finance-status${approved ? " ag-finance-status-approved" : ""}`}>{status}</span>}
    {children}
  </div>;
}

export function FinanceInstallment({ number, amount, due, payout, fundingStatus, payoutStatus, children }: {
  number: number;
  amount: ReactNode;
  due: ReactNode;
  payout: ReactNode;
  fundingStatus: string;
  payoutStatus: string;
  children?: ReactNode;
}) {
  return <FinanceStatementEntry title={`قسط ${number.toLocaleString("fa-IR")}`} amount={amount}>
    <dl className="ag-finance-breakdown">
      <div><dt>موعد تأمین</dt><dd>{due}</dd></div>
      <div><dt>موعد واریز</dt><dd>{payout}</dd></div>
      <div><dt>وضعیت تأمین</dt><dd>{fundingStatus}</dd></div>
      <div><dt>وضعیت واریز</dt><dd>{payoutStatus}</dd></div>
    </dl>
    {children}
  </FinanceStatementEntry>;
}

export function CollaborationFinance({ label, amount, remaining, children }: {
  label: string;
  amount: ReactNode;
  remaining: ReactNode;
  children: ReactNode;
}) {
  return <FinanceStatementCard title="وضعیت مالی همکاری">
    <FinanceStatementAmount label={label} amount={amount} detail={<>باقی‌مانده: {remaining}</>}/>
    <dl className="ag-finance-breakdown">{children}</dl>
  </FinanceStatementCard>;
}
