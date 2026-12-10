
import {
  getRoleToken,
  clearRoleSession,
} from "@/services/api/session";

import { create } from "zustand";

import {
  getCurrentUser,
} from "@/services/Auth/JobSeeker/jobSeekerAuthService";

import {
  getParentAccessToken,
} from "@/services/Auth/Parent/parentToken";

import {
  getEmployerAccessToken,
} from "@/services/Employer/postingApi";

import type {
  AuthenticatedUser,
} from "@/types/User/user";

// --------------------------------------------------
// Auth State
// --------------------------------------------------

interface AuthState {
  user: AuthenticatedUser | null;

  isAuthenticated: boolean;

  isLoading: boolean;

  isRestoringJobSeeker: boolean;

  setUser: (user: AuthenticatedUser) => void;

  setLoading: (isLoading: boolean) => void;

  restoreJobSeekerSession: () => Promise<void>;

  logout: () => void;
}

// --------------------------------------------------
// Session Helpers
// --------------------------------------------------

function getSeekerToken(): string | null {
  return getRoleToken("jobseeker");
}

function hasOtherRoleSession(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  return Boolean(
    getParentAccessToken() ||
    getEmployerAccessToken() ||
    localStorage.getItem("adminAccessToken")
  );
}

// --------------------------------------------------
// Zustand Store
// --------------------------------------------------

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,

  isAuthenticated: false,

  isLoading: false,

  isRestoringJobSeeker: Boolean(getSeekerToken()),

  // ----------------------------------------------
  // Set User
  // ----------------------------------------------

  setUser: (user) =>
    set({
      user,
      isAuthenticated: true,
      isRestoringJobSeeker: false,
    }),

  // ----------------------------------------------
  // Loading
  // ----------------------------------------------

  setLoading: (isLoading) =>
    set({ isLoading }),

  // ----------------------------------------------
  // Restore Job Seeker Session
  // ----------------------------------------------

  restoreJobSeekerSession: async () => {
    const token = getSeekerToken();

    if (!get().isRestoringJobSeeker) return;

    if (!token || hasOtherRoleSession()) {
      set({
        isRestoringJobSeeker: false,
      });

      return;
    }

    const isCurrentAttempt = () =>
      get().isRestoringJobSeeker &&
      getSeekerToken() === token;

    try {
      const user = await getCurrentUser();

      if (!isCurrentAttempt()) return;

      if (hasOtherRoleSession()) {
        set({
          isRestoringJobSeeker: false,
        });

        return;
      }

      if (
        !user ||
        !user.id ||
        user.role !== "jobseeker"
      ) {
        throw new Error(
          "Invalid job-seeker identity"
        );
      }

      set({
        user,
        isAuthenticated: true,
        isRestoringJobSeeker: false,
      });

    } catch (error) {
      if (!isCurrentAttempt()) return;

      const status = (
        error as {
          response?: {
            status?: number;
          };
        } | null
      )?.response?.status;

      // Only clear the token on unauthorized response.
      // Network errors must not discard a potentially valid session.
      if (status === 401) {
        clearRoleSession("jobseeker", token);
      }

      set({
        user: null,
        isAuthenticated: false,
        isRestoringJobSeeker: false,
      });

    } finally {
      if (get().isRestoringJobSeeker) {
        set({
          isRestoringJobSeeker: false,
        });
      }
    }
  },

  // ----------------------------------------------
  // Logout
  // ----------------------------------------------

  logout: () => {
    clearRoleSession("jobseeker");

    localStorage.removeItem("adminAccessToken");

    set({
      user: null,
      isAuthenticated: false,
      isRestoringJobSeeker: false,
    });
  },
}));

// --------------------------------------------------
// Job Seeker Authentication Selector
// --------------------------------------------------

export function useIsAuthenticatedJobSeeker(): boolean {
  const isJobSeeker = useAuthStore(
    (state) =>
      state.isAuthenticated &&
      state.user?.role === "jobseeker"
  );

  return (
    isJobSeeker &&
    Boolean(getSeekerToken()) &&
    !hasOtherRoleSession()
  );
}
