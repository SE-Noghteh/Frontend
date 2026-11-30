import { create } from "zustand";

import { getCurrentUser } from "@/services/Auth/JobSeeker/jobSeekerAuthService";
import { getParentAccessToken } from "@/services/Auth/Parent/parentToken";
import { getEmployerAccessToken } from "@/services/Employer/postingApi";
import type { User } from "@/types/User/user";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isRestoringJobSeeker: boolean;
  setUser: (user: User) => void;
  setLoading: (isLoading: boolean) => void;
  restoreJobSeekerSession: () => Promise<void>;
  logout: () => void;
}

function getSeekerToken(): string | null {
  return typeof window === "undefined"
    ? null
    : window.localStorage.getItem("accessToken")?.trim() || null;
}

function hasOtherRoleSession(): boolean {
  return typeof window !== "undefined" &&
    Boolean(getParentAccessToken() || getEmployerAccessToken());
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  isRestoringJobSeeker: Boolean(getSeekerToken()),

  setUser: (user) =>
    set({
      user,
      isAuthenticated: true,
      isRestoringJobSeeker: false,
    }),

  setLoading: (isLoading) => set({ isLoading }),

  // On a full reload, confirm the stored token against the seeker /me endpoint.
  // A token's presence alone never grants access to the seeker dashboard.
  restoreJobSeekerSession: async () => {
    const token = getSeekerToken();
    if (!get().isRestoringJobSeeker) return;

    if (!token || hasOtherRoleSession()) {
      set({ isRestoringJobSeeker: false });
      return;
    }

    const isCurrentAttempt = () =>
      get().isRestoringJobSeeker && getSeekerToken() === token;

    try {
      const user = await getCurrentUser();
      if (!isCurrentAttempt()) return;
      if (hasOtherRoleSession()) {
        set({ isRestoringJobSeeker: false });
        return;
      }
      if (!user || !user.id || user.role !== "jobseeker") {
        throw new Error("Invalid job-seeker identity");
      }
      set({ user, isAuthenticated: true, isRestoringJobSeeker: false });
    } catch (error) {
      if (!isCurrentAttempt()) return;
      const status = (error as { response?: { status?: number } } | null)
        ?.response?.status;
      // Do not discard a valid token solely because the network is down.
      if (status === 401 || status === 403) {
        localStorage.removeItem("accessToken");
      }
      set({ user: null, isAuthenticated: false, isRestoringJobSeeker: false });
    } finally {
      // This bootstrap runs once. A changed token must not leave the UI stuck.
      if (get().isRestoringJobSeeker) set({ isRestoringJobSeeker: false });
    }
  },

  logout: () => {
    localStorage.removeItem("accessToken");
    set({
      user: null,
      isAuthenticated: false,
      isRestoringJobSeeker: false,
    });
  },
}));

/** Shared UI permission for the public ad cards and seeker dashboard. */
export function useIsAuthenticatedJobSeeker(): boolean {
  const isJobSeeker = useAuthStore(
    (state) => state.isAuthenticated && state.user?.role === "jobseeker",
  );
  return isJobSeeker && Boolean(getSeekerToken()) && !hasOtherRoleSession();
}
