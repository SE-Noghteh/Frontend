import { safeReturnTo, type SessionRole } from "@/services/api/session";

/** An approved account may resume a dashboard URL, never a review/edit/login page. */
export function approvedDashboardTarget(role: SessionRole, returnTo: string | null): string {
  const target = safeReturnTo(role, returnTo);
  const path = target?.split(/[?#]/, 1)[0].replace(/\/+$/, "");
  if (role === "employer") {
    return target && path && /^\/employer(?:\/(?:ads|agreements|collabs|wallet|chat|calendar|profile)(?:\/|$)|$)/.test(path)
      ? target : "/employer";
  }
  if (role === "jobseeker") {
    return target && path && /^\/seeker(?:\/|$)/.test(path) ? target : "/seeker";
  }
  if (role === "admin") return target && /^\/admin(?:\/|$)/.test(path ?? "") ? target : "/admin";
  return target && path === "/parent/dashboard" ? target : "/parent/dashboard";
}
