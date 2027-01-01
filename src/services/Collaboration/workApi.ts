import { monitorFetch } from "@/monitoring/api";
import { getRoleToken, checkSessionToken, expireSession, type SessionRole } from "@/services/api/session";
export type WorkRole = "employer" | "seeker" | "parent";
export type WorkPhase = "agreements" | "collaborations";
export type WorkVersion = {title:string;description:string;acceptance_criteria?:string;delivery_date:string;payment_percent?:number};
export type WorkTerms = {amount_toman:number;start_date:string;delivery_deadline:string;release_mode?:"per_version"|"end";requires_parent_approval?:boolean};
export type WorkActionName = "submit_terms"|"approve_terms"|"cancel_terms"|"submit_delivery_plan"|"edit_posting"|"respond_delivery_plan_comment"|"review_delivery_plan"|"approve_final"|"decide_parent_approval"|"submit_version"|"review_version"|"rate_work";
export type WorkAction = {name:WorkActionName;method:"PUT"|"POST";path:string};
export type WorkSummary = {id:number;title:string;status:string};
export type WorkPlan = {revision:number;versions:WorkVersion[];approved_versions?:number[];comments?:{version:number;comment:string;response?:{decision:"reject";reason:string}}[];decision?:string};
export type WorkEvidence = {id:number;name:string;download_path:string};
export type WorkDelivery = {version:number;approved:boolean;released_toman?:number;submission?:{attempt:number;comment?:string;decision?:string;attachments?:WorkEvidence[]}};
export type WorkDetail = WorkSummary & {actions?:WorkAction[];terms?:WorkTerms;expected_output?:string;delivery_format?:string;delivery_plan?:WorkPlan;final_approvals?:{employer?:boolean;job_seeker?:boolean};collaboration_path?:string;chat?:{history_path?:string;websocket_path?:string};current_version?:number;deliveries?:WorkDelivery[];funding?:{shortfall_toman?:number;wallet_balance_toman?:number};held_toman?:number;released_toman?:number};
export type WorkRating = {role:string;score:number;comment?:string};
export type WorkChat = {can_send:boolean;messages:{id:number;sender:"employer"|"job_seeker";text:string;created_at?:string}[];next_before_id?:number};
const roles:Record<WorkRole,SessionRole>={employer:"employer",seeker:"jobseeker",parent:"parent"};
const prefixes:Record<WorkRole,string>={employer:"employer",seeker:"job-seekers",parent:"parents"};
export const workToken=(role:WorkRole)=>getRoleToken(roles[role]);
export const workKey=(role:WorkRole,phase:WorkPhase)=>["work",role,workToken(role),phase] as const;
export class WorkApiError extends Error {status:number;constructor(status:number,message:string){super(message);this.status=status;}}
export function workPath(role:WorkRole,phase:WorkPhase,id?:number){if(id!==undefined&&(!Number.isSafeInteger(id)||id<1))throw new Error("شناسه قرارداد معتبر نیست.");return `/${prefixes[role]}/work-${phase}${id===undefined?"":"/"+id}`;}
export function normalizeWorkPath(path:string){if(typeof path!=="string"||!/^\/(?:v1\/)?[a-z][a-z0-9/_-]*$/.test(path)||path.includes("//"))throw new Error("مسیر عملیات سرور معتبر نیست.");return path.replace(/^\/v1(?=\/)/,"");}
async function request<T>(role:WorkRole,path:string,init:RequestInit={},accept="application/json"):Promise<T>{
 const token=workToken(role);if(!token||!checkSessionToken(roles[role],token))throw new WorkApiError(401,"ابتدا وارد حساب خود شوید.");
 const headers=new Headers(init.headers);headers.set("Accept",accept);headers.set("Authorization","Bearer "+token);if(init.body&&!(init.body instanceof FormData))headers.set("Content-Type","application/json");
 const r=await monitorFetch("/v1"+path,{...init,headers,cache:"no-store",credentials:"omit",signal:init.signal??AbortSignal.timeout(30000)});
 if(r.status===401)expireSession(roles[role],token);
 if(r.ok&&accept==="text/html")return await r.text() as T;
 const data=await r.json().catch(()=>null);
 if(!r.ok){const fields=data?.messages;throw new WorkApiError(r.status,[data?.message??data?.error??`خطای سرور (${r.status})`,...(fields&&typeof fields==="object"?Object.values(fields):[])].join(" — "));}
 if(r.status!==204&&data===null)throw new Error("پاسخ سرور معتبر نیست.");
 return data as T;
}
export { request as requestForRole };
export async function listWork(role:Exclude<WorkRole,"parent">,phase:WorkPhase){const result:WorkSummary[]=[];const ids=new Set<number>();for(let offset=0;;offset+=100){const rows=await request<WorkSummary[]>(role,workPath(role,phase)+"?limit=100&offset="+offset);if(!Array.isArray(rows))throw new Error("فهرست قراردادها معتبر نیست.");for(const row of rows){if(!Number.isSafeInteger(row.id)||row.id<1||ids.has(row.id)||typeof row.title!=="string"||typeof row.status!=="string")throw new Error("پاسخ فهرست قراردادها معتبر نیست.");ids.add(row.id);result.push(row);}if(rows.length<100)return result;}}
export async function getWork(role:WorkRole,phase:WorkPhase,id:number){const d=await request<WorkDetail>(role,workPath(role,phase,id));if(d?.id!==id||typeof d.title!=="string"||typeof d.status!=="string")throw new Error("پاسخ قرارداد معتبر نیست.");return d;}
const suffix:Record<Exclude<WorkActionName,"edit_posting">,string>={submit_terms:"terms",approve_terms:"terms/approval",cancel_terms:"terms/cancellation",submit_delivery_plan:"delivery-plan",respond_delivery_plan_comment:"delivery-plan/comments/response",review_delivery_plan:"delivery-plan/review",approve_final:"final-approval",decide_parent_approval:"parent-decision",submit_version:"",review_version:"",rate_work:"ratings"};
const roleActions:Record<WorkRole,WorkActionName[]>={employer:["submit_terms","cancel_terms","submit_delivery_plan","edit_posting","respond_delivery_plan_comment","approve_final","review_version","rate_work"],seeker:["approve_terms","cancel_terms","review_delivery_plan","approve_final","submit_version","rate_work"],parent:["decide_parent_approval"]};
export function actionPath(role:WorkRole,phase:WorkPhase,id:number,action:WorkAction):string{
 if(!roleActions[role].includes(action.name)||action.name==="edit_posting")throw new Error("این اقدام در این حساب مجاز نیست.");
 const collab=["submit_version","review_version","rate_work"].includes(action.name);if(collab!==(phase==="collaborations"))throw new Error("مرحله عملیات معتبر نیست.");
 const base=workPath(role,phase,id)+"/";const path=normalizeWorkPath(action.path);
 const expectedMethod=action.name==="rate_work"?"POST":"PUT";
 if(action.method!==expectedMethod||!path.startsWith(base))throw new Error("مسیر عملیات با قرارداد مطابقت ندارد.");
 const tail=path.slice(base.length);
 if(action.name==="submit_version"||action.name==="review_version"){const pattern=action.name==="submit_version"?/^versions\/[1-9]\d*\/submissions\/[1-9]\d*$/:/^versions\/[1-9]\d*\/submissions\/[1-9]\d*\/review$/;if(!pattern.test(tail))throw new Error("مسیر نسخه معتبر نیست.");}
 else if(tail!==suffix[action.name])throw new Error("مسیر عملیات معتبر نیست.");
 return path;
}
export async function performWork(role:WorkRole,phase:WorkPhase,id:number,action:WorkAction,body?:unknown,key?:string){const path=actionPath(role,phase,id,action);return request<WorkDetail>(role,path,{method:action.method,body:body===undefined?undefined:body instanceof FormData?body:JSON.stringify(body),headers:key?{"Idempotency-Key":key}:undefined});}
export async function downloadEvidence(role:Exclude<WorkRole,"parent">,id:number,e:WorkEvidence){const path=normalizeWorkPath(e.download_path);const base=workPath(role,"collaborations",id);if(!path.startsWith(base+"/")||!/^\/versions\/[1-9]\d*\/submissions\/[1-9]\d*\/attachments\/[1-9]\d*$/.test(path.slice(base.length)))throw new Error("مسیر پیوست معتبر نیست.");const r=await request<{url:string}>(role,path);const u=new URL(r.url);if(!["https:","http:"].includes(u.protocol)||u.username||u.password)throw new Error("لینک دریافت معتبر نیست.");window.location.assign(u.href);}
export const getWorkRatings=(role:Exclude<WorkRole,"parent">,id:number)=>request<WorkRating[]>(role,workPath(role,"collaborations",id)+"/ratings");
export const workStatusLabels:Record<string,string>={awaiting_revisions:"در انتظار اصلاح کارفرما",awaiting_signatures:"در انتظار امضای قرارداد",awaiting_work_terms:"آماده‌سازی شرایط",awaiting_work_terms_approval:"بررسی شرایط توسط کارجو",awaiting_work_delivery_plan:"تنظیم برنامه تحویل",awaiting_work_delivery_plan_review:"بررسی نسخه‌ها",awaiting_work_final_approval:"امضای نهایی",awaiting_parent_approval:"در انتظار تأیید والد",awaiting_work_funding:"در انتظار تأمین وجه",awaiting_employer_payment:"در انتظار تأمین وجه",scheduled:"در انتظار شروع",in_progress:"در حال انجام",completed:"تکمیل شده",cancelled:"لغو شده",cancelled_by_employer:"لغو توسط کارفرما",cancelled_by_job_seeker:"لغو توسط کارجو",parent_rejected:"رد توسط والد",job_seeker_rejected:"رد توسط کارجو",expired:"منقضی شده"};
export const workLabel=(status:string)=>Object.hasOwn(workStatusLabels, status) ? workStatusLabels[status] : "وضعیت نامشخص";
export const workNegotiating=(status:string)=>["awaiting_work_terms","awaiting_work_terms_approval","awaiting_work_delivery_plan","awaiting_work_delivery_plan_review","awaiting_work_final_approval","awaiting_parent_approval","awaiting_job_seeker_approval"].includes(status);
