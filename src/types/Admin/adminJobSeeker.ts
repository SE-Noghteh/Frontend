
export type AdminReviewStatus =
  | "pending"
  | "approved"
  | "rejected";

export type AdminListStatus =
  | AdminReviewStatus
  | "all";

export type AdminGender = "male" | "female";

export interface AdminFieldIssue {
  field: string;
  message: string;
}

export interface AdminJobSeeker {
  id: number;
  first_name: string;
  last_name: string;
  birth_date: string;
  gender: AdminGender;
  national_code: string;
  phone: string;
  address: string;
  city: string;
  province: string;
  postal_code: string;
  interests: string[];
  signup_status: string;
  admin_approval_status: AdminReviewStatus;
  admin_approved: boolean;
  admin_approved_parent: boolean;
  parent_approval_required: boolean;
  parent_connected: boolean;
  parent_id: number | null;
  parent_relationship: string | null;
  has_identity_document: boolean;
  has_verification_video: boolean;
  admin_review_message: string | null;
  admin_reviewed_at: string | null;
  correction_attempts: number;
  created_at: string;
  field_issues: AdminFieldIssue[];
}

export type AdminJobSeekerDetail = AdminJobSeeker;

export interface AdminJobSeekerListResponse {
  data: AdminJobSeeker[];
  total: number;
}

export interface AdminJobSeekerListParams {
  status?: AdminListStatus;
  limit?: number;
  offset?: number;
}

export interface AdminPrivateDocumentResponse {
  url: string;
  expires_in: number;
}

// Admin Review

export type AdminReviewRequest =
  | {
      correction_attempts: number;
      status: "approved";
      message?: string;
      field_issues?: AdminFieldIssue[];
    }
  | {
      correction_attempts: number;
      status: "rejected";
      message?: string;
      field_issues: AdminFieldIssue[];
    };

export interface AdminReviewActionResponse<T> {
  status: "approved" | "rejected";
  data?: T;
  message?: string;
}
