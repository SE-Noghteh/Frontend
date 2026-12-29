import { TOMAN_STEP } from "@/utils/stepToman";
import { useRef, useState, type ReactNode } from "react";
import { AdFormField } from "@/components/features/EmployerCreateAd/AdFormField";
import { JalaliDatePicker } from "@/components/ui/JalaliDatePicker";
import { isValidISODate } from "@/utils/dateValidation";
import { normalizeDigits } from "@/utils/normalizeDigits";
import { formatJalaliDate, formatToman } from "@/utils/formatToman";
import type { EmployerAgreement } from "@/types/Agreement/agreement";
import { reviseInternshipAgreement, type InternshipContractComment } from "@/services/Employer/agreementWorkflowApi";
import { internshipGeneralFields, internshipStageFields } from "@/components/features/Agreement/InternshipCorrectionForm";
import { InternshipContractVersions } from "@/components/features/Agreement/InternshipContractVersions";
import { RevisionAction, RevisionComment, RevisionEditButton } from "@/components/features/Agreement/ContractRevisionControls";
import { decodePlan } from "@/components/features/Agreement/deliveryPlan";
import { useToastStore } from "@/store/ui/useToastStore";

const numberFields = new Set(["total_stipend_toman", "payment_percent"]);
const fieldId = (stageId: string | undefined, field: string | undefined) => `${stageId ?? ""}:${field ?? ""}`;

export function InternshipRevisionForm({ agreement, comments, overview, paid, onRefresh }: {
  agreement: EmployerAgreement;
  comments: InternshipContractComment[];
  overview: ReactNode;
  paid: boolean;
  onRefresh: () => Promise<unknown>;
}) {
  const showToast = useToastStore(state => state.showToast);
  const version = agreement.serverWorkflow?.versions?.find(item => item.id === agreement.activeVersionId);
  const snapshot = version?.internship_snapshot;
  const internship = snapshot?.internship;
  const [edited, setEdited] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [rejections, setRejections] = useState<Record<number, string>>({});
  const [otherShares, setOtherShares] = useState<Record<string, string>>({});
  const amendedShareStages = new Set(comments.filter(comment => comment.field_key === "payment_percent" &&
    rejections[comment.id] === undefined && edited[fieldId(comment.stage_id, comment.field_key)] !== undefined)
    .map(comment => comment.stage_id));
  const adjustableShares = amendedShareStages.size
    ? (internship?.stages ?? []).filter(stage => stage.id && !amendedShareStages.has(stage.id))
    : [];
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);

  function clearRejection(id: number) {
    setError("");
    setRejections(current => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (lock.current || sent || !version || !snapshot || !internship) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const details = structuredClone(snapshot);
      const revised = details.internship!;
      let hasAmendments = false;
      const resolutions = comments.map(comment => {
        const rejection = rejections[comment.id];
        if (rejection !== undefined) {
          if (!rejection.trim()) throw new Error("دلیل رد درخواست را وارد کنید.");
          return { id: comment.id, decision: "rejected" as const, reason: rejection.trim() };
        }
        const text = edited[fieldId(comment.stage_id, comment.field_key)]?.trim();
        if (!text) throw new Error("برای هر درخواست، مقدار جدید یا دلیل رد را وارد کنید.");
        const field = comment.field_key;
        const target = comment.stage_id ? revised.stages?.find(stage => stage.id === comment.stage_id) : revised;
        const original = comment.stage_id ? internship.stages?.find(stage => stage.id === comment.stage_id) : internship;
        const allowed = comment.stage_id ? internshipStageFields : internshipGeneralFields;
        if (!field || !target || !original || !allowed.some(([key]) => key === field)) {
          throw new Error("فیلد این درخواست در نسخه فعلی قابل ویرایش نیست.");
        }
        const digits = normalizeDigits(text);
        if (numberFields.has(field) &&
          (!/^\d+$/.test(digits) || !Number.isSafeInteger(Number(digits)) ||
            (field === "payment_percent" ? Number(digits) < 1 || Number(digits) > 100 : Number(digits) < 1))) {
          throw new Error("مبلغ یا درصد پیشنهادی باید عدد صحیح و در محدوده مجاز باشد.");
        }
        if (field === "deadline" && !isValidISODate(digits)) throw new Error("تاریخ تحویل معتبر انتخاب کنید.");
        const value = numberFields.has(field) ? Number(digits) : field === "deadline" ? digits : text;
        if (Reflect.get(original, field) === value) throw new Error("مقدار اصلاح‌شده باید با مقدار فعلی تفاوت داشته باشد.");
        Object.assign(target, { [field]: value });
        hasAmendments = true;
        return { id: comment.id, decision: "amended" as const };
      });
      for (const stage of adjustableShares) {
        const id = stage.id!;
        const input = otherShares[id];
        if (input === undefined) continue;
        const digits = normalizeDigits(input).trim();
        if (!/^\d+$/.test(digits) || Number(digits) < 1 || Number(digits) > 100) {
          throw new Error("سهم هر نسخه باید عدد صحیح بین ۱ تا ۱۰۰ باشد.");
        }
        const target = revised.stages?.find(item => item.id === id);
        if (target) target.payment_percent = Number(digits);
      }
      const stages = revised.stages ?? [];
      if (hasAmendments && revised.total_stipend_toman && stages.length &&
        stages.some(stage => stage.payment_percent !== undefined) &&
        stages.reduce((total, stage) => total + (stage.payment_percent ?? 0), 0) !== 100) {
        throw new Error("مجموع سهم نسخه‌ها باید ۱۰۰ درصد بماند. برای تغییر سهم یک نسخه، سهم نسخه‌های دیگر را هم بررسی کنید.");
      }
      await reviseInternshipAgreement(agreement.id, {
        version_id: version.id,
        title: version.title ?? agreement.title,
        description: version.terms.description ?? agreement.description,
        details,
        resolutions,
      });
      setSent(true);
      showToast({ tone: "success", title: "نسخهٔ اصلاح‌شده ارسال شد" });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ارسال اصلاحات ناموفق بود.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
    await onRefresh().catch(() => undefined);
  }

  const disabled = busy || sent || !internship;
  const listedStages = new Set(decodePlan(agreement.deliverables).map(stage => stage.stageId).filter(Boolean));
  const groups = new Map<string, InternshipContractComment[]>();
  for (const comment of comments) {
    const key = fieldId(comment.stage_id, comment.field_key);
    const group = groups.get(key);
    if (group) group.push(comment);
    else groups.set(key, [comment]);
  }

  function renderComment(comment: InternshipContractComment, canEdit: boolean) {
    const key = fieldId(comment.stage_id, comment.field_key);
    const rejection = rejections[comment.id];
    return <RevisionComment key={comment.id}>
      {comment.proposal && <p className="ag-revision-text">پیشنهاد اصلاح: {comment.proposal}</p>}
      {comment.reason && <p className="ag-revision-text">دلیل درخواست: {comment.reason}</p>}
      <div className="ag-revision-response">
        <div className="ag-revision-buttons">
          <RevisionAction kind="edit" disabled={disabled || !canEdit}
            onClick={() => {
              clearRejection(comment.id);
              setOpen(current => ({ ...current, [key]: true }));
            }}/>
          <RevisionAction kind="reject" disabled={disabled} pressed={rejection !== undefined}
            onClick={() => {
              if (rejection !== undefined) clearRejection(comment.id);
              else setRejections(current => ({ ...current, [comment.id]: "" }));
            }}/>
        </div>
        {rejection !== undefined && <div className="ag-comment-editor ag-rejection-editor">
          <textarea aria-label="دلیل رد درخواست اصلاح" placeholder="دلیل رد درخواست اصلاح" maxLength={2000}
            disabled={disabled} value={rejection} onChange={event => {
              const value = event.target.value;
              setError("");
              setRejections(current => ({ ...current, [comment.id]: value }));
            }}/>
          <button type="button" className="ag-btn secondary justify-self-end" disabled={disabled}
            onClick={() => clearRejection(comment.id)}>انصراف</button>
        </div>}
      </div>
    </RevisionComment>;
  }

  function renderField(stageId: string | undefined, field: string, label: string, displayed?: string) {
    const key = fieldId(stageId, field);
    const requests = groups.get(key);
    if (!requests) return null;
    const source = stageId ? internship?.stages?.find(stage => stage.id === stageId) : internship;
    const allowed = stageId ? internshipStageFields : internshipGeneralFields;
    const canEdit = !!source && allowed.some(([key]) => key === field);
    const original = canEdit ? String(Reflect.get(source!, field) ?? "") : "";
    const value = edited[key] ?? original;
    const formatted = field === "deadline" ? formatJalaliDate(value)
      : field === "total_stipend_toman" && value ? formatToman(Number(value))
      : field === "payment_percent" && value ? value + "٪" : value;
    function update(value: string) {
      setError("");
      setEdited(current => ({ ...current, [key]: value }));
    }

    return <>
      <dt className="ag-field-label">
        {label}
        {canEdit && <RevisionEditButton label={label} open={!!open[key]} disabled={disabled}
          onClick={() => setOpen(current => ({ ...current, [key]: !current[key] }))}/>}
      </dt>
      {canEdit && open[key] ? <dd className="ag-field-control ag-inline-editing">
        {field === "deadline" ? <JalaliDatePicker value={value} onChange={update} disabled={disabled}/>
          : numberFields.has(field)
          ? <input type="number" min={field === "payment_percent" ? 1 : 0}
            max={field === "payment_percent" ? 100 : undefined} step={field === "total_stipend_toman" ? TOMAN_STEP : 1}
            aria-label={"ویرایش " + label} value={value} onChange={event => update(event.target.value)} disabled={disabled}/>
          : <textarea rows={1} aria-label={"ویرایش " + label} maxLength={5000} disabled={disabled}
            value={value} onChange={event => update(event.target.value)}/>}
      </dd> : <dd className="ag-field-control ag-payment-result whitespace-pre-wrap break-words">
        {(edited[key] === undefined ? displayed ?? formatted : formatted) || "—"}
      </dd>}
      <dd className="ag-field-control space-y-2">{requests.map(comment => renderComment(comment, canEdit))}</dd>
    </>;
  }

  const separateFields = Array.from(groups.entries()).filter(([, [comment]]) => {
    const field = comment.field_key;
    return !comment.stage_id || !listedStages.has(comment.stage_id) ||
      !internshipStageFields.some(([key]) => key === field) || (!paid && field === "payment_percent");
  });
  const hasMissingResolution = comments.some(comment => {
    const reason = rejections[comment.id];
    if (reason !== undefined) return !reason.trim();
    const field = comment.field_key;
    const source = comment.stage_id ? internship?.stages?.find(stage => stage.id === comment.stage_id) : internship;
    const value = edited[fieldId(comment.stage_id, field)]?.trim();
    return !field || !source || !value || value === String(Reflect.get(source, field) ?? "").trim();
  });

  return (
    <form noValidate className="ag-content" aria-label="رسیدگی به درخواست‌های اصلاح" onSubmit={event => void submit(event)}>
      <div className="ag-panel space-y-3">
        {overview}
        {!internship && <p role="alert">جزئیات نسخه فعال قرارداد در دسترس نیست.</p>}
        {separateFields.length > 0 && <dl className="ag-form-grid">
          {separateFields.map(([key, [comment]]) => {
            const stage = internship?.stages?.find(stage => stage.id === comment.stage_id);
            const field = comment.field_key ?? "";
            const label = (comment.stage_id ? internshipStageFields : internshipGeneralFields)
              .find(([key]) => key === field)?.[1] ?? "شرایط قرارداد";
            return <div key={key} className="ag-field">
              {renderField(comment.stage_id || undefined, field, stage ? `${stage.title} · ${label}` : label)}
            </div>;
          })}
        </dl>}
      </div>
      <InternshipContractVersions value={agreement.deliverables} paid={paid} renderField={renderField}/>
      {adjustableShares.length > 0 && (
        <fieldset className="ag-panel grid gap-3">
          <legend className="mb-2 font-bold">تنظیم سهم سایر نسخه‌ها</legend>
          <p className="text-caption text-text-secondary">برای اینکه مجموع سهم‌ها ۱۰۰٪ بماند، سهم نسخه‌های دیگر را در صورت نیاز تغییر دهید.</p>
          {adjustableShares.map(stage => <AdFormField
            key={stage.id} label={stage.title} inputMode="numeric"
            value={otherShares[stage.id!] ?? String(stage.payment_percent ?? "")}
            disabled={busy || sent}
            onChange={value => {
              setError("");
              setOtherShares(current => ({ ...current, [stage.id!]: value }));
            }}
          />)}
        </fieldset>
      )}
      <div className="ag-panel ag-actions">
        {error && <p role="alert" className="ag-comment w-full">{error}</p>}
        <button type="submit" className="ag-btn" disabled={disabled || hasMissingResolution}>
          {busy ? "در حال ارسال اصلاحات…" : "ثبت و ارسال اصلاحات"}
        </button>
      </div>
    </form>
  );
}
