import { TOMAN_STEP } from "@/utils/stepToman";
import { useId, useRef, useState } from "react";
import { MessageCircle } from "lucide-react";
import { AdFormField } from "@/components/features/EmployerCreateAd/AdFormField";
import { isValidISODate } from "@/utils/dateValidation";
import { normalizeDigits } from "@/utils/normalizeDigits";
import type { EmployerAgreement } from "@/types/Agreement/agreement";
import { reviseInternshipAgreement, type InternshipContractComment } from "@/services/Employer/agreementWorkflowApi";
import { internshipGeneralFields, internshipStageFields } from "@/components/features/Agreement/InternshipCorrectionForm";

type Decision = { decision: "amended" | "rejected"; value: string };
const numberFields = new Set(["total_stipend_toman", "payment_percent"]);
const supportedFields = new Set<string>([...internshipGeneralFields, ...internshipStageFields].map(([key]) => key));

export function InternshipRevisionForm({ agreement, comments, onRefresh }: {
  agreement: EmployerAgreement;
  comments: InternshipContractComment[];
  onRefresh: () => Promise<unknown>;
}) {
  const titleId = useId();
  const version = agreement.serverWorkflow?.versions?.find(item => item.id === agreement.activeVersionId);
  const snapshot = version?.internship_snapshot;
  const internship = snapshot?.internship;
  const [decisions, setDecisions] = useState<Record<number, Decision>>({});
  const [otherShares, setOtherShares] = useState<Record<string, string>>({});
  const amendedShareStages = new Set(comments.filter(comment => comment.field_key === "payment_percent" &&
    decisions[comment.id]?.decision === "amended").map(comment => comment.stage_id));
  const adjustableShares = amendedShareStages.size
    ? (internship?.stages ?? []).filter(stage => stage.id && !amendedShareStages.has(stage.id))
    : [];
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);

  function choose(comment: InternshipContractComment, decision: Decision["decision"]) {
    setError("");
    setDecisions(current => ({ ...current, [comment.id]: {
      decision, value: decision === "amended" ? comment.proposal ?? "" : "",
    } }));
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
      const amended = new Map<string, string | number>();
      const resolutions = comments.map(comment => {
        const response = decisions[comment.id];
        const text = response?.value.trim();
        if (!response || !text) throw new Error("برای هر درخواست، مقدار جدید یا دلیل رد را وارد کنید.");
        if (response.decision === "rejected") {
          return { id: comment.id, decision: response.decision, reason: text };
        }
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
        const key = `${comment.stage_id ?? ""}:${field}`;
        if (amended.has(key) && amended.get(key) !== value) {
          throw new Error("برای درخواست‌های مربوط به یک فیلد، یک مقدار نهایی مشترک وارد کنید.");
        }
        amended.set(key, value);
        Object.assign(target, { [field]: value });
        return { id: comment.id, decision: response.decision };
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
      if (amended.size && revised.total_stipend_toman && stages.length &&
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
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ارسال اصلاحات ناموفق بود.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
    await onRefresh().catch(() => undefined);
  }

  return (
    <form noValidate className="ag-panel ag-revisions" aria-labelledby={titleId} onSubmit={event => void submit(event)}>
      <div className="ag-summary-top"><MessageCircle size={20} aria-hidden="true"/><h3 id={titleId}>درخواست‌های اصلاح کارآموز</h3></div>
      {!internship && <p role="alert">جزئیات نسخه فعال قرارداد در دسترس نیست.</p>}
      {comments.map(comment => {
        const stage = internship?.stages?.find(item => item.id === comment.stage_id);
        const field = comment.field_key ?? "";
        const label = (stage ? internshipStageFields : internshipGeneralFields).find(([key]) => key === field)?.[1];
        const editable = supportedFields.has(field) && Boolean(label) && (!comment.stage_id || !!stage);
        const response = decisions[comment.id];
        return (
          <article className="ag-comment block min-w-0 whitespace-pre-wrap break-words" key={comment.id}>
            <p className="text-xs">درخواست اصلاح کارجو</p>
            <h4 className="font-bold">{[stage?.title, label].filter(Boolean).join(" · ") || "شرایط قرارداد"}</h4>
            {comment.proposal && <p className="whitespace-pre-wrap break-words">پیشنهاد کارآموز: {comment.proposal}</p>}
            {comment.reason && <p className="whitespace-pre-wrap break-words text-text-secondary">دلیل درخواست: {comment.reason}</p>}
            <div className="ag-revision-response">
            <div className="ag-revision-buttons">
              <button type="button" className="ag-btn secondary" aria-pressed={response?.decision === "amended"}
                disabled={busy || sent || !internship || !editable} onClick={() => choose(comment, "amended")}>اعمال اصلاح</button>
              <button type="button" className="ag-btn secondary" aria-pressed={response?.decision === "rejected"}
                disabled={busy || sent || !internship} onClick={() => choose(comment, "rejected")}>رد با دلیل</button>
            </div>
            {response && <div className="ag-comment-editor ag-rejection-editor">
              <AdFormField
              label={response.decision === "rejected" ? "دلیل رد" : "مقدار اصلاح‌شده"}
              type={response.decision === "rejected" ? "textarea" : field === "deadline" ? "date" : field === "total_stipend_toman" ? "number" : numberFields.has(field) ? "text" : "textarea"}
              min={field === "total_stipend_toman" ? 0 : undefined}
              step={field === "total_stipend_toman" ? TOMAN_STEP : undefined}
              inputMode={numberFields.has(field) ? "numeric" : undefined}
              rows={2}
              maxLength={response.decision === "rejected" ? 2000 : 5000}
              required
              disabled={busy || sent}
              value={response.value}
              onChange={value => {
                setError("");
                setDecisions(current => ({ ...current, [comment.id]: { ...response, value } }));
              }}
              />
              <div className="ag-revision-buttons">
                <button type="button" className="ag-btn secondary" disabled={busy || sent} onClick={() => {
                  setError("");
                  setDecisions(current => {
                    const next = { ...current };
                    delete next[comment.id];
                    return next;
                  });
                }}>انصراف</button>
                <span className="self-center text-center text-caption">{response.value.trim() ? "آماده ارسال با نسخه جدید" : "مقدار را وارد کنید"}</span>
              </div>
            </div>}
            </div>
          </article>
        );
      })}
      {adjustableShares.length > 0 && (
        <fieldset className="grid gap-3">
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
      {error && <p role="alert" className="text-error">{error}</p>}
      {sent && <p role="status">نسخه جدید برای بررسی کارآموز ارسال شد.</p>}
      <div className="ag-actions">
        <button type="submit" className="ag-btn" disabled={busy || sent || !internship || comments.some(comment => !decisions[comment.id]?.value.trim())}>
          {busy ? "در حال ارسال…" : "ارسال نسخه اصلاح‌شده"}
        </button>
      </div>
    </form>
  );
}
