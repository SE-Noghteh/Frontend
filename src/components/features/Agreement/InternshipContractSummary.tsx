import type { ReactNode } from "react";
import { ChevronDown, Download, FileCheck2 } from "lucide-react";
import { DeliveryPlanSummary } from "./DeliveryPlanSummary";

export function FinalContractSummary({ children, onDownload }: { children: ReactNode; onDownload?: () => void }) {
  return <div className="ag-finance-card ag-final-summary">
    <details>
      <summary className={`ag-finance-heading${onDownload ? " ag-final-summary-downloadable" : ""}`}>
        <span><FileCheck2 size={17} aria-hidden="true"/></span>
        <b>مشاهدهٔ قرارداد نهایی</b>
        <ChevronDown className="ag-final-summary-chevron" size={16} aria-hidden="true"/>
      </summary>
      <div className="ag-final-summary-content">{children}</div>
    </details>
    {onDownload && <button type="button" className="ag-final-summary-download" aria-label="دانلود خلاصه قرارداد"
      title="دانلود خلاصه قرارداد" onClick={onDownload}><Download size={17}/></button>}
  </div>;
}

export function InternshipContractSummary({ children, value, paid, internship = true, showDeliveryPlan = true }: {
  children: ReactNode;
  value: string;
  paid: boolean;
  internship?: boolean;
  showDeliveryPlan?: boolean;
}) {
  return (
    <FinalContractSummary>
      {children}
      {showDeliveryPlan && <DeliveryPlanSummary value={value} internship={internship} compact showShares={paid}/>}
    </FinalContractSummary>
  );
}
