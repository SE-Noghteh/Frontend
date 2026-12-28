import { useState } from "react";
import { CalendarDays, ChevronDown } from "lucide-react";
import { Link } from "react-router-dom";
import { JalaliDatePicker } from "@/components/ui/JalaliDatePicker";
import { isValidISODate } from "@/utils/dateValidation";
import { formatJalaliDate } from "@/utils/formatToman";

export function WorkExtensionCard({ ticket, deadline, version }: {
  ticket: string;
  deadline?: string;
  version?: { number: number; deadline?: string; nextDeadline?: string };
}) {
  const [scope, setScope] = useState<"project" | "version">("project");
  const [proposed, setProposed] = useState("");
  const [reason, setReason] = useState("");
  const stage = scope === "version" ? version : undefined;
  const current = stage?.deadline ?? (scope === "project" ? deadline : undefined);
  const scopeLabel = stage ? `نسخه ${stage.number.toLocaleString("fa-IR")}` : "کل پروژه";
  const issue = proposed && current && proposed <= current
    ? "مهلت پیشنهادی باید بعد از مهلت فعلی باشد."
    : stage && proposed && ((deadline && proposed > deadline) || (stage.nextDeadline && proposed > stage.nextDeadline))
      ? "مهلت پیشنهادی نباید از مهلت پروژه یا نسخه بعدی عبور کند."
      : "";
  const ready = Boolean(current && isValidISODate(proposed) && !issue && reason.trim());

  function choose(next: "project" | "version") {
    setScope(next);
    setProposed("");
  }

  return (
    <details className="ag-management-card">
      <summary><span className="ag-management-icon"><CalendarDays size={17}/></span><span>تمدید ددلاین</span><ChevronDown className="ag-management-chevron" size={17}/></summary>
      <div className="ag-management-form">
        <div className="flex flex-wrap gap-2" role="group" aria-label="محدوده تمدید">
          <button type="button" className={`ag-btn ${scope === "project" ? "" : "secondary"}`} aria-pressed={scope === "project"} onClick={() => choose("project")}>کل پروژه</button>
          <button type="button" className={`ag-btn ${scope === "version" ? "" : "secondary"}`} aria-pressed={scope === "version"} disabled={!version?.deadline} onClick={() => choose("version")}>نسخه جاری</button>
        </div>
        <div className="ag-management-current"><span>مهلت فعلی</span><strong>{current ? formatJalaliDate(current) : "—"}</strong></div>
        <label className="ag-management-field">مهلت پیشنهادی<JalaliDatePicker value={proposed} onChange={setProposed}/></label>
        {issue && <p role="alert" className="text-caption text-error">{issue}</p>}
        <label className="ag-management-field">دلیل تمدید<textarea maxLength={2000} value={reason} onChange={event => setReason(event.target.value)}/></label>
        <p className="ag-management-help">درخواست تمدید همکاری کاری از طریق تیکت پشتیبانی پیگیری می‌شود.</p>
        {ready ? <Link className="ag-btn secondary" to={ticket}
          state={{ draftMessage: `درخواست تمدید ${scopeLabel}\nمهلت فعلی: ${current}\nمهلت پیشنهادی: ${proposed}\nدلیل: ${reason.trim()}` }}>ادامه به ثبت تیکت</Link>
          : <button type="button" className="ag-btn secondary" disabled>ادامه به ثبت تیکت</button>}
      </div>
    </details>
  );
}
