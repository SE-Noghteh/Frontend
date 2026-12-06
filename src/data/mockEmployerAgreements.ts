import type { AgreementScenario, EmployerAgreement } from "@/types/Agreement/agreement";

const base: EmployerAgreement = {
  id: "mock-agreement-1",
  adId: "mock-1",
  title: "طراحی پست‌های پاییز",
  applicantName: "سارا محمدی",
  applicantInitial: "س",
  applicantAge: 16,
  applicantRole: "طراح گرافیک",
  requiresParentApproval: true,
  status: "awaiting_job_seeker_approval",
  scenario: "awaiting-jobseeker",
  amount: 2_400_000,
  heldAmount: 2_400_000,
  deliveryDate: "1405/09/10",
  deliverables: "۱۰ پست · ۱۰ استوری",
  description: "طراحی مجموعه محتوای پاییزی برای شبکه‌های اجتماعی برند، همراه با فایل‌های قابل‌ویرایش.",
  parentName: "مریم رضایی",
  versions: [
    { id: "v1", number: 1, actor: "employer", amount: 2_400_000, deliveryDate: "1405/09/10", isCurrent: false },
    { id: "v2", number: 2, actor: "employer", amount: 2_400_000, deliveryDate: "1405/09/10", isCurrent: true },
  ],
};

const statusFor: Record<AgreementScenario, EmployerAgreement["status"]> = {
  "awaiting-jobseeker": "awaiting_job_seeker_approval", "editing-terms": "awaiting_job_seeker_approval", "awaiting-parent": "awaiting_parent_approval",
  payment: "awaiting_employer_payment", "insufficient-balance": "awaiting_employer_payment", "payment-failed": "awaiting_employer_payment", "payment-cancelled": "awaiting_employer_payment", "payment-held": "scheduled",
  "in-progress": "in_progress", late: "in_progress", "delivery-review": "in_progress", "revision-requested": "in_progress", "revision-progress": "in_progress", "revision-history": "in_progress",
  payout: "in_progress", completed: "completed", "dispute-review": "in_progress", "dispute-split": "completed", "dispute-refund": "cancelled", "cancel-dialog": "awaiting_job_seeker_approval", "cancel-settlement": "cancelled_by_employer", "cancelled-by-seeker": "cancelled",
  "seeker-change-requested": "awaiting_job_seeker_approval", "seeker-change-rejected": "awaiting_job_seeker_approval", "seeker-counter-offer": "awaiting_job_seeker_approval", "internship-unpaid": "in_progress", "internship-paid": "in_progress", "internship-completed": "completed",
};

export function mockEmployerAgreement(scenario: AgreementScenario = "awaiting-jobseeker"): EmployerAgreement {
  const isInternship = scenario.startsWith("internship-");
  return {
    ...base,
    scenario,
    status: statusFor[scenario],
    title: isInternship ? "کارآموزی طراحی گرافیک" : base.title,
    amount: scenario === "internship-unpaid" ? 0 : base.amount,
    requiresParentApproval: scenario === "payment" ? false : base.requiresParentApproval,
    versions: base.versions.map((version) => ({ ...version })),
  };
}
