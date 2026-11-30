export type ParentRelationship = "father" | "mother" | "guardian";

/** Status returned by the legacy parent profile/login endpoints. */
export type ParentAdminReviewStatus = "pending" | "approved" | "rejected";

/** Status returned by the current signup-review endpoints. */
export type ParentSignupReviewStatus =
  | "pending"
  | "needs_correction"
  | "approved"
  | "rejected";

export interface ParentSignupFieldIssue {
  field: string;
  message: string;
}

export interface ParentAccount {
  id: number;
  first_name: string;
  last_name: string;
  phone: string;
  relationship: string;
  created_at?: string;
  admin_approval_status?: ParentAdminReviewStatus;
  admin_review_message?: string;
  admin_reviewed_at?: string;
  correction_attempts?: number;
  field_issues?: ParentSignupFieldIssue[];
}

export interface ParentLoginResponse {
  access_token: string;
  token_type?: string;
  expires_at?: string;
  data: ParentAccount;
}

export interface ParentInvitationInfo {
  first_name: string;
  last_name: string;
  phone: string;
  job_seeker_first_name?: string;
  expires_at?: string;
}

export interface OtpResponse {
  expires_in?: number;
  resend_after?: number;
  message?: string;
}

export interface ParentSignupResponse {
  id: number;
  first_name: string;
  last_name: string;
  phone: string;
  relationship: string;
  message?: string;
  admin_approval_status?: ParentAdminReviewStatus;
  admin_review_message?: string;
  admin_reviewed_at?: string;
  correction_attempts?: number;
  field_issues?: ParentSignupFieldIssue[];
  tracking_code?: string;
}

export interface ParentSignupFormData {
  first_name?: string;
  last_name?: string;
  phone?: string;
  relationship?: string;
  [key: string]: unknown;
}

/**
 * GET /parents/signup
 * document_urls contains temporary URLs and should be refreshed when the page
 * is opened; the API documentation says these URLs expire after five minutes.
 */
export interface ParentSignupForm {
  correction_attempts?: number;
  corrections_remaining?: number;
  created_at?: string;
  data?: ParentSignupFormData;
  document_urls?: Record<string, string>;
  field_issues?: ParentSignupFieldIssue[];
  max_corrections?: number;
  review_message?: string;
  reviewed_at?: string;
  status: ParentSignupReviewStatus;
  submitted_at?: string;
  tracking_code?: string;
}

/** Response returned by GET /parents/signup/status and PUT /parents/signup. */
export interface ParentSignupReviewStatusResponse {
  correction_attempts?: number;
  corrections_remaining?: number;
  created_at?: string;
  field_issues?: ParentSignupFieldIssue[];
  max_corrections?: number;
  review_message?: string;
  reviewed_at?: string;
  status: ParentSignupReviewStatus;
  submitted_at?: string;
  tracking_code?: string;
}

export interface ParentSignupCorrectionPayload {
  correctionAttempts: number;
  firstName?: string;
  lastName?: string;
  relationship?: ParentRelationship;
  password?: string;
  consentAccepted?: boolean;
  identityDocument?: File;
  consentVideo?: File;
}

export interface PasswordResetTokenResponse {
  reset_token: string;
  expires_in?: number;
}

export interface PasswordResetResponse {
  message?: string;
}

export interface ParentSignupPayload {
  code: string;
  relationship: ParentRelationship;
  password: string;
  consentAccepted: boolean;
  identityDocument: File;
  consentVideo: File;
}
