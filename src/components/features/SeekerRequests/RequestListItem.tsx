import { CheckCircle2 } from "lucide-react";
import { ApplicationStatusChip } from "@/components/features/SeekerRequests/RequestStatusChips";
import { StatusChip } from "@/components/ui/StatusChip";
import { needsSeekerDecision, requestDecisionLabel } from "@/services/Seeker/seekerRequestLifecycle";
import { ButtonLink } from "@/components/ui/Button";
import type { SeekerApplicationView } from "@/hooks/useSeekerCollaboration";
import { useOpportunity } from "@/hooks/useOpportunity";
import { formatJalaliDate } from "@/utils/formatToman";

interface RequestListItemProps {
  request: SeekerApplicationView;
}

export function RequestListItem({ request }: RequestListItemProps) {
  const opportunity = useOpportunity(request.sourceOpportunityId);
  const employerName = opportunity.data?.employerName;
  const needsDecision = needsSeekerDecision(request);
  const label = requestDecisionLabel(request);
  return (
    <article className="rounded-2xl border border-border-soft bg-white p-4 shadow-[0_2px_10px_rgba(38,35,33,0.04)] md:px-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-body leading-7 font-bold text-text-primary md:text-card-title">{request.title}</h3>
          <p className="mt-0.5 text-caption text-text-secondary">
            {employerName ? `${employerName} · ` : ""}ارسال {formatJalaliDate(request.sentAt)}
          </p>
        </div>
        {label ? <StatusChip tone={request.contractStatus==="job_seeker_rejected"?"error":needsDecision?"peach":"warning"} className="max-w-[60%] whitespace-normal leading-5">{label}</StatusChip> : <ApplicationStatusChip status={request.status} />}
      </div>

      <div className="mt-3 flex flex-nowrap items-center justify-between gap-2">
        {needsDecision && (
          <div role="status" className="inline-flex min-w-0 items-center gap-1 rounded-lg bg-peach-8 px-2 py-1.5 text-peach-2">
            <CheckCircle2 size={14} className="shrink-0" aria-hidden="true" />
            <p className="whitespace-nowrap text-xs leading-5 font-medium">درخواست پذیرفته شد</p>
          </div>
        )}
        <ButtonLink to={`/seeker/requests/${request.id}`} variant={needsDecision?"primary":"secondary"} size="sm" className="ms-auto min-w-28 shrink-0 whitespace-nowrap">
          {needsDecision?"بررسی و تأیید شرایط":"مشاهده جزئیات"}
        </ButtonLink>
      </div>
    </article>
  );
}
