
import { apiClient } from "@/lib/apiClient";
import type { AdminLoginValues } from "@/types/Auth/adminAuth";

export interface AdminLoginResponse {
  access_token: string;
  expires_at: string;
  token_type: string;
  username: string;
}

export async function login(
  values: AdminLoginValues
): Promise<AdminLoginResponse> {
  const { data } = await apiClient.post<AdminLoginResponse>(
    "/admin/login",
    values
  );

  return data;
}
