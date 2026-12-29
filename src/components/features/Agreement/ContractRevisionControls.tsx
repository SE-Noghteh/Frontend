import { Check, MessageCircle, Pencil, X } from "lucide-react";
import type { ReactNode } from "react";

export function RevisionEditButton({ label, open, disabled, onClick }: {
  label: string;
  open: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return <button type="button" className="ag-icon" disabled={disabled} aria-pressed={open}
    aria-label={(open ? "پایان ویرایش " : "ویرایش ") + label} onClick={onClick}>
    {open ? <Check size={16}/> : <Pencil size={16}/>}
  </button>;
}

export function RevisionComment({ children, title = "درخواست اصلاح کارجو", pending = false }: {
  children: ReactNode;
  title?: string;
  pending?: boolean;
}) {
  return <div className={pending ? "ag-comment ag-revision-comment ag-revision-comment-pending" : "ag-comment ag-revision-comment"}>
    <p className="ag-revision-title"><MessageCircle size={14} aria-hidden="true"/> {title}</p>
    {children}
  </div>;
}

export function RevisionAction({ kind, disabled, pressed, onClick }: {
  kind: "edit" | "reject";
  disabled?: boolean;
  pressed?: boolean;
  onClick?: () => void;
}) {
  const edit = kind === "edit";
  return <button type="button" className={edit ? "ag-revision-action ag-revision-action-edit" : "ag-revision-action"}
    disabled={disabled} aria-pressed={pressed} onClick={onClick}>
    {edit ? <Pencil size={14} aria-hidden="true"/> : <X size={14} aria-hidden="true"/>}
    {edit ? "اعمال اصلاح" : "رد با دلیل"}
  </button>;
}
