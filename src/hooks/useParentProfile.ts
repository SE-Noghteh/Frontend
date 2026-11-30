import { useQuery } from "@tanstack/react-query";

import {
  getParentProfile,
  getParentSignupForm,
  getParentSignupStatus,
  getStoredParentSignupTrackingCode,
} from "@/services/Auth/Parent/parentAuthService";

export const parentProfileKey = ["parent", "me"] as const;
export const parentSignupFormKey = ["parent", "signup-form"] as const;
export const parentSignupStatusKey = ["parent", "signup-status"] as const;

export function useParentProfile() {
  return useQuery({
    queryKey: parentProfileKey,
    queryFn: getParentProfile,
    retry: false,
  });
}

/**
 * The form endpoint also returns short-lived document URLs. Always refresh it
 * when the case page mounts so expired URLs are not reused from query cache.
 */
export function useParentSignupForm() {
  return useQuery({
    queryKey: parentSignupFormKey,
    queryFn: getParentSignupForm,
    retry: false,
    refetchOnMount: "always",
  });
}

/**
 * Optional tracking-code fallback. It is especially useful after a final
 * rejection, when the backend has deleted the parent account and the bearer
 * token can no longer be used to read /parents/me or /parents/signup.
 */
export function useParentSignupStatus() {
  const trackingCode = getStoredParentSignupTrackingCode();

  return useQuery({
    queryKey: parentSignupStatusKey,
    queryFn: getParentSignupStatus,
    enabled: Boolean(trackingCode),
    retry: false,
    refetchOnMount: "always",
  });
}
