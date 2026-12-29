import { isNegotiating } from "@/components/features/Agreement/model";
import type { CollaborationStepState } from "@/components/features/Collaboration/CollaborationStepper";

type Role = "employer" | "seeker";

export function isUnpaidInternship(paymentMode: string | undefined, amount: number | undefined) {
  return paymentMode === "unpaid" || (paymentMode == null && amount === 0);
}

const executionStatuses = new Set([
  "awaiting_employer_payment", "awaiting_work_funding", "scheduled", "in_progress", "completed",
]);

const endedStatuses = new Set([
  "cancelled", "cancelled_by_employer", "cancelled_by_job_seeker", "job_seeker_rejected", "parent_rejected", "expired",
]);

export function internshipInWorkspace(status: string, unpaid: boolean) {
  return executionStatuses.has(status) || (unpaid && (status === "awaiting_job_seeker_approval" || endedStatuses.has(status)));
}

export function internshipUsesAgreement(status: string | undefined, unpaid: boolean) {
  return isNegotiating(status) && (!unpaid || status !== "awaiting_job_seeker_approval");
}

export function internshipAtStart(status: string) {
  return isNegotiating(status) || status === "awaiting_employer_payment";
}

export function unpaidInternshipStartLabel(status: string) {
  if (status === "awaiting_job_seeker_approval") return "منتظر تأیید شروع توسط کارجو";
  if (status === "awaiting_parent_approval") return "منتظر تأیید شروع توسط والد";
  if (status === "scheduled") return "منتظر تاریخ شروع کارآموزی";
  return "در انتظار شروع کارآموزی";
}

export function unpaidInternshipSteps(status: string, deliveriesApproved = false): CollaborationStepState[] {
  if (endedStatuses.has(status)) return ["failed", "upcoming", "upcoming"];
  if (status === "completed") return ["done", "done", "done"];
  if (status === "scheduled") return ["done", "current", "upcoming"];
  if (status !== "in_progress") return ["current", "upcoming", "upcoming"];
  return deliveriesApproved ? ["done", "done", "current"] : ["done", "current", "upcoming"];
}

export function internshipWorkspaceUrl(role: Role, postingId: string, contractId: string) {
  return `/${role}/internships/${encodeURIComponent(postingId)}/${encodeURIComponent(contractId)}`;
}

export function internshipAgreementUrl(role: Role, postingId: string, contractId: string) {
  if (role === "seeker") return `/seeker/agreements/${encodeURIComponent(contractId)}`;
  const query = new URLSearchParams({ source: "backend", kind: "internship", contractId });
  return `/employer/agreements/${encodeURIComponent(postingId)}?${query}`;
}
