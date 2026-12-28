import { parsePreviewRating, previewRatingKey, ratingEvent, ratingSnapshot, settlementPreviewFromApi } from "@/services/Collaboration/settlementPreview";
import { httpClient } from "@/services/api/httpClient";
import type { ServerRating } from "@/services/Employer/agreementWorkflowApi";
import { getRoleToken } from "@/services/api/session";
import { getSeekerAgreement, type CollaborationCard } from "./seekerCollaborationApi";
import type { EmployerReview, PortfolioItem, ProjectDetail } from "./seekerPassportApi";
import type { SeekerAgreement } from "./seekerCollaborationApi";

export interface CompletionEvidence {
  detail: SeekerAgreement;
  card: CollaborationCard;
  previewKey?: string;
}
export function completionEvidence(detail: SeekerAgreement, card: CollaborationCard, accountId: number): CompletionEvidence | undefined {
  if (detail.id !== card.contract_id || detail.job_posting_id !== card.job_posting_id || detail.job_seeker_id !== accountId) return;
  const preview = settlementPreviewFromApi(detail);
  if (detail.status !== "completed" && !preview) return;
  return { detail, card, previewKey: preview?.key };
}
export async function getCompletionEvidence(cards: CollaborationCard[], accountId: number, token: string, signal?: AbortSignal) {
  const result: CompletionEvidence[] = [];
  let failed = false;
  for (let i = 0; i < cards.length; i += 5) {
    if (signal?.aborted || getRoleToken("jobseeker") !== token) throw new Error("نشست کاربری تغییر کرده است.");
    const batch = await Promise.allSettled(cards.slice(i, i + 5).map(async card => {
      const e=completionEvidence(await getSeekerAgreement(String(card.contract_id)),card,accountId);
      if(!e)return;
      if(!e.detail.workflow?.ratings?.some(r=>["individual_employer","legal_employer"].includes(r.role??"")&&validScore(r.score)) && getRoleToken("jobseeker")===token && !signal?.aborted){
        try{const {data}=await httpClient.get<ServerRating[]>(`/contracts/${e.detail.id}/ratings`,{signal});if(Array.isArray(data))e.detail={...e.detail,workflow:{...e.detail.workflow,ratings:data}};}catch{/* The passport reviews endpoint remains authoritative. */}
      }
      return e;
    }));
    for (const r of batch) {
      if (r.status === "rejected") failed = true;
      else if (r.value) result.push(r.value);
    }
  }
  if (signal?.aborted || getRoleToken("jobseeker") !== token) throw new Error("نشست کاربری تغییر کرده است.");
  return { items: result, failed };
}
const validScore = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 5;
export function reviewFromEvidence(e: CompletionEvidence): EmployerReview | undefined {
  const r = e.detail.workflow?.ratings?.find(r => (r.role === "individual_employer" || r.role === "legal_employer") && validScore(r.score));
  const local = !r && e.previewKey ? parsePreviewRating(ratingSnapshot(previewRatingKey(e.previewKey, "employer"))) : undefined;
  if (!r && !local) return;
  return { contract_id: e.detail.id, title: e.detail.title, employer_name: e.card.employer_name, opportunity_type: e.card.opportunity_type, score: r?.score ?? local?.stars, comment: r?.comment ?? local?.comment, created_at: r?.created_at ?? local?.at, browserOnly: !r };
}
export function projectFromEvidence(e: CompletionEvidence): ProjectDetail {
  const d = e.detail;
  const latest = [...(d.workflow?.deliveries ?? [])].sort((a,b)=>a.id-b.id).at(-1);
  const delivery = latest && ["approve", "approved"].includes(latest.decision ?? "") ? latest : undefined;
  const rawSkills = d.terms?.skills;
  return { contract_id:d.id, title:d.title, opportunity_type:e.card.opportunity_type, rating:reviewFromEvidence(e)?.score,
    skills:Array.isArray(rawSkills)?rawSkills.filter((s):s is string=>typeof s==="string" && !!s.trim()):[],
    links:delivery?.links??[], files:(delivery?.attachments??[]).map(a=>({name:a.name,content_type:a.content_type,size:a.size,deliveryAttachment:{contractId:d.id,deliveryId:delivery!.id,attachmentId:a.id}})) };
}
const storageKey = (accountId:number) => `zedlancer:passport-project-drafts:v1:${accountId}`;
const localEvent = "zedlancer:passport-project-change";
interface LocalProject { contractId:number; createdAt:string; previewKey:string; description:string; savedAt:string }
function records(raw:string): LocalProject[] {
  try {const v:unknown=JSON.parse(raw);if(!Array.isArray(v))return [];return v.filter((r):r is LocalProject=>!!r&&Number.isSafeInteger(r.contractId)&&r.contractId>0&&typeof r.createdAt==="string"&&typeof r.previewKey==="string"&&typeof r.description==="string"&&r.description.trim().length>0&&r.description.length<=5000&&typeof r.savedAt==="string");}catch{return [];}
}
function rawRecords(accountId:number) {try{return localStorage.getItem(storageKey(accountId))??"[]";}catch{return "[]";}}
export function subscribePassportBrowser(callback:()=>void) {
  window.addEventListener("storage",callback);window.addEventListener(ratingEvent,callback);window.addEventListener(localEvent,callback);
  return ()=>{window.removeEventListener("storage",callback);window.removeEventListener(ratingEvent,callback);window.removeEventListener(localEvent,callback);};
}
export function passportBrowserSnapshot(accountId:number, evidence:CompletionEvidence[]) {
  return JSON.stringify([rawRecords(accountId),...evidence.map(e=>e.previewKey?ratingSnapshot(previewRatingKey(e.previewKey,"employer")):"")]);
}
function matchingRecord(r:LocalProject,e:CompletionEvidence) {return r.contractId===e.detail.id && r.createdAt===e.detail.created_at && (e.previewKey?r.previewKey===e.previewKey:e.detail.status==="completed");}
export function localPortfolioItems(accountId:number,evidence:CompletionEvidence[]): PortfolioItem[] {
  return records(rawRecords(accountId)).flatMap(r=>{
    const e=evidence.find(e=>matchingRecord(r,e));if(!e)return [];
    const project=projectFromEvidence(e);
    return [{id:-r.contractId,source:"project" as const,title:project.title,description:r.description,files:project.files,links:project.links,skills:project.skills,project,created_at:r.savedAt,browserOnly:true}];
  });
}
function checkSession(token:string) {if(!token||getRoleToken("jobseeker")!==token)throw new Error("نشست کاربری تغییر کرده است.");}
export async function saveLocalProject(accountId:number,token:string,e:CompletionEvidence,description:string,editing=false) {
  checkSession(token);
  const fresh=completionEvidence(await getSeekerAgreement(String(e.detail.id)),e.card,accountId);
  checkSession(token);
  const old=records(rawRecords(accountId));const existing=old.find(r=>r.contractId===e.detail.id);
  const text=description.trim();
  if(!fresh||!fresh.detail.created_at||!text||text.length>5000||(!editing&&(!fresh.previewKey||fresh.previewKey!==e.previewKey))|| (editing&&(!existing||!matchingRecord(existing,fresh))))throw new Error("وضعیت همکاری تغییر کرده است؛ اطلاعات را دوباره دریافت کنید.");
  if(!editing&&existing&&matchingRecord(existing,fresh))throw new Error("نمونه‌کار قبلاً ذخیره شده است.");
  const record:LocalProject={contractId:fresh.detail.id,createdAt:fresh.detail.created_at,previewKey:fresh.previewKey??existing!.previewKey,description:text,savedAt:existing?.savedAt??new Date().toISOString()};
  localStorage.setItem(storageKey(accountId),JSON.stringify([...old.filter(r=>r.contractId!==record.contractId),record]));window.dispatchEvent(new Event(localEvent));
}
export function removeLocalProject(accountId:number,token:string,contractId:number) {
  checkSession(token);localStorage.setItem(storageKey(accountId),JSON.stringify(records(rawRecords(accountId)).filter(r=>r.contractId!==contractId)));window.dispatchEvent(new Event(localEvent));
}
