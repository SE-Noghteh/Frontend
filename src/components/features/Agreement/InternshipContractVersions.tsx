import type { ReactNode } from "react";
import { formatJalaliDate } from "@/utils/formatToman";
import { ContractDeliveryPlan } from "./ContractNegotiationUI";
import { decodePlan, hasDeliveryPlan } from "./deliveryPlan";
import VersionTimeline from "./VersionTimeline";

export function InternshipContractVersions({ value, paid, internship = true, renderVersionActions, renderField }: {
  value: string;
  paid: boolean;
  internship?: boolean;
  renderVersionActions?: (stageId: string) => ReactNode;
  renderField?: (stageId: string, field: string, label: string, value: string) => ReactNode;
}) {
  if (!hasDeliveryPlan(value)) return null;

  return (
    <ContractDeliveryPlan>
      <VersionTimeline items={decodePlan(value).map((stage, index) => {
        const fields = [
          { key: "title", label: "عنوان نسخه", value: stage.title },
          { key: "expected_output", label: "خروجی مورد انتظار", value: stage.output },
          { key: "acceptance_criteria", label: "معیار تأیید", value: stage.criteria },
          { key: "deadline", label: "مهلت تحویل", value: formatJalaliDate(stage.deadline) },
          ...(paid ? [{ key: "payment_percent", label: internship ? "سهم کمک‌هزینه" : "سهم پرداخت", value: stage.percent > 0 ? `${stage.percent.toLocaleString("fa-IR")}٪` : "" }] : []),
        ];
        return {
          id: stage.stageId ?? String(index),
          title: stage.title,
          content: (
            <article className="ag-panel space-y-3">
              <h3 className="ag-version-head">نسخه {(index + 1).toLocaleString("fa-IR")}</h3>
              <dl className="ag-form-grid">
                {fields.map(field => (
                  <div key={field.key} className="ag-field">
                    {(stage.stageId && renderField?.(stage.stageId, field.key, field.label, field.value)) || <>
                    <dt className="ag-field-label">{field.label}</dt>
                    <dd className="ag-field-control ag-payment-result whitespace-pre-wrap break-words">{field.value || "—"}</dd>
                    </>}
                  </div>
                ))}
              </dl>
              {stage.stageId && renderVersionActions?.(stage.stageId)}
            </article>
          ),
        };
      })} />
    </ContractDeliveryPlan>
  );
}
