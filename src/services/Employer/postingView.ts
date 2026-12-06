import type { EmployerAd, EmployerAdStatus } from "@/types/Employer/employer";
import type { EmployerPostingSummary, PostingReview } from "./postingApi";
import { postingToForm } from "./postingForm";

export function normalizePostingStatus(status: string): EmployerAdStatus {
  const known: EmployerAdStatus[] = ["published", "collaboration", "expired", "closed"];
  return known.includes(status as EmployerAdStatus) ? status as EmployerAdStatus : "unknown";
}

export function summaryToAd(item: EmployerPostingSummary): EmployerAd {
  return {
    id: String(item.id), title: item.title, kind: item.opportunity_type,
    status: normalizePostingStatus(item.status), createdAt: item.published_at || item.created_at,
    deadline: item.apply_deadline ?? "", applicants: [], applicantsCount: 0,
    newApplicantsCount: 0, source: "backend",
  };
}

export function reviewToAd(posting: PostingReview): EmployerAd {
  const form = postingToForm(posting);
  return {
    id: String(posting.id), title: posting.title, kind: posting.details.opportunity_type,
    status: normalizePostingStatus(posting.status), createdAt: posting.created_at,
    deadline: form.deadline, applicants: [], applicantsCount: 0, newApplicantsCount: 0,
    description: form.description, category: form.category, skills: form.skills,
    // Swagger stores one overall skill level, not an individual level per skill.
    skillLevels: {}, overallSkillLevel: posting.details.skill_level,
    deliverables: form.deliverables, deliveryFormat: form.deliveryFormat,
    startDate: form.kind === "work" ? form.startDate : undefined,
    deliveryDate: form.deliveryDate, budget: form.budget.trim() ? Number(form.budget) : undefined,
    collaborationMode: form.collaborationMode, ageRange: form.ageRange || (Number.isFinite(posting.details.minimum_age) && Number.isFinite(posting.details.maximum_age) ? `${posting.details.minimum_age.toLocaleString("fa-IR")} تا ${posting.details.maximum_age.toLocaleString("fa-IR")} سال` : undefined),
    internshipDuration: form.internshipDuration, weeklyHours: form.weeklyHours,
    hasAllowance: form.hasAllowance, internshipPaymentMode: form.internshipPaymentMode, source: "backend",
  };
}
