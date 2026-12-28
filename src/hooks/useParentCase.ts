import { useQuery } from "@tanstack/react-query";

import { getParentProfile } from "@/services/Auth/Parent/parentAuthService";
import {
  getParentSignupForm,
  getParentSignupStatus,
} from "@/services/Auth/Parent/parentCaseService";

export const parentCaseKey = ["parent", "case"] as const;

export function useParentCase() {
  return useQuery({
    queryKey: parentCaseKey,
    retry: false,
    queryFn: async () => {
      const [parent, status, signupForm] = await Promise.all([
        getParentProfile(),
        getParentSignupStatus(),
        getParentSignupForm(),
      ]);

      return {
        parent,
        status,
        signupForm,
      };
    },
  });
}
