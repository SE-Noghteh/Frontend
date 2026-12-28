import { useSyncExternalStore } from "react";
export type PhotoKind = "seeker" | "individual" | "legal";
const eventName = "zedlancer:profile-photo";
export function photoKey(kind: PhotoKind, id?: string) {
  return id ? `zedlancer:${kind}:${kind === "seeker" ? "passport-avatar" : "profile-avatar"}:${id}` : undefined;
}
function subscribe(callback: () => void) {
  window.addEventListener(eventName, callback);
  window.addEventListener("storage", callback);
  return () => { window.removeEventListener(eventName, callback); window.removeEventListener("storage", callback); };
}
export function useProfilePhoto(key?: string) {
  return useSyncExternalStore(subscribe, () => {
    try { const value = key ? localStorage.getItem(key) : null; return value?.startsWith("data:image/jpeg;base64,") ? value : null; } catch { return null; }
  }, () => null);
}
export function saveProfilePhoto(key: string, photo: string | null) {
  if (photo) localStorage.setItem(key, photo); else localStorage.removeItem(key);
  window.dispatchEvent(new Event(eventName));
}
