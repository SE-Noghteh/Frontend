import { useQuery } from "@tanstack/react-query";
import { getRoleToken } from "@/services/api/session";
import { seekerReviewOptions, employerReviewOptions } from "@/services/Auth/accountReviewQueries";

export function useAccountApproval(role: "jobseeker" | "employer") {
  const token = getRoleToken(role);
  const seeker = useQuery(seekerReviewOptions(role === "jobseeker" ? token : null));
  const employer = useQuery(employerReviewOptions(role === "employer" ? token : null));
  const query = role === "jobseeker" ? seeker : employer;
  return { ...query, approved: Boolean(token && query.isSuccess && query.data?.status === "approved") };
}
