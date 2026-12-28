import type { ServerTerms, ServerWorkflow, ServerSchedule, ServerPaymentMode } from "@/services/Employer/agreementWorkflowApi";

export type AgreementStatus =
  | "awaiting_work_terms"
  | "awaiting_work_terms_approval"
  | "awaiting_work_delivery_plan"
  | "awaiting_work_delivery_plan_review"
  | "awaiting_work_final_approval"
  | "awaiting_work_funding"
  | "awaiting_job_seeker_approval"
  | "awaiting_parent_approval"
  | "awaiting_revisions"
  | "awaiting_signatures"
  | "awaiting_employer_payment"
  | "awaiting_work_terms"
  | "awaiting_work_terms_approval"
  | "awaiting_work_delivery_plan"
  | "awaiting_work_delivery_plan_review"
  | "awaiting_work_final_approval"
  | "awaiting_work_funding"
  | "scheduled"
  | "in_progress"
  | "job_seeker_rejected"
  | "parent_rejected"
  | "cancelled_by_employer"
  | "expired"
  | "completed"
  | "cancelled"
  | "cancelled_by_job_seeker";

export type AgreementScenario =
  | "awaiting-jobseeker"
  | "editing-terms"
  | "awaiting-parent"
  | "payment"
  | "insufficient-balance"
  | "payment-failed"
  | "payment-cancelled"
  | "payment-held"
  | "in-progress"
  | "late"
  | "delivery-review"
  | "revision-requested"
  | "revision-progress"
  | "revision-history"
  | "payout"
  | "completed"
  | "dispute-review"
  | "dispute-split"
  | "dispute-refund"
  | "cancel-dialog"
  | "cancel-settlement"
  | "cancelled-by-seeker"
  | "seeker-change-requested"
  | "seeker-change-rejected"
  | "seeker-counter-offer"
  | "internship-unpaid"
  | "internship-paid"
  | "internship-completed";

export interface AgreementVersion {
  id: string;
  number: number;
  actor: "employer" | "seeker" | "unknown";
  amount: number;
  deliveryDate: string;
  isCurrent: boolean;
}

export interface EmployerAgreement {
  id: string;
  adId?: string;
  title: string;
  applicantName: string;
  applicantInitial: string;
  applicantAge: number;
  applicantRole: string;
  requiresParentApproval?: boolean;
  status: AgreementStatus;
  scenario: AgreementScenario;
  amount: number;
  heldAmount: number;
  deliveryDate: string;
  startDate?: string;
  workMode?: "online" | "onsite" | "hybrid";
  employerId?: number;
  jobSeekerId?: number;
  heldAmountKnown?: boolean;
  createdAt?: string;
  updatedAt?: string;
  deliverables: string;
  description: string;
  versions: AgreementVersion[];
  parentName?: string;
  parentNote?: string;
  opportunityType?: "work" | "internship";
  activeVersionId?: number;
  allowedActions?: string[];
  serverTerms?: ServerTerms;
  serverWorkflow?: ServerWorkflow;
  paymentSchedule?: ServerSchedule;
  paymentMode?: ServerPaymentMode;
  deliveryStatus?: string;
  disputeStatus?: string;
  settlementStatus?: string;
  seekerDecisionDeadline?: string;
  parentDecisionDeadline?: string;
  paymentDeadline?: string;
  deliveryOverdue?: boolean;
  paymentUrl?: string;
  paymentStatus?: "pending" | "failed" | "held" | "simulated" | "requires_reconciliation";
}
