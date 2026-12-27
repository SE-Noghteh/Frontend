import { Clock3, Info, Pencil } from "lucide-react";
import { StatusChip } from "@/components/ui/StatusChip";
import type { TicketStatus as Status } from "@/types/Ticket/ticket";

export function TicketStatus({ status }: { status: Status }) {
  if (status === "answered") return <StatusChip tone="warning" icon={<Pencil size={13} aria-hidden="true"/>}>منتظر پاسخ شما</StatusChip>;
  if (status === "closed") return <StatusChip tone="neutral" icon={<Clock3 size={13} aria-hidden="true"/>}>بسته</StatusChip>;
  return <StatusChip tone="info" icon={<Info size={13} aria-hidden="true"/>}>در حال بررسی</StatusChip>;
}
