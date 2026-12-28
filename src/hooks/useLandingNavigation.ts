import { useAuthStore } from "@/store/auth/useAuthStore";
import { getEmployerAccessToken } from "@/services/Employer/postingApi";
import type { UserRole } from "@/types/Landing/landing";

export function useLandingNavigation() {
  const user = useAuthStore(state => state.user);

  const isAuthenticated = useAuthStore(
    state => state.isAuthenticated
  );

  const employerToken = getEmployerAccessToken();

  const isEmployerLoggedIn =
    Boolean(employerToken) &&
    (!user?.role || user.role === "employer");

  function getRolePath(role: UserRole): string {
    switch (role) {
      case "seeker":
        return isAuthenticated &&
          user?.role === "jobseeker"
          ? "/seeker/ads"
          : "/jobseekerlogin?mode=signup";

      case "employer":
        return isEmployerLoggedIn
          ? "/employer/ads/create"
          : "/employerlogin";

      case "parent":
        return "/parent/signup";
    }
  }

  return { getRolePath };
}