export type AgreementStatus =
  | "awaiting_job_seeker_approval"
  | "awaiting_parent_approval"
  | "awaiting_employer_payment"
  | "scheduled"
  | "in_progress"
  | "job_seeker_rejected"
  | "parent_rejected"
  | "cancelled_by_employer"
  | "expired"
  | "completed"
  | "cancelled";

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
  actor: "employer" | "seeker";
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
  requiresParentApproval: boolean;
  status: AgreementStatus;
  scenario: AgreementScenario;
  amount: number;
  heldAmount: number;
  deliveryDate: string;
  startDate?: string;
  workMode?: "online" | "onsite" | "hybrid";
  employerId?: number;
  createdAt?: string;
  updatedAt?: string;
  deliverables: string;
  description: string;
  versions: AgreementVersion[];
  parentName?: string;
  parentNote?: string;
  paymentUrl?: string;
  paymentStatus?: "pending" | "failed" | "held" | "simulated" | "requires_reconciliation";
}
