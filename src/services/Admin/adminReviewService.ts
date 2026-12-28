import { adminApiClient } from "./adminApiClient";

// Job Seeker types
import type {
  AdminJobSeeker,
  AdminJobSeekerListParams,
  AdminJobSeekerListResponse,
  AdminPrivateDocumentResponse,
  AdminReviewActionResponse,
  AdminReviewRequest,
  AdminSignupCorrectionFields,
} from "@/types/Admin/adminJobSeeker";

// Parent types
import type {
  AdminParent,
  AdminParentDetail,
  AdminParentListParams,
  AdminParentListResponse,
  AdminParentReviewRequest,
  AdminParentReviewResponse,
  AdminParentDocumentKind,
} from "@/types/Admin/adminParent";

// Employer types
import type {
  AdminEmployerDetail,
  AdminEmployerListParams,
  AdminEmployerListResponse,
  AdminEmployerReviewRequest,
  AdminEmployerReviewResponse,
  AdminEmployerDocumentKind,
} from "@/types/Admin/adminEmployer";

// --------------------------------------------------
// Job Seekers
// --------------------------------------------------

export async function getAdminJobSeekers(
  params: AdminJobSeekerListParams = {},
): Promise<AdminJobSeekerListResponse> {
  const response =
    await adminApiClient.get<AdminJobSeekerListResponse>(
      "/admin/job-seekers",
      {
        params: {
          status: params.status ?? "pending",
          limit: params.limit ?? 20,
          offset: params.offset ?? 0,
        },
      },
    );

  return response.data;
}

export async function getAdminJobSeekerById(
  id: number,
): Promise<AdminJobSeeker> {
  const response = await adminApiClient.get<AdminJobSeeker>(
    `/admin/job-seekers/${id}`,
  );

  return response.data;
}

export async function getAdminJobSeekerIdentityDocument(
  id: number,
): Promise<AdminPrivateDocumentResponse> {
  const response =
    await adminApiClient.get<AdminPrivateDocumentResponse>(
      `/admin/job-seekers/${id}/documents/identity`,
    );

  return response.data;
}

export async function getAdminJobSeekerVideoDocument(
  id: number,
): Promise<AdminPrivateDocumentResponse> {
  const response =
    await adminApiClient.get<AdminPrivateDocumentResponse>(
      `/admin/job-seekers/${id}/documents/video`,
    );

  return response.data;
}

export async function reviewAdminJobSeeker(
  id: number,
  payload: AdminReviewRequest,
): Promise<AdminReviewActionResponse<AdminJobSeeker>> {
  const response =
    await adminApiClient.post<
      AdminReviewActionResponse<AdminJobSeeker>
    >(
      `/admin/job-seekers/${id}/review`,
      payload,
    );

  return response.data;
}

// --------------------------------------------------
// Parents
// --------------------------------------------------

export async function getAdminParents(
  params: AdminParentListParams = {},
): Promise<AdminParentListResponse> {
  const response =
    await adminApiClient.get<AdminParentListResponse>(
      "/admin/parents",
      {
        params: {
          status: params.status ?? "pending",
          limit: params.limit ?? 20,
          offset: params.offset ?? 0,
        },
      },
    );

  return response.data;
}

export async function getAdminParentById(
  id: number,
): Promise<AdminParentDetail> {
  const response =
    await adminApiClient.get<AdminParentDetail>(
      `/admin/parents/${id}`,
    );

  return response.data;
}

export async function getAdminParentDocument(
  id: number,
  kind: AdminParentDocumentKind,
): Promise<AdminPrivateDocumentResponse> {
  const response =
    await adminApiClient.get<AdminPrivateDocumentResponse>(
      `/admin/parents/${id}/documents/${kind}`,
    );

  return response.data;
}

export async function reviewAdminParent(
  id: number,
  payload: AdminParentReviewRequest,
): Promise<AdminParentReviewResponse> {
  const response =
    await adminApiClient.post<AdminParentReviewResponse>(
      `/admin/parents/${id}/review`,
      payload,
    );

  return response.data;
}

// --------------------------------------------------
// Employers
// --------------------------------------------------

export async function getAdminEmployers(
  params: AdminEmployerListParams = {},
): Promise<AdminEmployerListResponse> {
  const response =
    await adminApiClient.get<AdminEmployerListResponse>(
      "/admin/employers",
      {
        params: {
          type: params.type ?? "all",
          status: params.status ?? "pending_review",
          limit: params.limit ?? 20,
          offset: params.offset ?? 0,
        },
      },
    );

  return response.data;
}

export async function getAdminEmployerById(
  id: number,
): Promise<AdminEmployerDetail> {
  const response =
    await adminApiClient.get<AdminEmployerDetail>(
      `/admin/employers/${id}`,
    );

  return response.data;
}

export async function getAdminEmployerDocument(
  id: number,
  kind: AdminEmployerDocumentKind,
): Promise<AdminPrivateDocumentResponse> {
  const response =
    await adminApiClient.get<AdminPrivateDocumentResponse>(
      `/admin/employers/${id}/documents/${kind}`,
    );

  return response.data;
}

export async function reviewAdminEmployer(
  id: number,
  payload: AdminEmployerReviewRequest,
): Promise<AdminEmployerReviewResponse> {
  const response =
    await adminApiClient.post<AdminEmployerReviewResponse>(
      `/admin/employers/${id}/review`,
      payload,
    );

  return response.data;
}

// --------------------------------------------------
// Signup Correction Fields
// --------------------------------------------------

export async function getAdminSignupCorrectionFields(): Promise<AdminSignupCorrectionFields> {
  const response =
    await adminApiClient.get<AdminSignupCorrectionFields>(
      "/admin/signup-correction-fields",
    );

  return response.data;
}