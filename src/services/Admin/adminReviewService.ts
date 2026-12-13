
import { adminApiClient } from "./adminApiClient";

import type {
  AdminJobSeeker,
  AdminJobSeekerListParams,
  AdminJobSeekerListResponse,
  AdminPrivateDocumentResponse,
  AdminReviewRequest,
  AdminReviewActionResponse,
} from "@/types/Admin/adminJobSeeker";

import type {
  AdminParent,
  AdminParentListParams,
  AdminParentListResponse,
} from "@/types/Admin/adminParent";

import type {
  AdminEmployer,
  AdminEmployerDetail,
  AdminEmployerListParams,
  AdminEmployerListResponse,
  AdminEmployerDocumentKind,
} from "@/types/Admin/adminEmployer";

// Job Seekers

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

// Parents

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
): Promise<AdminParent> {
  const response = await adminApiClient.get<AdminParent>(
    `/admin/parents/${id}`,
  );

  return response.data;
}

export async function getAdminParentDocument(
  id: number,
  kind: "identity" | "consent-video",
): Promise<AdminPrivateDocumentResponse> {
  const response =
    await adminApiClient.get<AdminPrivateDocumentResponse>(
      `/admin/parents/${id}/documents/${kind}`,
    );

  return response.data;
}

export async function reviewAdminParent(
  id: number,
  payload: AdminReviewRequest,
): Promise<AdminReviewActionResponse<AdminParent>> {
  const response =
    await adminApiClient.post<
      AdminReviewActionResponse<AdminParent>
    >(
      `/admin/parents/${id}/review`,
      payload,
    );

  return response.data;
}

// Employers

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
  payload: AdminReviewRequest,
): Promise<AdminReviewActionResponse<AdminEmployerDetail>> {
  const response =
    await adminApiClient.post<
      AdminReviewActionResponse<AdminEmployerDetail>
    >(
      `/admin/employers/${id}/review`,
      payload,
    );

  return response.data;
}
