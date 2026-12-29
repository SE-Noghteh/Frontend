import { StatusChip, type StatusTone } from "@/components/ui/StatusChip";
import { workLabel } from "@/services/Collaboration/workApi";

export function AgreementStatusChip({ status, label }: { status: string; label?: string }) {
  let tone: StatusTone = "neutral";
  if (status.startsWith("awaiting_")) tone = "warning";
  else if (status === "completed" || status === "in_progress") tone = "success";
  else if (status === "scheduled") tone = "info";
  else if (status === "expired" || status.endsWith("_rejected") || status.startsWith("cancelled")) tone = "error";

  return <StatusChip tone={tone} className="w-fit px-3 py-1.5 text-caption ring-1 ring-current/25">{label ?? workLabel(status)}</StatusChip>;
}
