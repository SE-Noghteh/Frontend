/** Domain types of the job-seeker dashboard. */

export type SeekerAdKind = "work" | "internship";
export type SeekerAdCategory = "design" | "video" | "programming" | "other";
export type SeekerAdsTab =
  | "all"
  | "recommended"
  | "work"
  | "internship"
  | "saved";
export type SeekerAdsSort = "newest" | "deadline" | "match" | "highest";
export type BudgetBucket = "under1" | "from1to3" | "over3";

export type AdApplicationState =
  | "open"
  | "sentToEmployer"
  | "expired";

export type RequestParentStatus =
  | "approved"
  | "pending"
  | "rejected"
  | "notRequired";

export type RequestEmployerStatus =
  | "accepted"
  | "reviewing"
  | "rejectedByEmployer";

export type RequestTab =
  | "all"
  | "reviewing"
  | "accepted"
  | "rejected";

export interface SeekerAdFile {
  name: string;
  meta: string;
  url?: string;
}

export interface SeekerAd {
  id: string;
  title: string;
  kind: SeekerAdKind;
  category: SeekerAdCategory;
  employerName?: string;
  employerAvatarUrl?: string;
  employerInitial: string;
  employerCollabsCount?: number;
  budget?: number;
  stipend?: number;
  matchPercent?: number;
  minAge?: number;
  maxAge?: number;
  recommendationReasons?: ("skill" | "age")[];
  deadline: string;
  publishedAt: string;
  saved: boolean;
  description?: string;
  skills: string[];
  deliverables?: string;
  deliveryFormat?: string;
  files?: SeekerAdFile[];
  collabDuration?: string;
  applicantsCount?: number;
  application: AdApplicationState;

  /** Raw backend opportunity id when this record is stored for a mock request. */
  sourceOpportunityId?: string;
  detailPath?: string;
}

export interface SeekerRequest {
  id: string;
  adId: string;
  title: string;
  employerName?: string;
  employerAvatarUrl?: string;
  sentAt: string;
  message: string;
  employerStatus: RequestEmployerStatus;
  timeline: {
    sent: string;
    employerDecision?: string;
  };
  kind: SeekerAdKind;
  budget?: number;
  stipend?: number;
  deadline: string;
  collabId?: string;
  demoOnly?: boolean;
  receiptOnly?: boolean;
  serverApplicationStatus?: import("@/services/Employer/applicationApi").ApplicationStatus;
  contractStatus?: import("@/types/Agreement/agreement").AgreementStatus;

  /** Used only by mock requests created from real backend opportunities. */
  sourceOpportunityId?: string;
}

export interface SeekerParent {
  name: string;
  relation: string;
  phone: string;
}

export interface SeekerProfile {
  name: string;
  role: string;
  age: number;
}
