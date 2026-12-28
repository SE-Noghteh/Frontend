import { useId, useState } from "react";
import { JalaliDatePicker } from "@/components/ui/JalaliDatePicker";
import { isValidISODate } from "@/utils/dateValidation";
import { Dialog } from "@/components/ui/Dialog";
import { Dropdown } from "@/components/ui/Dropdown";
import { seekerDropdownColors } from "@/data/seekerDropdownColors";
import { decodePlan, hasDeliveryPlan } from "./deliveryPlan";

export const internshipGeneralFields = [
  ["learning_outcomes", "اهداف یادگیری"],
  ["responsibilities", "مسئولیت‌های کارآموز"],
  ["delivery_format", "فرمت تحویل"],
  ["total_stipend_toman", "کل کمک‌هزینه"],
] as const;
export const internshipStageFields = [
  ["title", "عنوان نسخه"],
  ["expected_output", "شرح خروجی"],
  ["acceptance_criteria", "معیار تأیید"],
  ["deadline", "مهلت تحویل"],
  ["payment_percent", "سهم کمک‌هزینه"],
] as const;

interface Comment {
  field_key: string;
  stage_id?: string;
  proposal: string;
  reason: string;
}

export function InternshipCorrectionForm({ value, paid, busy, error, onCancel, onSubmit }: {
  value: string;
  paid: boolean;
  busy: boolean;
  error?: string;
  onCancel: () => void;
  onSubmit: (comment: Comment) => void;
}) {
  const id = useId();
  const stages = hasDeliveryPlan(value) ? decodePlan(value).filter(stage => stage.stageId) : [];
  const [stageId, setStageId] = useState("");
  const [field, setField] = useState<string>(internshipGeneralFields[0][0]);
  const [proposal, setProposal] = useState("");
  const [reason, setReason] = useState("");
  const fields = (stageId ? internshipStageFields : internshipGeneralFields).filter(([key]) =>
    paid || (key !== "payment_percent" && key !== "total_stipend_toman"),
  );

  const validProposal = field === "deadline" ? isValidISODate(proposal) : !!proposal.trim();

  const scopes = [
    { id: "", label: "شرایط کلی دوره" },
    ...stages.map((stage, index) => ({
      id: stage.stageId ?? "",
      label: `نسخه ${(index + 1).toLocaleString("fa-IR")} · ${stage.title}`,
    })),
  ];

  return (
    <Dialog isOpen title="درخواست اصلاح شرایط" onClose={onCancel} isDismissible={!busy} className="md:max-w-[42rem]">
      <form dir="rtl" className="ag-comment-editor min-w-0 gap-4" onSubmit={event => {
        event.preventDefault();
        if (!busy && validProposal && reason.trim()) {
          onSubmit({ field_key: field, stage_id: stageId || undefined, proposal: proposal.trim(), reason: reason.trim() });
        }
      }}>
        <div className="ag-correction-grid grid min-w-0 grid-cols-2 items-start gap-3">
          {stages.length > 0 && (
            <div className="ag-field-control grid gap-1">
              <label htmlFor={`${id}-scope`} className="font-bold">بخش قرارداد</label>
              <Dropdown
                id={`${id}-scope`}
                colors={seekerDropdownColors}
                value={scopes.find(scope => scope.id === stageId)?.label ?? scopes[0].label}
                options={scopes.map(scope => scope.label)}
                onChange={label => {
                  const scope = scopes.find(option => option.label === label);
                  if (!scope) return;
                  setStageId(scope.id);
                  setProposal("");
                  setField(scope.id ? internshipStageFields[0][0] : internshipGeneralFields[0][0]);
                }}
                disabled={busy}
              />
            </div>
          )}
          <div className="ag-field-control grid gap-1" style={stages.length ? undefined : { gridColumn: "1 / -1" }}>
            <label htmlFor={`${id}-field`} className="font-bold">مورد نیازمند اصلاح</label>
            <Dropdown
              id={`${id}-field`}
              colors={seekerDropdownColors}
              value={fields.find(([key]) => key === field)?.[1] ?? ""}
              options={fields.map(([, label]) => label)}
              onChange={label => {
                const selected = fields.find(([, option]) => option === label);
                if (selected && selected[0] !== field) { setField(selected[0]); setProposal(""); }
              }}
              disabled={busy}
            />
          </div>
          <div className="ag-field-control grid gap-1">
            <label htmlFor={`${id}-proposal`} className="font-bold">پیشنهاد اصلاح</label>
            {field === "deadline" ? <JalaliDatePicker id={`${id}-proposal`} value={proposal} onChange={setProposal} disabled={busy} /> : <textarea id={`${id}-proposal`} rows={2} placeholder="بنویسید چه تغییری پیشنهاد می‌کنید."
              required maxLength={5000} value={proposal} onChange={event => setProposal(event.target.value)} disabled={busy} />}
          </div>
          <div className="ag-field-control grid gap-1">
            <label htmlFor={`${id}-reason`} className="font-bold">دلیل درخواست</label>
            <textarea id={`${id}-reason`} rows={2} placeholder="دلیل پیشنهادتان را توضیح دهید."
              required maxLength={2000} value={reason} onChange={event => setReason(event.target.value)} disabled={busy} />
          </div>
        </div>
        {error && <p role="alert" className="text-label text-error">{error}</p>}
        <div className="ag-revision-buttons">
          <button type="button" className="ag-btn secondary" disabled={busy} onClick={onCancel}>انصراف</button>
          <button type="submit" className="ag-btn" disabled={busy || !validProposal || !reason.trim()}>ارسال درخواست اصلاح</button>
        </div>
      </form>
    </Dialog>
  );
}
