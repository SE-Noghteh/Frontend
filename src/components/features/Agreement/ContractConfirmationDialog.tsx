import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";

export function ContractConfirmationDialog({ title, message, confirmLabel, busy, disabled, error, onClose, onConfirm }: {
  title: string;
  message: string;
  confirmLabel: string;
  busy: boolean;
  disabled?: boolean;
  error?: ReactNode;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return <Dialog isOpen title={title} placement="center" showCloseButton={false} onClose={onClose} isDismissible={!busy}>
    <form className="flex flex-col gap-4" onSubmit={event => {
      event.preventDefault();
      if (!busy && !disabled) onConfirm();
    }}>
      <p className="text-label leading-7 text-text-secondary">{message}</p>
      {error}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" disabled={busy} onClick={onClose} autoFocus>انصراف</Button>
        <Button type="submit" color="error" loading={busy} disabled={busy || disabled}>{confirmLabel}</Button>
      </div>
    </form>
  </Dialog>;
}
