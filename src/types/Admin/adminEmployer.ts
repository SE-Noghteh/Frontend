
export type AdminEmployerType =
  | "individual"
  | "legal";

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
