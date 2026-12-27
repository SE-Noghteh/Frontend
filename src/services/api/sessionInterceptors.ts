import type { AxiosInstance } from "axios";
import { checkSessionToken, expireSession, getRoleToken, type SessionRole } from "./session";

/** Match protected role endpoints only; never treat a bad login or OTP as expiry. */
export function protectedApiRole(url = "", method = "get", trackingCode = false): SessionRole | null {
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(url)) return null;
  const path = url.split(/[?#]/)[0].replace(/^\/(?:api\/v1|api|v1)(?=\/)/, "");
  const match = path.match(
    /^\/?(admin|employer|individual-employers|legal-employers|job-seekers|parents)(\/.*)$/
  );
  if (!match) return null;
  const [, prefix, rawSuffix] = match;
  const suffix = rawSuffix.replace(/\/+$/, "");
  if (/^\/(login|logout|otp|verify-otp|forgot-password|verify-reset-otp|reset-password|signup-options|invitations\/validate)\/?$/.test(suffix)) return null;
  if (suffix === "/signup" && method.toLowerCase() === "post") return null;
  if (suffix === "/signup/status" && trackingCode) return null;
  return prefix === "admin"
  ? "admin"
  : prefix === "parents"
    ? "parent"
    : prefix === "job-seekers"
      ? "jobseeker"
      : "employer";
}
export function attachSessionInterceptors(client: AxiosInstance, allowed: SessionRole) {
  const resolveRole = (url = "", method = "get", trackingCode = false) => {
    const path = url
      .split(/[?#]/)[0]
      .replace(/^\/(?:api\/v1|api|v1)(?=\/)/, "");
    // Shared ticket endpoints must use the explicitly scoped user dashboard.
    if (
      (allowed === "jobseeker" || allowed === "employer") &&
      /^\/tickets(?:\/|$)/.test(path)
    ) {
      return allowed;
    }
  
    // Shared ticket endpoints are also accessible to admins.
    if (
      allowed === "admin" &&
      /^\/tickets\/[1-9]\d*(?:\/messages(?:\/[1-9]\d*\/attachments\/[1-9]\d*)?)?\/?$/.test(path)
    ) {
      return allowed;
    }
  
    // Shared contract endpoints are role-authenticated.
    if (
      allowed === "jobseeker" &&
      /^\/contracts\/[1-9]\d*(?:\/|$)/.test(path)
    ) {
      return allowed;
    }
  
    return protectedApiRole(url, method, trackingCode);
  };
  client.interceptors.request.use(config => {
    const role = resolveRole(config.url, config.method, Boolean(config.headers.get("X-Signup-Tracking-Code")));
    // Logout still needs bearer, but its 401 must not trigger a relogin.
    const logout = protectedApiRole((config.url ?? "").replace(/\/logout(?=\/?(?:\?|$))/, "/me"), config.method) === allowed && /\/logout\/?(?:\?|$)/.test(config.url ?? "");
    const token = (role === allowed || logout) ? getRoleToken(allowed) : null;
    if (token && !logout && !checkSessionToken(allowed, token)) throw new Error("زمان ورود شما به پایان رسیده است.");
    if (token) config.headers.set("Authorization", `Bearer ${token}`);
    else config.headers.delete("Authorization");
    return config;
  });
  client.interceptors.response.use(response => response, (error: unknown) => {
    const e = error as { response?: { status?: number }; config?: { url?: string; method?: string; headers?: { get?: (key: string) => unknown } } };
    const config = e?.config;
    if (e?.response?.status === 401 && config && resolveRole(config.url, config.method, Boolean(config.headers?.get?.("X-Signup-Tracking-Code"))) === allowed) {
      const header = config.headers?.get?.("Authorization");
      if (typeof header === "string" && /^Bearer\s+/i.test(header)) expireSession(allowed, header.replace(/^Bearer\s+/i, ""));
    }
    return Promise.reject(error);
  });
}
