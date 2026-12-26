
import type {
  AdminReviewStatus,
} from "./adminJobSeeker";

import type {
  AdminCorrectionHistoryItem,
  AdminFieldIssue,
} from "./adminCorrectionHistory";

export type {
  AdminCorrectionHistoryItem,
  AdminFieldIssue,
};

// Parent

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
  field_issues: AdminFieldIssue[];
  correction_history?: AdminCorrectionHistoryItem[];

  created_at: string;
}

export type AdminParentDetail = AdminParent;
export type AdminParentDocumentKind = "identity" | "consent-video";

// Parent List

export interface AdminParentListResponse {
  data: AdminParent[];
  total: number;
}

export interface AdminParentListParams {
  status?: AdminReviewStatus | "all";
  limit?: number;
  offset?: number;
}

// Parent Review

export type AdminParentReviewRequest =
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

export interface AdminParentReviewResponse {
  status: "approved" | "rejected";
  message?: string;
  data?: AdminParentDetail;
}
