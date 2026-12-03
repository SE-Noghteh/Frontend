
import { apiClient } from "@/lib/apiClient";

import type {
  ParentApprovalRequestResponse,
  SignupReviewResponse,
} from "@/types/Auth/jobSeeker_registrationReview";

export const registrationReviewService = {
  getSignupReview: async (): Promise<SignupReviewResponse> => {
    const response = await apiClient.get(
      "/job-seekers/signup"
    );

    return response.data;
  },

  getParentApprovalRequest:
    async (): Promise<ParentApprovalRequestResponse> => {
      const response = await apiClient.get(
        "/job-seekers/parent-approval/request"
      );

      return response.data;
    },


  updateSignupReview: async (
    formData: FormData
  ): Promise<SignupReviewResponse> => {
    const response = await apiClient.put(
      "/job-seekers/signup",
      formData,
      {
        headers: {
          "Content-Type": undefined,
        },
      }
    );
  
    return response.data;
  },
  
};
