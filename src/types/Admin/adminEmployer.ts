export type AdminEmployerType = "individual" | "legal";

export type AdminEmployerReviewStatus =
  | "pending_review"
  | "approved"
  | "rejected";

export type AdminEmployerListStatus =
  | AdminEmployerReviewStatus
  | "all";

export interface AdminEmployer {
  id: number;
  name: string;
  phone: string;
  employer_type: AdminEmployerType;
  province: string;
  city: string;
  review_status: AdminEmployerReviewStatus;
  created_at: string;
}

export interface AdminEmployerListResponse {
  data: AdminEmployer[];
  total: number;
}

export interface AdminEmployerListParams {
  type?: AdminEmployerType | "all";
  status?: AdminEmployerListStatus;
  limit?: number;
  offset?: number;
}

export interface AdminEmployerIndividualDetail {
  address: string;
  admin_review_message: string | null;
  admin_reviewed_at: string | null;
  birth_date: string;
  business_activity: string;
  business_name: string;
  city: string;
  correction_attempts: number;
  created_at: string;
  email: string;
  employer_type: "individual";
  father_name: string;
  field_issues: { field: string; message: string }[];
  first_name: string;
  gender: "male" | "female";
  has_legal_guardian: boolean;
  id: number;
  last_name: string;
  national_code: string;
  phone: string;
  postal_code: string;
  province: string;
  review_status: AdminEmployerReviewStatus;
  website: string;
}

export interface AdminEmployerLegalDetail {
  activities: string[];
  address: string;
  admin_review_message: string | null;
  admin_reviewed_at: string | null;
  city: string;
  company_name: string;
  company_national_id: string;
  correction_attempts: number;
  created_at: string;
  economic_code: string;
  email: string;
  employer_type: "legal";
  field_issues: { field: string; message: string }[];
  has_tax_file: boolean;
  id: number;
  legal_entity_type: string;
  phone: string;
  postal_code: string;
  province: string;
  registration_number: string;
  representative_first_name: string;
  representative_gender: "male" | "female";
  representative_last_name: string;
  representative_national_code: string;
  representative_position: string;
  requires_activity_license: boolean;
  review_status: AdminEmployerReviewStatus;
  website: string;
}

export interface AdminEmployerDetail {
  id: number;
  employer_type: AdminEmployerType;
  review_status: AdminEmployerReviewStatus;
  available_documents: string[];
  individual: AdminEmployerIndividualDetail | null;
  legal: AdminEmployerLegalDetail | null;
}

export type AdminEmployerDocumentKind =
  | "identity"
  | "video"
  | "business-license"
  | "establishment"
  | "activity-license"
  | "authorization";