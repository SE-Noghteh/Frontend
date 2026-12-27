import { isNegotiating } from "@/components/features/Agreement/model";

type Role = "employer" | "seeker";

export function isUnpaidInternship(paymentMode: string | undefined, amount: number | undefined) {
  return paymentMode === "unpaid" || (paymentMode == null && amount === 0);
}

const executionStatuses = new Set([
  "awaiting_employer_payment", "awaiting_work_funding", "scheduled", "in_progress", "completed",
]);

export function internshipInWorkspace(status: string, unpaid: boolean) {
  return executionStatuses.has(status) || (unpaid && isNegotiating(status));
}

export function internshipWorkspaceUrl(role: Role, postingId: string, contractId: string) {
  return `/${role}/internships/${encodeURIComponent(postingId)}/${encodeURIComponent(contractId)}`;
}

export function internshipAgreementUrl(role: Role, postingId: string, contractId: string) {
  if (role === "seeker") return `/seeker/agreements/${encodeURIComponent(contractId)}`;
  const query = new URLSearchParams({ source: "backend", kind: "internship", contractId });
  return `/employer/agreements/${encodeURIComponent(postingId)}?${query}`;
}
