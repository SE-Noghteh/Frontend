import { StatusChip } from "@/components/ui/StatusChip";
import { ButtonLink } from "@/components/ui/Button";
import { RequestNextStep } from "./RequestNextStep";
import { presentRequest } from "@/services/Seeker/requestPresentation";
import type { SeekerApplicationView } from "@/hooks/useSeekerCollaboration";
import { useOpportunity } from "@/hooks/useOpportunity";
import { formatJalaliDate } from "@/utils/formatToman";
import { internshipInWorkspace, internshipWorkspaceUrl, isUnpaidInternship } from "@/features/internship/workspaceRoute";

interface RequestListItemProps { request: SeekerApplicationView }

export function RequestListItem({ request }: RequestListItemProps) {
  const opportunity = useOpportunity(request.sourceOpportunityId);
  const employerName = opportunity.data?.employerName;
  const internship = opportunity.data?.type === "internship" || request.opportunityType === "internship";
  const unpaid = internship && isUnpaidInternship(undefined, opportunity.data?.budget ?? undefined);
  const presentation = presentRequest(request, internship, unpaid);
  const detailPath = internship && request.collabId && internshipInWorkspace(request.contractStatus ?? "", unpaid)
    ? internshipWorkspaceUrl("seeker", request.sourceOpportunityId, request.collabId)
    : `/seeker/requests/${request.id}`;
  return (
    <article className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border-soft bg-white p-4 shadow-[0_2px_10px_rgba(38,35,33,0.04)] md:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-body font-bold leading-7 text-text-primary md:text-card-title">{request.title}</h3>
          <p className="mt-1 text-caption leading-6 text-text-secondary">
            {[employerName, opportunity.data?.type ? (internship ? "کارآموزی" : "همکاری کاری") : undefined, request.sentAt ? `ارسال ${formatJalaliDate(request.sentAt)}` : undefined].filter(Boolean).join(" · ")}
          </p>
        </div>
        <StatusChip tone={presentation.tone} className="max-w-full whitespace-normal leading-5">{presentation.label}</StatusChip>
      </div>
      <RequestNextStep presentation={presentation} compact />
      <div className="flex justify-end border-t border-border-soft pt-3">
        <ButtonLink to={detailPath} variant="secondary" size="sm">
          {detailPath.startsWith("/seeker/internships/") ? "پیگیری کارآموزی" : "مشاهده جزئیات درخواست"}
        </ButtonLink>
      </div>
    </article>
  );
}
