import type { ComponentProps, ReactNode } from "react";
import { ChevronDown, Download, FileCheck2, FileText } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Checkbox } from "@/components/ui/Checkbox";
import { DeliveryFilePicker } from "./DeliveryFilePicker";

export function DeliveryActionDialog({ title, children, busy, disabled, error, submitLabel, onClose, onSubmit }: {
  title: string;
  children: ReactNode;
  busy: boolean;
  disabled?: boolean;
  error?: string;
  submitLabel: string;
  onClose: () => void;
  onSubmit: () => void;
}) {
  return <Dialog isOpen title={title} placement="center" onClose={onClose} isDismissible={!busy} showCloseButton={false}>
    <form className="flex flex-col gap-4" onSubmit={event => {
      event.preventDefault();
      if (!busy && !disabled) onSubmit();
    }}>
      {children}
      {error && <p role="alert" className="text-error text-caption">{error}</p>}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" disabled={busy} onClick={onClose}>انصراف</Button>
        <Button type="submit" loading={busy} disabled={busy || disabled}>{submitLabel}</Button>
      </div>
    </form>
  </Dialog>;
}

export function DeliveryDetails({ label, children }: { label?: string; children: ReactNode }) {
  return <details className="ag-delivery-details">
    <summary>
      <span>جزئیات تحویل</span>
      {label && <small>{label}</small>}
      <span className="ag-delivery-details-toggle"><ChevronDown size={18} aria-hidden="true"/></span>
    </summary>
    <div className="ag-delivery-details-body">{children}</div>
  </details>;
}

export function DeliverySection({ children }: { children: ReactNode }) {
  return <section className="ag-delivery-review ag-delivery-section">
    <div className="ag-heading"><FileCheck2/><h2>تحویل کار و اصلاحات</h2></div>
    <div className="flex flex-col gap-3">{children}</div>
  </section>;
}

export function DeliveryPrimaryAction({ children, disabled, onClick, secondary = false }: {
  children: ReactNode;
  disabled?: boolean;
  onClick: () => void;
  secondary?: boolean;
}) {
  return <div className="flex justify-end">
    <button type="button" className={secondary ? "ag-btn secondary" : "ag-btn"} aria-haspopup="dialog"
      disabled={disabled} onClick={onClick}>{children}</button>
  </div>;
}

export function DeliverySubmissionDialog({
  revised, external, onExternalChange, files, onFilesChange, note, onNoteChange,
  noteRequired = false, externalLinks, busy, disabled, error, onSubmit, onClose,
}: Pick<ComponentProps<typeof DeliveryActionDialog>, "busy" | "disabled" | "error" | "onSubmit" | "onClose"> & {
  revised: boolean;
  external: boolean;
  onExternalChange: (value: boolean) => void;
  files: File[];
  onFilesChange: (files: File[]) => void;
  note: string;
  onNoteChange: (value: string) => void;
  noteRequired?: boolean;
  externalLinks?: ReactNode;
}) {
  const usesLinks = external && externalLinks != null;
  return <DeliveryActionDialog title={revised ? "ارسال نسخه اصلاح‌شده" : "ارسال خروجی نسخه"}
    busy={busy} disabled={disabled} error={error} submitLabel={external && !usesLinks ? "ارسال مدرک تحویل" : "ارسال خروجی"}
    onSubmit={onSubmit} onClose={onClose}>
    <Checkbox label="ارسال خارج از سامانه" checked={external} disabled={busy} onChange={event => onExternalChange(event.target.checked)}/>
    {external && !usesLinks && <p className="text-caption text-text-secondary">برای ثبت تحویل، مدرک ارسال مانند رسید یا تصویر پیام را پیوست کنید تا کارفرما آن را بررسی کند.</p>}
    {usesLinks ? externalLinks : <DeliveryFilePicker files={files} onChange={onFilesChange} disabled={busy} label={external ? "مدرک تحویل" : "فایل خروجی"}/>}
    <label className="ag-comment-editor">
      <span className="text-label font-bold">{noteRequired ? "توضیحات ارسال" : "توضیحات ارسال (اختیاری)"}</span>
      <textarea rows={3} required={noteRequired} maxLength={noteRequired ? 5000 : 1000}
        value={note} disabled={busy} onChange={event => onNoteChange(event.target.value)}
        placeholder={noteRequired ? "گزارش فعالیت و نتیجهٔ تحویل را بنویسید." : "اگر نکته‌ای دربارهٔ فایل یا نحوهٔ تحویل هست، اینجا بنویسید."}/>
    </label>
  </DeliveryActionDialog>;
}

export function DeliveryAttachment({ name, disabled, onDownload }: {
  name: string;
  disabled?: boolean;
  onDownload: () => void;
}) {
  const label = `دانلود ${name}`;
  return <div className="ag-delivery-attachment">
    <FileText size={17} aria-hidden="true"/>
    <bdi>{name}</bdi>
    <button type="button" className="ag-delivery-download" disabled={disabled}
      aria-label={label} title={label} onClick={onDownload}>
      <Download size={18} aria-hidden="true"/>
    </button>
  </div>;
}

export function DeliveryReviewActions({ disabled, onCorrection, onApproval }: {
  disabled?: boolean;
  onCorrection: () => void;
  onApproval: () => void;
}) {
  return <div className="ag-delivery-review">
    <DeliveryActionPair
      correction={<button type="button" className="ag-btn secondary" aria-haspopup="dialog" disabled={disabled} onClick={onCorrection}>درخواست اصلاح</button>}
      approval={<button type="button" className="ag-btn" aria-haspopup="dialog" disabled={disabled} onClick={onApproval}>تأیید خروجی</button>}/>
  </div>;
}

export function DeliveryActionPair({ correction, approval, align = "center" }: {
  correction: ReactNode;
  approval: ReactNode;
  align?: "center" | "end";
}) {
  return <div dir="rtl" className={`flex flex-wrap items-center gap-2 ${align === "end" ? "justify-end" : "justify-center"}`}>
    {correction}
    {approval}
  </div>;
}

export function DeliveryFeedback({ title, comment, deadline, correction = false }: {
  title: string;
  comment?: string;
  deadline?: string;
  correction?: boolean;
}) {
  return <div className={`ag-delivery-feedback${correction ? " correction" : ""}`}>
    <strong>{title}</strong>
    {comment && <p>{comment}</p>}
    {deadline && <div className="mt-1 text-caption">مهلت اصلاح: {deadline}</div>}
  </div>;
}
