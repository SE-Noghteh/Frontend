import type { ServerPaymentMode } from "@/services/Employer/agreementWorkflowApi";
export type EmployerSkillLevel = "beginner" | "intermediate" | "advanced";
export type EmployerAdKind = "work" | "internship";
export type EmployerAdStatus = "published" | "collaboration" | "expired" | "closed" | "unknown";
export type EmployerAdsTab = "all" | "published" | "collaboration" | "inactive";
export type EmployerAdsSort = "newest" | "oldest" | "most-applicants";
export interface EmployerApplicant { id: string; name: string; avatar?: string; }
export interface EmployerAd {
  id: string;
  title: string;
  kind: EmployerAdKind;
  status: EmployerAdStatus;
  createdAt: string;
  deadline: string;
  applicantsCount: number;
  newApplicantsCount: number;
  applicantSummaryState?: "ready" | "loading" | "error";
  applicants: EmployerApplicant[];
  description?: string;
  category?: string;
  skills?: string[];
  skillLevels?: Partial<Record<string, EmployerSkillLevel>>;
  attachments?: File[];
  deliverables?: string;
  deliveryFormat?: string;
  startDate?: string;
  deliveryDate?: string;
  budget?: number;
  collaborationMode?: string;
  ageRange?: string;
  internshipDuration?: string;
  weeklyHours?: string;
  hasAllowance?: boolean;
  internshipPaymentMode?: ServerPaymentMode;
  source?: "backend" | "mock";
  activeAgreementId?: string;
  collaborationId?: string;
  overallSkillLevel?: EmployerSkillLevel;
}
