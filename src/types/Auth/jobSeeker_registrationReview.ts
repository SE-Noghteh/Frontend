
export type AdminApprovalStatus =
  | "pending"
  | "approved"
  | "needs_correction"
  | "rejected"
  | "cancelled";

export interface FieldIssue {
  field: string;
  message: string;
}

export interface SignupStatusData {
  id: number;
  first_name: string;
  last_name: string;
  phone: string;
  national_code?: string;
  gender?: string;
  province?: string;
  city?: string;
  address?: string;
  postal_code?: string;
  birth_date?: string;
  interests?: string[];
  parent_first_name?: string;
  parent_last_name?: string;
  parent_phone?: string;
}

export interface SignupReviewResponse {
  data: SignupStatusData;
  document_urls: Record<string, string>;
  field_issues: FieldIssue[];
  status: AdminApprovalStatus;
  review_message: string | null;
  correction_attempts: number;
  corrections_remaining: number;
  max_corrections: number;
  tracking_code: string;
  created_at: string;
  submitted_at: string;
  reviewed_at: string | null;
}

export interface ParentApprovalRequestResponse {
  admin_approved: boolean;
  admin_approved_parent: boolean;
  connection_status: string;
  expires_at?: string;
  invitation_code?: string;
  invitation_sms_sent?: boolean;
  parent_approval_required: boolean;
  parent_connected: boolean;
  parent_id: number;
  signup_status: string;
  phone?: string;
}
