import { queryOptions } from "@tanstack/react-query";
import { checkSessionToken, getRoleToken } from "@/services/api/session";
import { registrationReviewService } from "@/services/Auth/JobSeeker/registrationReviewService";
import { getEmployerSessionReview } from "@/services/Auth/employerAuthService";
import { getParentProfile } from "@/services/Auth/Parent/parentAuthService";

export const APPROVAL_STALE_TIME = 15_000;
export const reviewQueryKey = (role: "jobseeker" | "employer", token: string | null) => ["account-approval", role, token] as const;
export const parentProfileQueryKey = (token: string | null) => ["parent", "me", token] as const;
function assertSession(role: "jobseeker" | "employer" | "parent", token: string | null): asserts token is string {
  if (!token || getRoleToken(role) !== token || !checkSessionToken(role, token)) throw new Error("نشست کاربری معتبر نیست.");
}

const common = {
  retry: false,
  staleTime: APPROVAL_STALE_TIME,
  refetchOnWindowFocus: "always",
  refetchOnReconnect: "always",
} as const;

export function seekerReviewOptions(token = getRoleToken("jobseeker")) {
  return queryOptions({
    ...common,
    queryKey: reviewQueryKey("jobseeker", token),
    enabled: Boolean(token),
    queryFn: async () => {
      assertSession("jobseeker", token);
      const review = await registrationReviewService.getSignupReview();
      assertSession("jobseeker", token);
      if (!review || !["pending", "needs_correction", "approved", "rejected", "cancelled"].includes(review.status)) throw new Error("وضعیت پرونده از سرور دریافت نشد.");
      return review;
    },
  });
}

export function employerReviewOptions(token = getRoleToken("employer")) {
  return queryOptions({
    ...common,
    queryKey: reviewQueryKey("employer", token),
    enabled: Boolean(token),
    queryFn: async ({signal}) => {
      assertSession("employer", token);
      const review = await getEmployerSessionReview(token, signal);
      assertSession("employer", token);
      return review;
    },
  });
}

export function parentProfileOptions(token = getRoleToken("parent")) {
  return queryOptions({
    ...common,
    queryKey: parentProfileQueryKey(token),
    enabled: Boolean(token),
    queryFn: async () => {
      assertSession("parent", token);
      const profile = await getParentProfile();
      assertSession("parent", token);
      if (!profile || !Number.isSafeInteger(profile.id) || profile.id<=0) throw new Error("اطلاعات والد معتبر نیست.");
      return profile;
    },
  });
}
