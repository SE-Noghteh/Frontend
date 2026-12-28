import { rememberExpiry, clearRoleSession } from "@/services/api/session";
import { apiClient } from "@/lib/apiClient";
import type { LoginFormValues, AuthResponse } from "@/types/Auth/authTypes";
import type { User } from "@/types/User/user";

interface JobSeekerIdentity {
  id: number | string;
  first_name: string;
  last_name: string;
  phone?: string;
  email?: string;
  parent_connected?: boolean;
  parent_id?: number;
  parent_relationship?: string;
  parent_approval_required?: boolean;
}

interface JobSeekerLoginResponse {
  access_token: string;
  data: JobSeekerIdentity;
  token_type?: string;
  expires_at?: string;
}

export type JobSeekerUser = User &
  Pick<
    JobSeekerIdentity,
    | "phone"
    | "parent_connected"
    | "parent_id"
    | "parent_relationship"
    | "parent_approval_required"
  >;

function mapIdentity(identity: JobSeekerIdentity): JobSeekerUser {
  if (!identity || identity.id == null) {
    throw new Error("اطلاعات کارجو در پاسخ سرور معتبر نیست.");
  }
  return {
    ...identity,
    id: String(identity.id),
    fullName: `${identity.first_name ?? ""} ${identity.last_name ?? ""}`.trim() || "کاربر",
    email: identity.email ?? "",
    role: "jobseeker",
  };
}

export async function login(values: LoginFormValues): Promise<AuthResponse> {
  const { data: response } = await apiClient.post<JobSeekerLoginResponse>("/job-seekers/login", {
    phone: values.mobile,
    password: values.password,
  });

  const token = response?.access_token;
  if (typeof token !== "string" || !token.trim()) {
    throw new Error("توکن ورود کارجو از سرور دریافت نشد.");
  }
  const user = mapIdentity(response.data);

  // Keep the storage key consumed by both existing seeker API clients.
  // The legacy snake_case storage key would take precedence in getAccessToken.
  localStorage.removeItem("access_token");
  localStorage.setItem("accessToken", token);
  rememberExpiry("jobseeker", token, response.expires_at);

  return { user, accessToken: token };
}

export async function getCurrentUser(): Promise<JobSeekerUser> {
  const { data } = await apiClient.get<{ data: JobSeekerIdentity }>("/job-seekers/me");
  return mapIdentity(data.data);
}

export async function logout(): Promise<void> {
  await apiClient.post("/job-seekers/logout");
  clearRoleSession("jobseeker");
}
