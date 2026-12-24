import { seekerReviewOptions, reviewQueryKey } from "@/services/Auth/accountReviewQueries";
import { getRoleToken } from "@/services/api/session";

import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { registrationReviewService } from "@/services/Auth/JobSeeker/registrationReviewService";
import { registrationReviewKeys } from "@/queryKeys/jobSeeker_registrationReviewKeys";

export function useSignupReview() {
  return useQuery(seekerReviewOptions());
}

export function useParentApprovalRequest(
  enabled: boolean = false
) {
  return useQuery({
    queryKey: [...registrationReviewKeys.parentApproval(), getRoleToken("jobseeker")],
    queryFn:
      registrationReviewService.getParentApprovalRequest,
    enabled,
  });
}


export function useUpdateSignupReview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: registrationReviewService.updateSignupReview,

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: reviewQueryKey("jobseeker", getRoleToken("jobseeker")),
      });
    },
  });
}

