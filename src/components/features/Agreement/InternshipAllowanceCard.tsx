import type { ReactNode } from "react";
import { ChevronDown, Wallet } from "lucide-react";

export function InternshipAllowanceCard({ children }: { children: ReactNode }) {
  return (
    <details className="ag-management-card">
      <summary>
        <span className="ag-management-icon"><Wallet size={17} aria-hidden="true" /></span>
        <span>برنامه کمک‌هزینه کارآموزی</span>
        <ChevronDown className="ag-management-chevron" size={17} aria-hidden="true" />
      </summary>
      <div className="ag-management-form">{children}</div>
    </details>
  );
}
