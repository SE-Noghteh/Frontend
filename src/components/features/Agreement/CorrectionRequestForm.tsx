import { DeliveryActionDialog } from "./DeliveryActionDialog";
import { useId } from "react";
import { Dropdown } from "@/components/ui/Dropdown";
import { JalaliDatePicker } from "@/components/ui/JalaliDatePicker";
import { seekerDropdownColors } from "@/data/seekerDropdownColors";
import { isValidISODate } from "@/utils/dateValidation";

export type CorrectionDraft = { field: string; proposal: string; reason: string };
export type CorrectionField = readonly [key: string, label: string];

export function isCorrectionReady(draft: CorrectionDraft, dateField: string) {
  const proposal = draft.proposal.trim();
  return !!draft.reason.trim() && (draft.field === dateField ? isValidISODate(proposal) : !!proposal);
}

export function CorrectionRequestForm({ fields, draft, dateField, proposalLimit = 5000, busy, error, onChange, onCancel, onSubmit }: {
  fields: readonly CorrectionField[];
  draft: CorrectionDraft;
  dateField: string;
  proposalLimit?: number;
  busy: boolean;
  error?: string;
  onChange: (draft: CorrectionDraft) => void;
  onCancel: () => void;
  onSubmit: () => void;
}) {
  const id = useId();
  const ready = isCorrectionReady(draft, dateField);

  return (
    <DeliveryActionDialog title="درخواست اصلاح شرایط قرارداد" submitLabel="ارسال درخواست اصلاح"
      busy={busy} disabled={!ready} error={error} onClose={onCancel} onSubmit={onSubmit}>
      <div className="grid min-w-0 gap-1">
        <label htmlFor={`${id}-field`}>مورد نیازمند اصلاح</label>
        <Dropdown
          id={`${id}-field`}
          colors={seekerDropdownColors}
          value={fields.find(([key]) => key === draft.field)?.[1] ?? ""}
          options={fields.map(([, label]) => label)}
          onChange={label => {
            const selected = fields.find(([, option]) => option === label);
            if (selected && selected[0] !== draft.field) onChange({ ...draft, field: selected[0], proposal: "" });
          }}
          disabled={busy}
        />
      </div>
      <div className="grid min-w-0 gap-1">
        <label htmlFor={`${id}-proposal`}>پیشنهاد اصلاح</label>
        {draft.field === dateField
          ? <JalaliDatePicker id={`${id}-proposal`} value={draft.proposal} onChange={proposal => onChange({ ...draft, proposal })} disabled={busy} />
          : <textarea id={`${id}-proposal`} rows={2} placeholder="بنویسید چه تغییری پیشنهاد می‌کنید."
            required maxLength={proposalLimit} value={draft.proposal} onChange={event => onChange({ ...draft, proposal: event.target.value })} disabled={busy} />}
      </div>
      <div className="grid min-w-0 gap-1">
        <label htmlFor={`${id}-reason`}>دلیل درخواست</label>
        <textarea id={`${id}-reason`} rows={2} placeholder="دلیل پیشنهادتان را توضیح دهید."
          required maxLength={2000} value={draft.reason} onChange={event => onChange({ ...draft, reason: event.target.value })} disabled={busy} />
      </div>
    </DeliveryActionDialog>
  );
}
