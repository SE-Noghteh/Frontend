import { useQuery } from "@tanstack/react-query";
import { getCurrentUser } from "@/services/Auth/JobSeeker/jobSeekerAuthService";

export function useJobSeekerMe() {
  return useQuery({
    queryKey: ["job-seeker-me"],
    queryFn: getCurrentUser,
    staleTime: 5 * 60 * 1000,
  });
}