import { useState, type FormEvent } from "react";
import { AdFormField } from "@/components/features/EmployerCreateAd/AdFormField";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { formatJalaliDate } from "@/utils/formatToman";
import { isValidISODate } from "@/utils/dateValidation";
import { decodePlan, encodePlan, generalOutput, hasDeliveryPlan } from "./deliveryPlan";

type Props = {
  deadline: string;
  deliverables: string;
  onClose: () => void;
  onSubmit: (deadline: string, deliverables: string, reason: string) => Promise<boolean>;
};

export function InternshipDeadlineDialog({ deadline, deliverables, onClose, onSubmit }: Props) {
  const stages = hasDeliveryPlan(deliverables) ? decodePlan(deliverables) : [];
  const [scope, setScope] = useState("all");
  const [date, setDate] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const index = Number(scope);
  const selected = scope === "all" ? undefined : stages[index];
  const current = selected?.deadline ?? deadline;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    if (!isValidISODate(date) || date <= current || !reason.trim()) {
      setError("مهلتی بعد از موعد فعلی و دلیل تمدید را وارد کنید.");
      return;
    }
    const upperBound = stages[index + 1]?.deadline || deadline;
    if (selected && date > upperBound) {
      setError("مهلت نسخه باید پیش از مهلت نسخه بعدی یا پایان دوره باشد.");
      return;
    }
    setError("");
    setPending(true);
    const revised = selected
      ? encodePlan(stages.map((stage, i) => i === index ? { ...stage, deadline: date } : stage), generalOutput(deliverables))
      : deliverables;
    try {
      const saved = await onSubmit(selected ? deadline : date, revised, reason.trim());
      if (!saved) setError("ثبت درخواست تمدید ناموفق بود. وضعیت همکاری را دوباره بررسی کنید.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog isOpen title="تمدید مهلت تحویل" onClose={onClose} isDismissible={!pending}>
      <form className="space-y-4" onSubmit={submit}>
        {stages.length > 0 && <label className="grid gap-1 text-label">
          محدوده تمدید
          <select className="rounded-lg border border-border-soft p-2" value={scope} disabled={pending}
            onChange={event => { setScope(event.target.value); setDate(""); setError(""); }}>
            <option value="all">کل دوره</option>
            {stages.map((stage, i) => <option key={i} value={i}>نسخه {(i + 1).toLocaleString("fa-IR")} · {stage.title}</option>)}
          </select>
        </label>}
        <p className="text-caption">مهلت فعلی {formatJalaliDate(current)}</p>
        <AdFormField label="مهلت پیشنهادی" type="date" value={date} onChange={setDate} disabled={pending} />
        <AdFormField label="دلیل تمدید" type="textarea" rows={3} value={reason} onChange={setReason} maxLength={1000} disabled={pending} required />
        {error && <p role="alert" className="text-caption text-error">{error}</p>}
        <div className="flex gap-2">
          <Button variant="secondary" disabled={pending} onClick={onClose}>انصراف</Button>
          <Button type="submit" loading={pending} disabled={pending}>ارسال درخواست</Button>
        </div>
      </form>
    </Dialog>
  );
}
