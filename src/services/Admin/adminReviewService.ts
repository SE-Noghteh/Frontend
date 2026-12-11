
import { adminApiClient } from "./adminApiClient";

// =========================
// Job Seeker Types
// =========================

import type {
  AdminJobSeeker,
  AdminJobSeekerListParams,
  AdminJobSeekerListResponse,
} from "@/types/Admin/adminJobSeeker";

// =========================
// Parent Types
// =========================

import type {
  AdminParent,
  AdminParentListParams,
  AdminParentListResponse,
} from "@/types/Admin/adminParent";

// =========================
// Employer Types
// =========================

import type {
  AdminEmployer,
  AdminEmployerListParams,
  AdminEmployerListResponse,
} from "@/types/Admin/adminEmployer";

// =====================================================
// Job Seekers
// =====================================================

export async function getAdminJobSeekers(
  params: AdminJobSeekerListParams = {},
): Promise<AdminJobSeekerListResponse> {
  const response = await adminApiClient.get<AdminJobSeekerListResponse>(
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
): Promise<unknown> {
  const response = await adminApiClient.get<unknown>(
    `/admin/job-seekers/${id}`,
  );

  return response.data;
}

// =====================================================
// Parents
// =====================================================

export async function getAdminParents(
  params: AdminParentListParams = {},
): Promise<AdminParentListResponse> {
  const response = await adminApiClient.get<AdminParentListResponse>(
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
): Promise<unknown> {
  const response = await adminApiClient.get<unknown>(
    `/admin/parents/${id}`,
  );

  return response.data;
}

// =====================================================
// Employers
// =====================================================

export async function getAdminEmployers(
  params: AdminEmployerListParams = {},
): Promise<AdminEmployerListResponse> {
  const response = await adminApiClient.get<AdminEmployerListResponse>(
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
): Promise<unknown> {
  const response = await adminApiClient.get<unknown>(
    `/admin/employers/${id}`,
  );

  return response.data;
}
