import { getRoleToken } from "@/services/api/session";
import { demoCourses, type Course } from "./model";
export type Role = "employer"|"seeker";
export function scope(role:Role) {
  const token=getRoleToken(role==="employer"?"employer":"jobseeker");
  if(!token)return null;
  // Session-specific, never persist the bearer token itself.
  let a=2166136261,b=0x9e3779b9;
  for(let i=0;i<token.length;i++){a=Math.imul(a^token.charCodeAt(i),16777619);b=Math.imul(b^token.charCodeAt(i),2246822519);}
  return "noghteh.internship.preview.v1."+role+"."+ (a>>>0).toString(36)+(b>>>0).toString(36);
}
export function readCourses(role:Role):Course[]{
  const key=scope(role);if(!key)return [];
  try {const raw=sessionStorage.getItem(key);if(raw){const result=JSON.parse(raw);if(Array.isArray(result))return result;}}catch{/* local fallback */}
  return demoCourses(role);
}
export function saveCourses(role:Role,courses:Course[]){
  const key=scope(role);if(!key)throw new Error("نشست معتبر نیست.");
  sessionStorage.setItem(key,JSON.stringify(courses));
  window.dispatchEvent(new Event("local-collaboration-changed"));
}
