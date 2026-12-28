import { parentHttpClient } from "@/services/Auth/Parent/parentHttpClient";

export type ParentCaseStatus =
  | "pending"
  | "needs_correction"
  | "approved"
  | "cancelled";

export interface SignupFieldIssue {
  field: string;
  message: string;
}

export interface ParentSignupStatusResponse {
  status: ParentCaseStatus;
  correction_attempts?: number;
  corrections_remaining?: number;
  max_corrections?: number;
  review_message?: string;
  reviewed_at?: string;
  submitted_at?: string;
  created_at?: string;
  tracking_code?: string;
  field_issues?: SignupFieldIssue[];
}

export interface ParentSignupFormData {
  first_name?: string;
  last_name?: string;
  phone?: string;
  relationship?: string;
  [key: string]: unknown;
}

export interface ParentSignupFormResponse
  extends ParentSignupStatusResponse {
  data?: ParentSignupFormData;
  document_urls?: Record<string, string>;
}

export interface UpdateParentSignupPayload {
  correctionAttempts: number;
  data?: Record<string, unknown>;
  identityDocument?: File | null;
  consentVideo?: File | null;
}

export async function getParentSignupStatus() {
  const response =
    await parentHttpClient.get<ParentSignupStatusResponse>(
      "/parents/signup/status",
    );

  return response.data;
}

export async function getParentSignupForm() {
  const response =
    await parentHttpClient.get<ParentSignupFormResponse>(
      "/parents/signup",
    );

  return response.data;
}

export async function updateParentSignupCorrection(
  payload: UpdateParentSignupPayload,
) {
  const form = new FormData();

  form.append(
    "correction_attempts",
    String(payload.correctionAttempts),
  );

  if (payload.data && Object.keys(payload.data).length > 0) {
    form.append("data", JSON.stringify(payload.data));
  }

  if (payload.identityDocument) {
    form.append(
      "identity_document",
      payload.identityDocument,
    );
  }

  if (payload.consentVideo) {
    form.append("consent_video", payload.consentVideo);
  }

  const response =
    await parentHttpClient.put<ParentSignupStatusResponse>(
      "/parents/signup",
      form,
      { timeout: 120_000 },
    );

  return response.data;
}
