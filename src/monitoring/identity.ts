import { getEmployerLoginType, getExpiry, getRoleToken, protectedPageRole, type SessionRole } from "@/services/api/session";
import { useAuthStore } from "@/store/auth/useAuthStore";
import { useParentAuthStore } from "@/store/auth/useParentAuthStore";
import { setMonitoringIdentityProvider } from "./privacy";

const roles: SessionRole[] = ["jobseeker", "employer", "parent", "admin"];
const identities = new Map<SessionRole, { token: string; id: string }>();

export function rememberMonitoringIdentity(role: SessionRole, id: unknown, token = getRoleToken(role), employerType?: "individual" | "legal") {
  const numericId = typeof id === "number" || typeof id === "string" ? String(id) : "";
  if (!token || getRoleToken(role) !== token || !/^[1-9]\d{0,14}$/.test(numericId) || role === "admin") return;
  const type = role === "employer" ? employerType ?? getEmployerLoginType(token) : null;
  if (role === "employer" && !type) return;
  identities.set(role, { token, id: (type ? role + ":" + type : role) + ":" + numericId });
}
function validToken(role: SessionRole) {
  const token = getRoleToken(role);
  if (!token) return null;
  const expiry = getExpiry(role, token);
  return expiry !== null && expiry <= Date.now() ? null : token;
}
export function startMonitoringIdentity() {
  const syncAuth = (state: ReturnType<typeof useAuthStore.getState>) => {
    const user = state.user;
    if (state.isAuthenticated && user && "id" in user && (user.role === "jobseeker" || user.role === "employer")) {
      rememberMonitoringIdentity(user.role, user.id);
    }
  };
  const syncParent = (state: ReturnType<typeof useParentAuthStore.getState>) => {
    if (state.isAuthenticated && state.parent) rememberMonitoringIdentity("parent", state.parent.id);
    else identities.delete("parent");
  };
  syncAuth(useAuthStore.getState());
  syncParent(useParentAuthStore.getState());
  const stopAuth = useAuthStore.subscribe((state, previous) => {
    if (state.user !== previous.user || state.isAuthenticated !== previous.isAuthenticated) {
      if (previous.user?.role && previous.user !== state.user) identities.delete(previous.user.role);
      syncAuth(state);
    }
  });
  const stopParent = useParentAuthStore.subscribe((state, previous) => {
    if (state.parent !== previous.parent || state.isAuthenticated !== previous.isAuthenticated) syncParent(state);
  });
  setMonitoringIdentityProvider(() => {
    const sessions = roles.filter(role => Boolean(validToken(role)));
    for (const [role, record] of identities) if (validToken(role) !== record.token) identities.delete(role);
    const pageRole = protectedPageRole(window.location.pathname);
    const role = pageRole ? (sessions.includes(pageRole) ? pageRole : undefined) : sessions.length === 1 ? sessions[0] : undefined;
    if (!role) return undefined;
    return { role, id: identities.get(role)?.id };
  });
  return () => { stopAuth(); stopParent(); identities.clear(); setMonitoringIdentityProvider(() => undefined); };
}
