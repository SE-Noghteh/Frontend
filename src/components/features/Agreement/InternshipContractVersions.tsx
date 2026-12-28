import { Layers } from "lucide-react";
import { formatJalaliDate } from "@/utils/formatToman";
import { decodePlan, generalOutput, hasDeliveryPlan } from "./deliveryPlan";
import { DeliveryPlanSummary } from "./DeliveryPlanSummary";
import VersionTimeline from "./VersionTimeline";

export function InternshipContractVersions({ value, paid }: { value: string; paid: boolean }) {
  if (!hasDeliveryPlan(value)) return <DeliveryPlanSummary value={value} internship />;

  const goal = generalOutput(value);
  return (
    <section className="space-y-4">
      <div className="ag-heading">
        <Layers />
        <div><h2>برنامه تحویل نسخه‌ها</h2>{goal && <p className="whitespace-pre-wrap break-words">{goal}</p>}</div>
      </div>
      <VersionTimeline items={decodePlan(value).map((stage, index) => {
        const fields = [
          { label: "عنوان نسخه", value: stage.title },
          { label: "مهلت تحویل", value: formatJalaliDate(stage.deadline) },
          { label: "شرح خروجی", value: stage.output, wide: true },
          { label: "معیار تأیید", value: stage.criteria, wide: true },
          ...(paid && stage.percent > 0 ? [{ label: "سهم مبلغ کل", value: `${stage.percent.toLocaleString("fa-IR")}٪` }] : []),
        ];
        return {
          id: stage.stageId ?? String(index),
          title: stage.title,
          content: (
            <article className="ag-panel space-y-3">
              <h3 className="ag-version-head">نسخه {(index + 1).toLocaleString("fa-IR")}</h3>
              <dl className="ag-form-grid">
                {fields.map(field => (
                  <div key={field.label} className={field.wide ? "ag-field ag-full" : "ag-field"}>
                    <dt className="ag-field-label">{field.label}</dt>
                    <dd className="ag-field-control ag-payment-result whitespace-pre-wrap break-words">{field.value || "—"}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ),
        };
      })} />
    </section>
  );
}
