
export interface AdminFieldIssue {
    field: string;
    message: string;
  }
  
  export interface AdminCorrectionHistoryItem {
    correction_attempts: number;
    field_issues: AdminFieldIssue[];
    review_message: string;
    reviewed_at: string;
  }
  