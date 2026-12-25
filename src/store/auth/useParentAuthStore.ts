import { clearRoleSession, getRoleToken } from "@/services/api/session";
import { create } from "zustand";

import { parentTokenStorageKeys } from "@/services/Auth/Parent/parentToken";
import { useAuthStore } from "@/store/auth/useAuthStore";
import type {
  ParentAccount,
  ParentLoginResponse,
} from "@/types/Auth/parentAuth";

interface ParentAuthState {
  parent: ParentAccount | null;
  isAuthenticated: boolean;
  setSession: (
    response: ParentLoginResponse,
    rememberMe: boolean,
  ) => void;
  setParent: (parent: ParentAccount) => void;
  clearSession: () => void;
}

const PARENT_STORAGE_KEY = parentTokenStorageKeys.state;

function readStoredParent(): ParentAccount | null {
  if (typeof window === "undefined") return null;

  const raw =
    window.localStorage.getItem(PARENT_STORAGE_KEY) ??
    window.sessionStorage.getItem(PARENT_STORAGE_KEY);

  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as {
      parent?: ParentAccount;
    };
    return parsed.parent ?? null;
  } catch {
    return null;
  }
}

function clearStoredSession() {
  if (typeof window !== "undefined") clearRoleSession("parent");
}

const initialParent = readStoredParent();

export const useParentAuthStore =
  create<ParentAuthState>((set) => ({
    parent: initialParent,
    isAuthenticated: Boolean(initialParent && getRoleToken("parent")),

    setSession: (response, rememberMe) => {
      if (typeof response.access_token !== "string" || !response.access_token.trim()) throw new Error("توکن ورود والد از سرور دریافت نشد.");
      clearStoredSession();
      sessionStorage.removeItem("zedlancer:agreement-studio:demo:v1");

      // Parent login switches away from the previous seeker/employer session.
      useAuthStore.getState().logout();
      clearRoleSession("employer");

      const storage = rememberMe
        ? window.localStorage
        : window.sessionStorage;

      storage.setItem(
        parentTokenStorageKeys.token,
        response.access_token,
      );

      storage.setItem(
        PARENT_STORAGE_KEY,
        JSON.stringify({
          parent: response.data,
          expiresAt: response.expires_at,
        }),
      );

      set({
        parent: response.data,
        isAuthenticated: true,
      });
    },

    setParent: (parent) => {
      if (!getRoleToken("parent")) return;
      const storage =
        window.localStorage.getItem(PARENT_STORAGE_KEY)
          ? window.localStorage
          : window.sessionStorage;

      let previous = {};
      try { previous = JSON.parse(storage.getItem(PARENT_STORAGE_KEY) ?? "{}"); } catch { /* Replace invalid old metadata. */ }
      storage.setItem(PARENT_STORAGE_KEY, JSON.stringify({ ...previous, parent }));

      set({
        parent,
        isAuthenticated: true,
      });
    },

    clearSession: () => {
      clearStoredSession();
      set({
        parent: null,
        isAuthenticated: false,
      });
    },
  }));
