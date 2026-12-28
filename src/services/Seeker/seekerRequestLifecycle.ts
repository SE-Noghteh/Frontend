import type { SeekerApplicationView } from "@/hooks/useSeekerCollaboration";
import type { CollaborationCard } from "./seekerCollaborationApi";
import type { AgreementStatus } from "@/types/Agreement/agreement";

// Contract existence alone does not mean the job seeker accepted it.
export function isRequestPhase(status?: AgreementStatus): boolean {
  return !status || status === "awaiting_job_seeker_approval" || status === "job_seeker_rejected";
}
export function requestContractStatus(request: SeekerApplicationView, cards: readonly CollaborationCard[] = []): AgreementStatus | undefined {
  return cards.find(card => String(card.contract_id) === request.collabId)?.status ?? request.contractStatus;
}
export function withContractState(request: SeekerApplicationView, cards: readonly CollaborationCard[] = []): SeekerApplicationView {
  const card=cards.find(item=>String(item.contract_id)===request.collabId);
  return {...request,opportunityType:card?.opportunity_type??request.opportunityType,contractStatus:requestContractStatus(request,cards),pendingParentChange:card?.pendingParentChange,pendingChange:card?.pendingChange};
}
export function needsSeekerDecision(request: SeekerApplicationView): boolean {
  return !request.pendingChange && !!request.collabId && (["awaiting_job_seeker_approval","awaiting_work_terms_approval","awaiting_work_delivery_plan_review","awaiting_work_final_approval"].includes(request.contractStatus??"") || (!request.contractStatus && (request.status === "selected" || request.status === "negotiating")));
}
export function isFinishedCollaboration(card: CollaborationCard): boolean {
  return !!card.settlementPreview || ["completed", "parent_rejected", "cancelled", "cancelled_by_employer", "cancelled_by_job_seeker", "expired"].includes(card.status);
}
export function requestDecisionLabel(request: SeekerApplicationView): string | undefined {
  if (request.contractStatus === "job_seeker_rejected") return "شرایط همکاری را نپذیرفتید";
  if (request.pendingParentChange) return "در انتظار تأیید والد برای تغییر شرایط";
  if (request.pendingChange) return "در حال بررسی تغییر شرایط";
  if (needsSeekerDecision(request)) return "پذیرفته‌شده؛ نیازمند تأیید شما";
}
