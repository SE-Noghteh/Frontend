import type { ServerVersion } from "@/services/Employer/agreementWorkflowApi";
import type { EmployerAgreement } from "@/types/Agreement/agreement";

// Contract consent is distinct from signup/identity approval. Only an approval
// for the active version counts; a linked or admin-approved parent is not consent.
export type ParentConsent = "not-required" | "unknown" | "pending" | "approved" | "rejected";
export const afterSeekerApproval = ["awaiting_employer_payment", "scheduled", "in_progress", "completed"];
export function parentConsent(required: boolean | undefined, status: string, versionId?: number, versions?: ServerVersion[], profileRequiresParent?: boolean): ParentConsent {
  const active = versions?.find(v => v.id === versionId);
  const parent = active?.approvals?.filter(a => a.role === "parent").at(-1);
  if (status === "parent_rejected" || parent?.decision === "reject" || parent?.decision === "rejected") return "rejected";
  if (status === "awaiting_parent_approval") return "pending";
  if (parent?.decision === "approve" || parent?.decision === "approved") return "approved";
  if (required === true || profileRequiresParent === true) return "pending";
  if (required === false) return "not-required";
  return "unknown";
}
export function parentPaymentAllowed(agreement: EmployerAgreement): boolean {
  if (agreement.serverWorkflow?.change_requests?.some(c => ["awaiting_parent", "awaiting_parent_approval"].includes(c.status ?? ""))) return false;
  const consent = parentConsent(agreement.requiresParentApproval, agreement.status, agreement.activeVersionId, agreement.serverWorkflow?.versions);
  return afterSeekerApproval.includes(agreement.status) && (consent === "approved" || consent === "not-required");
}
export const parentPaymentError = "تا دریافت تأیید معتبر والد برای نسخه فعال قرارداد یا مشخص شدن عدم نیاز به تأیید، پرداخت مجاز نیست.";
export const parentConsentLabels: Record<ParentConsent, string> = {
  "not-required": "نیاز ندارد", unknown: "نامشخص", pending: "در انتظار تأیید والد", approved: "تأیید شده توسط والد", rejected: "رد شده توسط والد",
};
