
import type {
    AdminReviewStatus,
    AdminFieldIssue,
  } from "./adminJobSeeker";
  
  export interface AdminParent {
    id: number;
    first_name: string;
    last_name: string;
    phone: string;
  
    relationship: string;
    child_ids: number[];
  
    has_identity_document: boolean;
    has_consent_video: boolean;
  
    admin_approval_status: AdminReviewStatus;
    admin_review_message: string | null;
    admin_reviewed_at: string | null;
  
    correction_attempts: number;
    created_at: string;
  
    field_issues: AdminFieldIssue[];
  }
  
  export interface AdminParentListResponse {
    data: AdminParent[];
    total: number;
  }
  
  export interface AdminParentListParams {
    status?: AdminReviewStatus | "all";
    limit?: number;
    offset?: number;
  }
  