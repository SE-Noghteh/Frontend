import { getRoleToken } from "@/services/api/session";
import type { Draft, Role } from "./model";

const key = "zedlancer:agreement-studio:demo:v1";
// A non-secret owner marker prevents accidental reuse across logins/tabs.
// It is NOT authorization; real agreements and payments remain server controlled.
function owner(role: Role) {
  const token = getRoleToken(role === "seeker" ? "jobseeker" : "employer");
  if (!token) return null;
  let hash = 2166136261;
  for (const char of token) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return role + ":" + token.length + ":" + (hash >>> 0);
}
export function readDemoDraft(role: Role): Draft | null {
  try {
    const marker = owner(role);
    const raw = sessionStorage.getItem(key);
    if (!raw || !marker) return null;
    const value = JSON.parse(raw);
    if (value.owner !== marker || !value.draft || !Array.isArray(value.draft.milestones)) return null;
    return value.draft;
  } catch { return null; }
}
export function saveDemoDraft(role: Role, draft: Draft) {
  try {
    const marker = owner(role);
    if (marker) sessionStorage.setItem(key,JSON.stringify({owner:marker,draft}));
  } catch { /* The preview remains usable in memory. */ }
}
