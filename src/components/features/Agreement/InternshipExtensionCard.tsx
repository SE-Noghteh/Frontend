import { useState } from "react";
import { CalendarDays, ChevronDown } from "lucide-react";
import { ValueDropdown } from "@/components/ui/ValueDropdown";
import { JalaliDatePicker } from "@/components/ui/JalaliDatePicker";
import { formatJalaliDate } from "@/utils/formatToman";
import { normalizeAdDeadline } from "@/utils/employerAdStatus";
import { requestForRole } from "@/services/Collaboration/workApi";
import { Notice } from "@/components/ui/Notice";
import { StatusChip } from "@/components/ui/StatusChip";
import type { InternshipDeadlineRequest, ServerWorkflow } from "@/services/Employer/agreementWorkflowApi";

interface Props {
  deadline: string;
  role: "employer" | "seeker";
  agreementId: string | number;
  workflow?: ServerWorkflow;
  onRefresh?: () => Promise<unknown>;
}

function isIncoming(request: InternshipDeadlineRequest, role: Props["role"]) {
  return role === "employer" ? request.requested_by === "job_seeker" : ["employer", "individual_employer", "legal_employer"].includes(request.requested_by);
}

export function InternshipDeadlineNotice({ role, workflow, agreementId }: Pick<Props, "role" | "workflow" | "agreementId">) {
  const pending = (workflow?.internship_deadline_requests ?? []).filter(request => request.status === "pending" && isIncoming(request, role));
  if (!pending.length) return null;
  return <Notice tone="warning"><div className="flex flex-wrap items-center justify-between gap-3">
    <div><strong>درخواست تمدید ددلاین جدید</strong><p>{role === "employer" ? "کارآموز" : "کارفرما"} درخواست تمدید ثبت کرده است. لطفاً {pending.length > 1 ? `${pending.length} درخواست` : "درخواست"} را بررسی کنید.</p></div>
    <button type="button" className="ag-btn secondary" onClick={() => {
      const card = document.getElementById(`internship-extension-${agreementId}`);
      if (card instanceof HTMLDetailsElement) { card.open = true; const target = document.getElementById(`internship-deadline-${agreementId}-${pending[0].id}`); (target ?? card).scrollIntoView({ behavior: "smooth", block: "center" }); (target ?? card).focus({ preventScroll: true }); }
    }}>بررسی درخواست</button>
  </div></Notice>;
}

export function InternshipExtensionCard({ deadline, role, agreementId, workflow, onRefresh }: Props) {
  const [scope, setScope] = useState<"course" | "stage">("course");
  const [proposed, setProposed] = useState("");
  const [reason, setReason] = useState("");
  const [decisionReasons, setDecisionReasons] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const progress = workflow?.internship_progress;
  const activeStage = progress?.stages?.find(stage => stage.stage_id === progress.current_stage_id);
  const stageId = scope === "stage" ? activeStage?.stage_id : undefined;
  const path = `/contracts/${agreementId}/internship-deadlines`;
  const requests = workflow?.internship_deadline_requests ?? [];
  const sameScope = (request: InternshipDeadlineRequest) => (request.stage_id || undefined) === stageId;
  const current = [
    normalizeAdDeadline(scope === "stage" ? activeStage?.effective_deadline : progress?.effective_end_date || deadline),
    ...requests.filter(request => sameScope(request) && request.status === "approved")
      .map(request => normalizeAdDeadline(request.proposed_deadline)),
  ].filter(Boolean).sort().at(-1) ?? "";
  const pendingForScope = requests.some(request => sameScope(request) && request.status === "pending");
  const proposedDate = normalizeAdDeadline(proposed);
  const valid = !!current && !!proposedDate && proposedDate > current && !!reason.trim() &&
    !pendingForScope && (scope !== "stage" || !!stageId);

  async function send(suffix: string, method: "POST" | "PUT", payload: object) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await requestForRole(role, path + suffix, { method, body: JSON.stringify(payload) });
      setProposed("");
      setReason("");
      setDecisionReasons({});
      await onRefresh?.();
    } catch (error) {
      setError(error instanceof Error ? error.message : "ثبت عملیات ناموفق بود.");
    } finally {
      setBusy(false);
    }
  }

  return <details className="ag-management-card" id={`internship-extension-${agreementId}`} tabIndex={-1}>
    <summary><span className="ag-management-icon"><CalendarDays size={17}/></span><span>تمدید ددلاین</span><ChevronDown className="ag-management-chevron" size={17}/></summary>
    <div className="ag-management-form">
      <div className="ag-management-field">
        <span className="ag-management-label font-semibold">مهلت موردنظر</span>
        <ValueDropdown label="مهلت موردنظر" value={scope}
          options={[{ value: "course", label: "کل دوره" }, ...(activeStage?.effective_deadline ? [{ value: "stage", label: "نسخه جاری" }] : [])]}
          onChange={value => { setScope(value === "stage" ? "stage" : "course"); setProposed(""); setError(""); }} />
      </div>
      <div className="ag-management-current"><span>مهلت فعلی</span><strong>{formatJalaliDate(current)}</strong></div>
      <label className="ag-management-field">مهلت پیشنهادی<JalaliDatePicker value={proposed} onChange={setProposed}/></label>
      <label className="ag-management-field">دلیل تمدید<textarea maxLength={2000} value={reason} onChange={event => setReason(event.target.value)}/></label>
      <button type="button" className="ag-btn secondary" disabled={!valid || busy} onClick={() => void send("", "POST", { proposed_deadline: proposedDate, reason: reason.trim(), stage_id: stageId })}>ارسال درخواست تمدید</button>
      {pendingForScope ? <Notice tone="info">برای این مهلت یک درخواست در انتظار پاسخ وجود دارد. پس از تعیین تکلیف، هر دو طرف می‌توانند دوباره درخواست بدهند.</Notice> : proposedDate && current && proposedDate <= current ? <Notice tone="warning">تاریخ پیشنهادی باید بعد از مهلت فعلی باشد.</Notice> : !current ? <Notice tone="warning">مهلت فعلی در اطلاعات قرارداد موجود نیست.</Notice> : !reason.trim() && proposedDate ? <p className="ag-management-help">دلیل تمدید را وارد کنید.</p> : null}
      {requests.length > 0 && <div className="grid gap-3">
        <strong className="text-label">درخواست‌های تمدید</strong>
        {[...requests].sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending") || b.id - a.id).map(request => {
          const incoming = isIncoming(request, role);
          const decisionReason = decisionReasons[request.id] ?? "";
          return <article className="ag-management-card p-3 grid gap-3" key={request.id} id={`internship-deadline-${agreementId}-${request.id}`} tabIndex={-1}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2"><span className="ag-management-icon"><CalendarDays size={17}/></span><strong className="text-label">{request.stage_id ? "تمدید نسخه" : "تمدید کل دوره"}</strong></div>
              <StatusChip tone={request.status === "approved" ? "success" : request.status === "rejected" ? "error" : "warning"}>{request.status === "approved" ? "تأیید شده" : request.status === "rejected" ? "رد شده" : "در انتظار پاسخ"}</StatusChip>
            </div>
            <p className="ag-management-help">{incoming ? "درخواست طرف مقابل" : "درخواست ارسالی شما"}</p>
            {request.old_deadline && <div className="ag-management-current"><span>مهلت قبلی</span><strong>{formatJalaliDate(request.old_deadline)}</strong></div>}
            <div className="ag-management-current"><span>مهلت پیشنهادی</span><strong>{formatJalaliDate(request.proposed_deadline)}</strong></div>
            <div className="grid gap-1 text-label"><strong>دلیل تمدید</strong><p className="whitespace-pre-wrap break-words">{request.reason}</p></div>
            {request.decision_reason && <div className="grid gap-1 text-label"><strong>توضیح تصمیم</strong><p className="whitespace-pre-wrap break-words">{request.decision_reason}</p></div>}
            {incoming && request.status === "pending" && <>
              <label className="ag-management-field">دلیل رد (در صورت مخالفت)<textarea maxLength={2000} value={decisionReason} onChange={event => setDecisionReasons(previous => ({ ...previous, [request.id]: event.target.value }))}/></label>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="ag-btn" disabled={busy} onClick={() => void send(`/${request.id}/decision`, "PUT", { decision: "approve" })}>تأیید تمدید</button>
                <button type="button" className="ag-btn secondary" disabled={busy || !decisionReason.trim()} onClick={() => void send(`/${request.id}/decision`, "PUT", { decision: "reject", reason: decisionReason.trim() })}>رد تمدید</button>
              </div>
            </>}
          </article>;
        })}
      </div>}
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  </details>;
}
