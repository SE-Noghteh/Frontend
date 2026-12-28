import type { ReactNode } from "react";

export function CollaborationProgress({ approved, total }: { approved: number; total: number }) {
  return <div className="ag-management-progress">
    <div className="ag-percent">
      <div><span>پیشرفت پروژه</span><b>{Math.round(approved / total * 100).toLocaleString("fa-IR")}٪</b></div>
      <progress aria-label="پیشرفت پروژه" max={total} value={approved}/>
    </div>
  </div>;
}

export function CollaborationFinance({ label, amount, remaining, children }: {
  label: string;
  amount: ReactNode;
  remaining: ReactNode;
  children: ReactNode;
}) {
  return <section className="ag-panel space-y-3">
    <h2 className="font-bold">وضعیت مالی همکاری</h2>
    <div className="ag-amount"><small>{label}</small><strong>{amount}</strong><small>باقی‌مانده: {remaining}</small></div>
    <dl className="!bg-transparent !p-0">{children}</dl>
  </section>;
}
