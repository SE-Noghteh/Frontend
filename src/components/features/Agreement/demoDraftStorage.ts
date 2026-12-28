import { getRoleToken } from "@/services/api/session";
import { canCollaborate, type Draft, type Role } from "./model";

// Session-only preview, never an authorization or a real contract record.
const prefix = "zedlancer:agreement-studio:demo:v2:";
function owner(role: Role) {
  const token = getRoleToken(role === "seeker" ? "jobseeker" : "employer");
  if (!token) return null;
  let hash = 2166136261;
  for (const char of token) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return role + ":" + token.length + ":" + (hash >>> 0);
}
function key(role:Role,id:string) { const marker=owner(role); return marker?prefix+marker+":"+encodeURIComponent(id):null; }
export function readDemoDraft(role: Role,id="sample"): Draft | null {
  try {
    const k=key(role,id); if(!k)return null;
    const raw = sessionStorage.getItem(k);
    if (!raw) return null;
    const d:Draft=JSON.parse(raw);
    if (!d || !Array.isArray(d.milestones) || typeof d.termsAccepted!=="boolean") return null;
    return d;
  } catch { return null; }
}
export function saveDemoDraft(role: Role, draft: Draft,id="sample") {
  try { const k=key(role,id); if(k) sessionStorage.setItem(k,JSON.stringify(draft)); } catch { /* Preview remains usable in memory. */ }
}
export function listDemoCollaborations(role:Role):{id:string;draft:Draft}[] {
  try {
    const marker=key(role,""); if(!marker)return [];
    return Object.keys(sessionStorage).filter(k=>k.startsWith(marker)).flatMap(k=>{
      const id=decodeURIComponent(k.slice(marker.length));
      const draft=readDemoDraft(role,id);
      return draft&&canCollaborate(draft)?[{id,draft}]:[];
    });
  }catch{return [];}
}
export function demoPath(role:Role,collaboration:boolean,id="sample") {
  return `/${role}/${collaboration?"collabs":"agreements"}/studio-demo${id==="sample"?"":"?draft="+encodeURIComponent(id)}`;
}
