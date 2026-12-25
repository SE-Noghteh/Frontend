import { useState, useRef } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { AdFormField } from "@/components/features/EmployerCreateAd/AdFormField";
import { hasFieldErrors, receiptErrors } from "./validation";
import { tehranDay } from "@/services/Employer/internshipPlan";

export type ExternalReceipt = { channel: "onsite" | "external"; receivedOn: string; description: string };
const channelLabels: Record<ExternalReceipt["channel"], string> = {
  onsite: "تحویل حضوری",
  external: "ارسال خارج از پلتفرم",
};

export function ExternalReceiptDialog({ onsite, startDate, onClose, onSubmit }: { onsite: boolean; startDate?: string; onClose: () => void; onSubmit: (receipt: ExternalReceipt) => boolean | Promise<boolean> }) {
  const [channel, setChannel] = useState<ExternalReceipt["channel"]>(onsite ? "onsite" : "external");
  const [receivedOn, setReceivedOn] = useState(tehranDay);
  const [description, setDescription] = useState("");
  const [busy,setBusy]=useState(false);
  const lock=useRef(false);
  const [submitted, setSubmitted] = useState(false);
  const errors: Partial<ReturnType<typeof receiptErrors>> = submitted ? receiptErrors(receivedOn, description, tehranDay(), startDate) : {};
  return (
    <Dialog showCloseButton={false} isOpen title="ثبت دریافت خروجی" onClose={onClose} isDismissible={!busy}>
      <form noValidate className="flex flex-col gap-4" onSubmit={async e => {
        e.preventDefault();
        if(lock.current)return;
        setSubmitted(true);
        if (hasFieldErrors(receiptErrors(receivedOn, description, tehranDay(), startDate))) return;
        lock.current=true;setBusy(true);
        try { if (await onSubmit({ channel, receivedOn, description: description.trim() })) onClose(); } finally {lock.current=false;setBusy(false);}
      }}>
        <div className="text-label leading-7 text-text-secondary">اگر خروجی را حضوری یا از راه دیگری دریافت کرده‌اید، جزئیات دریافت را ثبت کنید تا بتوانید آن را بررسی کنید.</div>
        <AdFormField
          label="روش دریافت"
          type="select"
          options={Object.values(channelLabels)}
          value={channelLabels[channel]}
          onChange={label => {
            const selected = (Object.keys(channelLabels) as ExternalReceipt["channel"][]).find(key => channelLabels[key] === label);
            if (selected) setChannel(selected);
          }}
        />
        <AdFormField label="تاریخ دریافت" type="date" value={receivedOn} onChange={setReceivedOn} error={errors.receivedOn} />
        <AdFormField label="شرح خروجی دریافت‌شده" type="textarea" rows={4} required maxLength={2000} value={description} onChange={setDescription} error={errors.description} />
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" disabled={busy} onClick={onClose}>انصراف</Button>
          <Button type="submit" className="flex-1" disabled={busy} loading={busy}>ثبت دریافت</Button>
        </div>
      </form>
    </Dialog>
  );
}
