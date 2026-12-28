import type { ReactNode } from "react";
import { ChevronDown, FileCheck2 } from "lucide-react";
import { DeliveryPlanSummary } from "./DeliveryPlanSummary";

export function InternshipContractSummary({ children, value, paid }: {
  children: ReactNode;
  value: string;
  paid: boolean;
}) {
  return (
    <details className="ag-management-card">
      <summary>
        <span className="ag-management-icon"><FileCheck2 size={17} aria-hidden="true"/></span>
        <span>مشاهده قرارداد نهایی</span>
        <ChevronDown className="ag-management-chevron" size={17} aria-hidden="true"/>
      </summary>
      <div className="ag-management-form">
        {children}
        <DeliveryPlanSummary value={value} internship compact showShares={paid}/>
      </div>
    </details>
  );
}
