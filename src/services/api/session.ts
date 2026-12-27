import { clearMediaScope } from "@/features/internship/mediaStore";
/** Role-scoped browser sessions. Server-issued expiry is authoritative. */
import { getParentAccessToken } from "@/services/Auth/Parent/parentToken";

export type SessionRole =
  | "employer"
  | "jobseeker"
  | "parent"
  | "admin";
  export const loginPaths: Record<SessionRole, string> = {
    employer: "/employerlogin",
    jobseeker: "/jobseekerlogin",
    parent: "/parent/login",
    admin: "/adminlogin",
  };
  const roles: SessionRole[] = [
    "employer",
    "jobseeker",
    "parent",
    "admin",
  ];
const draftKey = "noghteh.employer.work-draft.session.v1";
const employerKey = "employerAccessToken";
const seekerKey = "accessToken";
const adminKey = "adminAccessToken";
const expiryKey = (role: SessionRole) => `noghteh.auth.expiry.${role}`;
const clean = (value: unknown) => typeof value === "string" ? value.trim().replace(/^Bearer\s+/i, "") || null : null;
function readJson<T>(storage: Storage, key: string): T | null {
  try { return JSON.parse(storage.getItem(key) ?? "null") as T | null; } catch { return null; }
}
function draftSession() {
  const s = readJson<{ token?: string; expiresAt?: string; type?: string; id?: number }>(sessionStorage, draftKey);
  return s && ["individual", "legal"].includes(s.type ?? "") && Number.isSafeInteger(s.id) && Number(s.id) > 0 ? s : null;
}
export function getRoleToken(role: SessionRole): string | null {
  if (typeof window === "undefined") return null;

  if (role === "admin") {
    return clean(localStorage.getItem(adminKey));
  }

  if (role === "parent") {
    return clean(getParentAccessToken());
  }

  const employer =
    clean(localStorage.getItem(employerKey)) ??
    clean(draftSession()?.token);

  if (role === "employer") return employer;

  const seeker = clean(localStorage.getItem(seekerKey));

  // Older employer logins mirrored their token into the seeker storage key.
  return seeker &&
    seeker !== employer &&
    seeker !== clean(localStorage.getItem(adminKey)) &&
    seeker !== clean(getParentAccessToken())
    ? seeker
    : null;
}
function jwtExpiry(token: string): number | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const decoded = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")));
    return typeof decoded.exp === "number" && Number.isFinite(decoded.exp) ? decoded.exp * 1000 : null;
  } catch { return null; }
}
function parseExpiry(value?: string): number | null {
  const time = value ? Date.parse(value) : NaN;
  return Number.isFinite(time) ? time : null;
}
export function rememberExpiry(role: SessionRole, token: string, expiresAt?: string, employerType?: "individual" | "legal") {
  // Bind the metadata to the exact token so old expiry cannot end a new session.
  localStorage.setItem(expiryKey(role), JSON.stringify({ token, expiresAt, employerType }));
}
export function getEmployerLoginType(token: string): "individual" | "legal" | null {
  const meta = readJson<{ token?: string; employerType?: string }>(localStorage, expiryKey("employer"));
  const draft = draftSession();
  const type = meta?.token === token ? meta.employerType : draft?.token === token ? draft.type : null;
  return type === "individual" || type === "legal" ? type : null;
}
export function getExpiry(role: SessionRole, token: string): number | null {
  const metadata = readJson<{ token?: string; expiresAt?: string }>(localStorage, expiryKey(role));
  const candidates: (number | null)[] = [jwtExpiry(token)];
  if (metadata?.token === token) candidates.push(parseExpiry(metadata.expiresAt));
  if (role === "employer") {
    const draft = draftSession();
    if (draft?.token === token) candidates.push(parseExpiry(draft.expiresAt));
  }
  if (role === "parent") {
    for (const storage of [localStorage, sessionStorage]) {
      const state = readJson<{ expiresAt?: string }>(storage, "parent_auth");
      const stored = clean(storage.getItem("parent_access_token")) ?? (state ? clean(storage.getItem("access_token")) : null);
      if (stored === token) candidates.push(parseExpiry(state?.expiresAt));
    }
  }
  const known = candidates.filter((value): value is number => value !== null);
  return known.length ? Math.min(...known) : null;
}
/** Remove local preview drafts when changing or ending a login session. */
export function clearDemoPreviewStorage() {
  try {
    Object.keys(sessionStorage).filter(key=>key==="zedlancer:agreement-studio:demo:v1"||key.startsWith("zedlancer:agreement-studio:demo:v2:")||key.startsWith("noghteh.internship.preview.v1.")).forEach(key=>{if(key.startsWith("noghteh.internship.preview.v1."))void clearMediaScope(key).catch(()=>{});sessionStorage.removeItem(key);});
  } catch { /* Storage may be disabled. */ }
}
export function clearRoleSession(role: SessionRole, expectedToken?: string) {
  const current = getRoleToken(role);
  if (expectedToken && current !== expectedToken) return false;
  if (role === "admin") {
    if (current && clean(localStorage.getItem(seekerKey)) === current) localStorage.removeItem(seekerKey);
    localStorage.removeItem(adminKey);
  }
  else if (role === "employer") {
    if (current && clean(localStorage.getItem(seekerKey)) === current) localStorage.removeItem(seekerKey);
    localStorage.removeItem(employerKey);
    sessionStorage.removeItem(draftKey);
    try {
      Object.keys(sessionStorage).filter(key => key.startsWith("noghteh.posting-form.")).forEach(key => sessionStorage.removeItem(key));
    } catch { /* Storage may be disabled. */ }
  } else if (role === "jobseeker") {
    if (current) localStorage.removeItem(seekerKey);
  } else {
    for (const storage of [localStorage, sessionStorage]) {
      const state = storage.getItem("parent_auth");
      const dedicated = clean(storage.getItem("parent_access_token"));
      const legacy = clean(storage.getItem("access_token"));
      if (state && legacy && (legacy === current || legacy === dedicated)) storage.removeItem("access_token");
      storage.removeItem("parent_access_token");
      storage.removeItem("parent_auth");
    }
  }
  localStorage.removeItem(expiryKey(role));
  if (current) clearDemoPreviewStorage();
  return true;
}
export function protectedPageRole(path: string): SessionRole | null {
  path = path.replace(/\/+$/, "") || "/";

  if (/^\/admin(?:\/|$)/.test(path)) return "admin";

  if (/^\/employer(?:\/|$)/.test(path) && path !== "/employer/forgot-password") {
    return "employer";
  }

  if (/^\/seeker(?:\/|$)/.test(path) || path === "/jobseekerlogin/review") {
    return "jobseeker";
  }

  if (path === "/parent" || /^\/parent\/(dashboard|case)(?:\/|$)/.test(path)) {
    return "parent";
  }

  return null;
}
function isAuthPage(path: string) {
  return /^\/(?:employerlogin|jobseekerlogin|adminlogin|parentlogin|login|signup)(?:\/|$)/.test(path)
    || /^\/parent(?:\/(?:login|signup|terms|forgot-password))?\/?$/.test(path)
    || path === "/employer/forgot-password";
}
export function safeReturnTo(role: SessionRole, value: string | null): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u001f]/.test(value)) return null;
  try {
    const url = new URL(value, window.location.origin);
    if (url.origin !== window.location.origin || protectedPageRole(url.pathname) !== role) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch { return null; }
}
export function expiredLoginUrl(role: SessionRole, returnTo?: string) {
  const params = new URLSearchParams({ session: "expired" });
  const safe = safeReturnTo(role, returnTo ?? null);
  if (safe) params.set("returnTo", safe);
  return `${loginPaths[role]}?${params}`;
}
let pendingLogin: { role: SessionRole; url: string } | null = null;
export const SESSION_ENDED_EVENT = "noghteh:session-ended";
export function loginDestination(role: SessionRole) {
  return pendingLogin?.role === role ? pendingLogin.url : loginPaths[role];
}
export function isSessionRedirecting() { return pendingLogin !== null; }
function redirectToLogin(role: SessionRole) {
  if (pendingLogin) return;
  const returnTo = window.location.pathname + window.location.search + window.location.hash;
  const url = expiredLoginUrl(role, returnTo);
  pendingLogin = { role, url };
  window.location.replace(url);
}
function notifySessionEnded(role: SessionRole) {
  window.dispatchEvent(new CustomEvent<SessionRole>(SESSION_ENDED_EVENT, { detail: role }));
}
/** Only a 401 for the token actually sent may invalidate the current session. */
export function expireSession(role: SessionRole, sentToken: string): boolean {
  if (getRoleToken(role) !== sentToken) return false;
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  const pageRole = protectedPageRole(path);
  const sameRoleSignup = (path === loginPaths[role] && new URLSearchParams(window.location.search).get("mode") === "signup");
  const shouldRedirect = pageRole === role || sameRoleSignup || (!pageRole && !isAuthPage(path) && roles.every(other => other === role || !getRoleToken(other)));
  if (!clearRoleSession(role, sentToken)) return false;
  if (shouldRedirect) redirectToLogin(role);
  else notifySessionEnded(role);
  return true;
}
export function checkSessionToken(role: SessionRole, token: string): boolean {
  if (getRoleToken(role) !== token) return false;
  const expiry = getExpiry(role, token);
  if (expiry !== null && expiry <= Date.now()) {
    expireSession(role, token);
    return false;
  }
  return true;
}
/** No polling API calls; checks local expiry on timer, focus, and tab resume. */
export function startSessionMonitor() {
  const observedRoles = new Set<SessionRole>();
  const check = () => {
    if (pendingLogin) return;
    const role = protectedPageRole(window.location.pathname);
    // storage.clear() has no key/oldValue. Focus must also recover when the
    // storage event was missed while the tab was suspended.
    if (role && observedRoles.has(role) && !getRoleToken(role)) {
      redirectToLogin(role);
      return;
    }
    for (const candidate of role ? [role, ...roles.filter(other => other !== role)] : roles) {
      const token = getRoleToken(candidate);
      if (token) {
        observedRoles.add(candidate);
        checkSessionToken(candidate, token);
      }
      if (pendingLogin) break;
    }
  };
  // A localStorage token can be cleared by another tab. Do not interrupt a
  // different role's page, and do not clear a new token written in the meantime.
  const onStorage = (event: StorageEvent) => {
    if (pendingLogin) return;
    const role = protectedPageRole(window.location.pathname);
    const keyRole =
    event.key === employerKey
      ? "employer"
      : event.key === seekerKey
        ? "jobseeker"
        : event.key === adminKey
          ? "admin"
          : event.key === "parent_access_token" || event.key === "parent_auth"
            ? "parent"
            : null;
    if (role && role === keyRole && event.oldValue && !event.newValue && !getRoleToken(role)) redirectToLogin(role);
    else check();
  };
  check();
  const timer = window.setInterval(check, 1000);
  window.addEventListener("focus", check);
  window.addEventListener("storage", onStorage);
  document.addEventListener("visibilitychange", check);
  return () => { window.clearInterval(timer); window.removeEventListener("focus", check); window.removeEventListener("storage", onStorage); document.removeEventListener("visibilitychange", check); };
}
