import { useState } from "react";
import { CorrectionRequestForm, type CorrectionDraft } from "./CorrectionRequestForm";
import { RevisionComment } from "./ContractRevisionControls";
import type { InternshipContractComment } from "@/services/Employer/agreementWorkflowApi";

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

export function InternshipCorrectionForm({ stageId, paid, busy, error, onCancel, onSubmit }: {
  stageId?: string;
  paid: boolean;
  busy: boolean;
  error?: string;
  onCancel: () => void;
  onSubmit: (comment: Comment) => void;
}) {
  const fields = (stageId ? internshipStageFields : internshipGeneralFields).filter(([key]) =>
    paid || (key !== "payment_percent" && key !== "total_stipend_toman"),
  );
  const [draft, setDraft] = useState<CorrectionDraft>({ field: fields[0][0], proposal: "", reason: "" });

  return (
    <CorrectionRequestForm fields={fields} draft={draft} dateField="deadline" busy={busy} error={error}
      onChange={setDraft} onCancel={onCancel} onSubmit={() => onSubmit({
        field_key: draft.field, stage_id: stageId, proposal: draft.proposal.trim(), reason: draft.reason.trim(),
      })}/>
  );
}

export function InternshipCorrectionComments({ comments, outsideVersions = false }: {
  comments: InternshipContractComment[];
  outsideVersions?: boolean;
}) {
  if (!comments.length) return null;
  return <div className="space-y-2">
    {comments.map(comment => {
      const { decision, reason: employerReason } = comment.resolution ?? {};
      const pending = !decision && !comment.resolved_at;
      const fields = comment.stage_id ? internshipStageFields : internshipGeneralFields;
      const field = fields.find(([key]) => key === comment.field_key)?.[1] ?? "شرایط قرارداد";
      const title = outsideVersions && comment.stage_id ? `نسخهٔ قرارداد · ${field}` : field;
      return <RevisionComment key={comment.id} title={title} pending={pending}>
        <p className="text-xs font-semibold">
          {pending ? "در انتظار پاسخ کارفرما" : decision === "amended" ? "اصلاح شد" : decision === "rejected" ? "رد شد" : "بررسی شد"}
        </p>
        {comment.proposal && <p className="ag-revision-text">پیشنهاد شما: {comment.proposal}</p>}
        {comment.reason && <p className="ag-revision-text">دلیل درخواست: {comment.reason}</p>}
        {employerReason && <p className="ag-revision-text">پاسخ کارفرما: {employerReason}</p>}
      </RevisionComment>;
    })}
  </div>;
}
