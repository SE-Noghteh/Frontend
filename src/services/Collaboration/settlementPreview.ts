import type { ServerWorkflow, ServerSchedule } from "@/services/Employer/agreementWorkflowApi";
import type { EmployerAgreement } from "@/types/Agreement/agreement";

// UI projection only. Never mutate a server contract, wallet, or verified passport.
export interface PreviewInput {
  id: number; employer_id?: number; job_seeker_id?: number; created_at?: string;
  active_version_id?: number; status: string; amount_toman?: number; held_amount_toman?: number;
  payment_status?: string; payment_mode?: string; opportunity_type?: string;
  delivery_status?: string; settlement_status?: string; dispute_status?: string;
  requires_parent_approval?: boolean; workflow?: {
    versions?: {id:number;approvals?: NonNullable<ServerWorkflow["versions"]>[number]["approvals"]}[];
    change_requests?: {status?:string}[];
    deliveries?: {id:number;decision?:string;decided_at?:string}[];
    settlement?: ServerWorkflow["settlement"]; dispute?: ServerWorkflow["dispute"]; disputes?: ServerWorkflow["disputes"];
  }; payment_schedule?: ServerSchedule;
}
const positive = (n?: number) => Number.isSafeInteger(n) && Number(n) > 0;
const approved = (s?: string) => s === "approve" || s === "approved";
const closedDispute = ["resolved", "completed", "closed", "cancelled"];
const finishedChange = ["approved", "applied", "rejected", "reject", "cancelled", "expired", "failed"];
export const previewLabel = "تحویل تأیید شده";
export function settlementPreviewFromApi(a: PreviewInput) {
  if (a.status !== "in_progress" || a.held_amount_toman !== 0 || !positive(a.id) || !positive(a.employer_id) || !positive(a.job_seeker_id) || !positive(a.active_version_id) || !a.created_at || !Number.isFinite(Date.parse(a.created_at))) return undefined;
  const amount = a.amount_toman;
  if (typeof amount !== "number" || !Number.isSafeInteger(amount) || amount < 0) return undefined;
  const w = a.workflow;
  const version = w?.versions?.find(v => v.id === a.active_version_id);
  const consent=version?.approvals?.filter(x=>x.role==="parent").at(-1)?.decision;
  if (consent==="reject"||consent==="rejected"||(a.requires_parent_approval !== false && !approved(consent))) return undefined;
  if (w?.change_requests?.some(c=>!finishedChange.includes(c.status??""))) return undefined;
  const latest = [...(w?.deliveries??[])].sort((x,y)=>x.id-y.id).at(-1);
  if (!latest || !positive(latest.id) || !approved(latest.decision) || !latest.decided_at || !Number.isFinite(Date.parse(latest.decided_at)) || (a.delivery_status && !approved(a.delivery_status))) return undefined;
  const s = w?.settlement;
  if (!s || s.status !== "pending" || (a.settlement_status && a.settlement_status !== "pending") || s.seeker_amount_toman !== 0 || s.employer_amount_toman !== 0 || s.recorded_at || s.reference) return undefined;
  if ((a.dispute_status && !["none","not_started",...closedDispute].includes(a.dispute_status)) || [w?.dispute,...(w?.disputes??[])].some(d=>d?.id&&!closedDispute.includes(d.status??""))) return undefined;
  const schedule = a.payment_schedule;
  const unpaid = a.opportunity_type === "internship" && (a.payment_mode??schedule?.mode)==="unpaid";
  if (unpaid && (amount !== 0 || (a.payment_status && a.payment_status !== "simulated"))) return undefined;
  if (!unpaid && a.opportunity_type === "work" && a.payment_status !== "simulated") return undefined;
  if (!unpaid && a.opportunity_type === "internship" && a.payment_status && a.payment_status !== "simulated") return undefined;
  if (a.opportunity_type === "internship") {
    // No actual funding or payout may be substituted. All positive installments must already be simulated.
    if (!schedule || schedule.funded_toman !== 0 || schedule.paid_out_toman !== 0 || schedule.total_toman !== amount) return undefined;
    const parts = schedule.installments??[];
    if (parts.some(p=>!Number.isSafeInteger(p.amount_toman)||p.amount_toman<0|| (p.amount_toman>0 && p.funding_status!=="simulated") || p.paid_out_at || (p.payout_status && !["pending","not_started","unpaid","not_applicable"].includes(p.payout_status)))) return undefined;
    if (parts.reduce((sum,p)=>sum+p.amount_toman,0)!==amount) return undefined;
  } else if (a.opportunity_type !== "work") return undefined;
  return {amount, unpaid, at:latest.decided_at, key:`zedlancer:demo-review:v2:${a.employer_id}:${a.job_seeker_id}:${a.id}:${a.created_at}:${a.active_version_id}:${latest.id}:${latest.decided_at}`};
}
export function settlementPreview(a: EmployerAgreement) {
  return settlementPreviewFromApi({id:Number(a.id),employer_id:a.employerId,job_seeker_id:a.jobSeekerId,created_at:a.createdAt,active_version_id:a.activeVersionId,status:a.status,amount_toman:a.amount,held_amount_toman:a.heldAmountKnown?a.heldAmount:undefined,payment_status:a.paymentStatus,payment_mode:a.paymentMode,opportunity_type:a.opportunityType,delivery_status:a.deliveryStatus,settlement_status:a.settlementStatus,dispute_status:a.disputeStatus,requires_parent_approval:a.requiresParentApproval,workflow:a.serverWorkflow,payment_schedule:a.paymentSchedule});
}
export type SettlementPreview = NonNullable<ReturnType<typeof settlementPreviewFromApi>>;
export type PreviewRating = {stars:number;comment:string;at:string};
export type PreviewRole = "employer"|"seeker";
export const previewRatingKey = (key:string,role:PreviewRole) => `${key}:${role}`;
const valid = (v:unknown):v is PreviewRating => {if(!v||typeof v!=="object")return false;const r=v as PreviewRating;return Number.isInteger(r.stars)&&r.stars>=1&&r.stars<=5&&typeof r.comment==="string"&&r.comment.trim().length>0&&r.comment.length<=1000&&typeof r.at==="string"&&Number.isFinite(Date.parse(r.at));};
export const ratingEvent = "zedlancer:demo-review-change";
// Use the same immutable contract/participant/version/delivery identity in both
// dashboards. Delivery timestamps are not identity fields. Keep v2 records readable.
const legacyRatingPattern=/^zedlancer:demo-review:v2:(\d+):(\d+):(\d+):(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})):(\d+):(\d+):(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})):(employer|seeker)$/;
const stableRatingPattern=/^zedlancer:demo-review:v3:\d+:\d+:\d+:\d+:\d+:\d+:(employer|seeker)$/;
function canonicalRatingKey(key:string):string {
  const m=legacyRatingPattern.exec(key);
  if(!m)return key;
  const created=Date.parse(m[4]);
  if(!Number.isFinite(created))return key;
  // Retain the creation second to distinguish reused database IDs, without
  // relying on the fractional timestamp precision of different API views.
  return `zedlancer:demo-review:v3:${m[1]}:${m[2]}:${m[3]}:${Math.floor(created/1000)}:${m[5]}:${m[6]}:${m[8]}`;
}
export function ratingSnapshot(key:string) {
  try {
    const canonical=canonicalRatingKey(key);
    const normalized=localStorage.getItem(canonical)??"";
    if(parsePreviewRating(normalized))return normalized;
    const direct=localStorage.getItem(key)??"";
    if(parsePreviewRating(direct))return direct;
    if(!stableRatingPattern.test(canonical))return "";
    const prefix=canonical.split(":").slice(3,6).join(":");
    let best="", bestAt=-Infinity;
    for(let i=0;i<localStorage.length;i++){
      const candidate=localStorage.key(i);
      if(!candidate?.startsWith(`zedlancer:demo-review:v2:${prefix}:`)||canonicalRatingKey(candidate)!==canonical)continue;
      const raw=localStorage.getItem(candidate)??"", value=parsePreviewRating(raw);
      if(value&&Date.parse(value.at)>bestAt){best=raw;bestAt=Date.parse(value.at);}
    }
    return best;
  } catch {return "";}
}
export function parsePreviewRating(raw:string):PreviewRating|undefined {try{const v:unknown=JSON.parse(raw);return valid(v)?v:undefined;}catch{return undefined;}}
export function writePreviewRating(key:string,stars:number,comment:string) {
  const v={stars,comment:comment.trim(),at:new Date().toISOString()};
  if(!valid(v))throw new Error("امتیاز و نظر معتبر وارد کنید.");
  if(parsePreviewRating(ratingSnapshot(key)))throw new Error("نظر قبلاً ثبت شده است.");
  localStorage.setItem(canonicalRatingKey(key),JSON.stringify(v));
  window.dispatchEvent(new Event(ratingEvent));
  return v;
}
