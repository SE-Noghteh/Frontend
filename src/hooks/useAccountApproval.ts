import { useQuery } from "@tanstack/react-query";
import { getRoleToken } from "@/services/api/session";
import { registrationReviewService } from "@/services/Auth/JobSeeker/registrationReviewService";
import { getEmployerSessionReview } from "@/services/Auth/employerAuthService";

export function useAccountApproval(role: "jobseeker" | "employer") {
  const token = getRoleToken(role);
  const query = useQuery({
    queryKey: ["account-approval", role, token],
    queryFn: async () => {
      if (!token) throw new Error("ابتدا وارد حساب شوید.");
      const review = role === "jobseeker"
        ? await registrationReviewService.getSignupReview()
        : await getEmployerSessionReview(token);
      if (getRoleToken(role) !== token) throw new Error("نشست کاربری تغییر کرده است.");
      return review.status === "approved";
    },
    enabled: Boolean(token),
    retry: false,
    gcTime: 0,
  });
  return { ...query, approved: Boolean(token && query.isSuccess && query.data) };
}
