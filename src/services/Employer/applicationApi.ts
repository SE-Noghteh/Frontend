import { monitorFetch } from "@/monitoring/api";
import { completionEvidence, localPortfolioItems, reviewFromEvidence, type CompletionEvidence } from "@/services/Seeker/passportCompletion";
import type { SeekerAgreement, CollaborationCard } from "@/services/Seeker/seekerCollaborationApi";
import type { EmployerReview } from "@/services/Seeker/seekerPassportApi";
import type { ServerRating } from "./agreementWorkflowApi";
import { getEmployerAccessToken, PostingApiError } from "./postingApi";
import type { AdApplicant, ApplicantStatus } from "@/components/features/EmployerAdDetail/AdApplicants";
import { checkSessionToken, expireSession } from "@/services/api/session";
import type { AgreementStatus } from "@/types/Agreement/agreement";

export type ApplicationStatus = "pending" | "negotiating" | "rejected" | "closed" | "selected";
export interface EmployerApplication {
  id: number;
  job_posting_id: number;
  job_seeker_id: number;
  first_name?: string;
  avatar_url?: string;
  last_name?: string;
  message?: string;
  match_percent?: number | null;
  created_at: string;
  updated_at?: string;
  status: ApplicationStatus;
  contract_id?: number;
  contract_status?: AgreementStatus;
  closed_reason?: string;
}
interface ApplicationPage { data: EmployerApplication[]; total: number; limit: number; offset: number }
const statuses: Record<ApplicationStatus, ApplicantStatus> = {
  pending: "new", negotiating: "reviewing", rejected: "rejected", closed: "closed", selected: "accepted",
};
export function applicationToApplicant(item: EmployerApplication): AdApplicant {
  const match=typeof item.match_percent==="number"&&Number.isFinite(item.match_percent)&&item.match_percent>=0&&item.match_percent<=100?item.match_percent:undefined;
  return {
    id: String(item.id), name: [item.first_name, item.last_name].filter(Boolean).join(" ") || "کارجو",
    title: "متقاضی همکاری", skills: [], avatar: item.avatar_url,
    match, matchSource: match===undefined?undefined:"api",
    appliedAt: item.created_at, status: statuses[item.status],
    description: item.message, contractId: item.contract_id && item.contract_id > 0 ? String(item.contract_id) : undefined,
    canDecide: item.status === "pending", remote: true,
  };
}
async function request<T>(path: string, token: string | null, init: RequestInit = {}): Promise<T> {
  if (!token || !checkSessionToken("employer", token)) throw new PostingApiError(401, "ابتدا وارد حساب کارفرما شوید.");
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  headers.set("Authorization", `Bearer ${token}`);
  if (init.body) headers.set("Content-Type", "application/json");
  const response = await monitorFetch(`/v1${path}`, { ...init, headers, credentials: "omit", cache: "no-store", signal: init.signal ?? AbortSignal.timeout(30000) });
  if (response.status === 401) expireSession("employer", token);
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new PostingApiError(response.status, typeof payload?.message === "string" ? payload.message : `HTTP ${response.status}`);
  if (!payload) throw new Error("پاسخ سرور معتبر نیست.");
  return payload as T;
}
function validApplication(item: EmployerApplication, postingId: number): boolean {
  return !!item && Number.isSafeInteger(item.id) && item.id > 0 && item.job_posting_id === postingId && Object.hasOwn(statuses, item.status);
}
async function listEmployerApplications(postingId: number | undefined, token: string | null, signal?: AbortSignal, sort: "newest" | "best_match" = "newest"): Promise<EmployerApplication[]> {
  const all = new Map<number, EmployerApplication>();
  const limit = 100;
  let offset = 0;
  while (true) {
    const params = new URLSearchParams({sort, limit: String(limit), offset: String(offset)});
    if (postingId !== undefined) params.set("job_posting_id", String(postingId));
    const page = await request<ApplicationPage>(`/employer/applications?${params}`, token, { signal });
    if (!Array.isArray(page.data) || !Number.isSafeInteger(page.total) || page.total < 0 || !page.data.every(item => item && Number.isSafeInteger(item.job_posting_id) && item.job_posting_id > 0 && validApplication(item, postingId ?? item.job_posting_id))) throw new Error("ساختار فهرست متقاضیان معتبر نیست.");
    const before = all.size;
    for (const item of page.data) all.set(item.id, item);
    offset += page.data.length;
    if (offset >= page.total) break;
    if (!page.data.length || all.size === before) throw new Error("دریافت کامل فهرست متقاضیان امکان‌پذیر نبود.");
  }
  return [...all.values()];
}
export async function getEmployerApplications(postingId: number, token = getEmployerAccessToken(), signal?: AbortSignal, sort: "newest" | "best_match" = "newest"): Promise<EmployerApplication[]> {
  if (!Number.isSafeInteger(postingId) || postingId < 1) throw new Error("شناسه آگهی معتبر نیست.");
  return listEmployerApplications(postingId, token, signal, sort);
}
/** One paginated list for the employer's ad cards, grouped locally by posting. */
export function getEmployerApplicationSummaries(token = getEmployerAccessToken(), signal?: AbortSignal) {
  return listEmployerApplications(undefined, token, signal);
}
export function groupApplicantSummaries(applications: EmployerApplication[]) {
  const groups = new Map<string, {applicantsCount: number; newApplicantsCount: number; applicants: {id: string; name: string; avatar?: string}[]}>();
  for (const item of new Map(applications.map(item => [item.id, item])).values()) {
    const key = String(item.job_posting_id);
    const group = groups.get(key) ?? {applicantsCount: 0, newApplicantsCount: 0, applicants: []};
    group.applicantsCount++;
    if (item.status === "pending") group.newApplicantsCount++;
    if (group.applicants.length < 3) {
      const {id, name, avatar} = applicationToApplicant(item);
      group.applicants.push({id, name, avatar});
    }
    groups.set(key, group);
  }
  return groups;
}
export async function decideEmployerApplication(id: number, decision: "approve" | "reject", token = getEmployerAccessToken()): Promise<EmployerApplication> {
  if (!Number.isSafeInteger(id) || id < 1) throw new Error("شناسه درخواست معتبر نیست.");
  const result = await request<EmployerApplication>(`/employer/applications/${id}/decision`, token, { method: "PUT", body: JSON.stringify({ decision }) });
  if (result.id !== id || !Object.hasOwn(statuses, result.status)) throw new Error("پاسخ تصمیم متقاضی معتبر نیست.");
  return result;
}


export interface ApplicantPortfolioItem {
  id: number;
  title: string;
  description?: string;
  skills?: string[];
  source?: "personal" | "project";
  created_at?: string;
  project?: { contract_id?: number; title?: string; opportunity_type?: "work" | "internship"; rating?: number | null };
  links?: string[];
  files?: { name?: string; url?: string; content_type?: string; size?: number; deliveryAttachment?: {contractId:number; deliveryId:number; attachmentId:number} }[];
  browserOnly?: boolean;
}
export interface ApplicantDetail extends EmployerApplication {
  age?: number;
  verified?: boolean;
  completed_collaborations?: number;
  matched_skills?: string[];
  related_portfolio?: { items?: ApplicantPortfolioItem[]; total?: number };
}
export interface ApplicantResumeData {
  about_me?: string;
  average_rating?: number | null;
  completed_collaborations?: number;
  on_time_delivery_percent?: number | null;
  profile_skills?: string[];
  skills?: { name: string; source?: "verified"; collaboration_count?: number; average_rating?: number | null; last_collaboration_started_on?: string }[];
  recent_collaborations?: { contract_id?: number; title?: string; employer_name?: string; organization_name?: string; rating?: number | null; opportunity_type?: "work" | "internship"; starts_on?: string; ends_on?: string; duration_days?: number; delivered_on?: string; delivery_delay_days?: number; extension_count?: number; revision_count?: number; certificate_included?: boolean; deliveryConfirmed?: boolean }[];
}
interface PortfolioPage { items?: ApplicantPortfolioItem[]; personal_count?: number; project_count?: number }
function validId(id: number) {
  if (!Number.isSafeInteger(id) || id < 1) throw new Error("شناسه درخواست معتبر نیست.");
}
function objectResponse<T extends object>(value: T): T {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("پاسخ سرور معتبر نیست.");
  return value;
}
export async function getApplicantDetail(id: number, token = getEmployerAccessToken(), signal?: AbortSignal): Promise<ApplicantDetail> {
  validId(id);
  const item = objectResponse(await request<ApplicantDetail>(`/employer/applications/${id}`, token, { signal }));
  if (item.id !== id || !Number.isSafeInteger(item.job_posting_id) || !Object.hasOwn(statuses, item.status)) throw new Error("اطلاعات متقاضی معتبر نیست.");
  return item;
}
export async function getApplicantResume(id: number, token = getEmployerAccessToken(), signal?: AbortSignal): Promise<ApplicantResumeData> {
  validId(id);
  const item = objectResponse(await request<ApplicantResumeData>(`/employer/applications/${id}/resume`, token, { signal }));
  if (![item.skills, item.profile_skills, item.recent_collaborations].every(value => value == null || Array.isArray(value))) throw new Error("ساختار رزومه معتبر نیست.");
  return item;
}
export async function getApplicantPortfolio(id: number, token = getEmployerAccessToken(), signal?: AbortSignal): Promise<ApplicantPortfolioItem[]> {
  validId(id);
  const items: ApplicantPortfolioItem[] = [];
  const seen = new Set<number>();
  const limit = 100;
  let offset = 0;
  while (true) {
    const page = objectResponse(await request<PortfolioPage>(`/employer/applications/${id}/portfolio?limit=${limit}&offset=${offset}`, token, { signal }));
    const rows = page.items ?? [];
    if (!Array.isArray(rows) || !rows.every(item => item && Number.isSafeInteger(item.id) && typeof item.title === "string")) throw new Error("ساختار نمونه‌کارها معتبر نیست.");
    let added = 0;
    for (const item of rows) if (!seen.has(item.id)) { seen.add(item.id); items.push(item); added++; }
    offset += rows.length;
    if (rows.length < limit || added === 0) break;
  }
  return items;
}

export interface ApplicantExtras {
  reviews: EmployerReview[];
  collaborations: NonNullable<ApplicantResumeData["recent_collaborations"]>;
  portfolio: ApplicantPortfolioItem[];
  partial: boolean;
}
const validReviewScore = (score: unknown): score is number => typeof score === "number" && Number.isInteger(score) && score >= 1 && score <= 5;
const employerReview = (rating: ServerRating) => !!rating && ["individual_employer", "legal_employer"].includes(rating.role ?? "") && validReviewScore(rating.score);
const tehranDate = (value?: string) => {
  if(!value||!Number.isFinite(Date.parse(value)))return undefined;
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(value));
  return ["year","month","day"].map(type=>parts.find(p=>p.type===type)?.value).join("-");
};

/** Only use contracts belonging to the authenticated employer. Do not query private
 * ratings or attachments from other employers' contracts listed in a public resume. */
export async function getApplicantExtras(applicationId: number, token = getEmployerAccessToken(), signal?: AbortSignal, onlyContract?: number): Promise<ApplicantExtras> {
  const applicant = await getApplicantDetail(applicationId, token, signal);
  validId(applicant.job_seeker_id);
  const eligible: SeekerAgreement[] = [];
  const seen = new Set<number>();
  for (let offset=0;;offset+=100) {
    const rows = await request<SeekerAgreement[]>(`/employer/contracts?limit=100&offset=${offset}`, token, {signal});
    if (!Array.isArray(rows)) throw new Error("فهرست همکاری‌ها معتبر نیست.");
    for (const row of rows) {
      if (!row || !Number.isSafeInteger(row.id) || row.id<1 || seen.has(row.id)) throw new Error("صفحه‌بندی همکاری‌ها معتبر نیست.");
      seen.add(row.id);
      if (row.job_seeker_id === applicant.job_seeker_id && Number.isSafeInteger(row.employer_id) && Number(row.employer_id)>0 && ["completed","in_progress"].includes(row.status) && (onlyContract === undefined || row.id === onlyContract)) eligible.push(row);
    }
    if (rows.length<100) break;
  }
  const evidence: CompletionEvidence[] = [];
  let partial=false;
  for(let i=0;i<eligible.length;i+=5) {
    const batch = await Promise.allSettled(eligible.slice(i,i+5).map(async row=>{
      let detail=await request<SeekerAgreement>(`/contracts/${row.id}`,token,{signal});
      if(detail.id!==row.id||detail.job_seeker_id!==applicant.job_seeker_id||detail.employer_id!==row.employer_id||detail.job_posting_id!==row.job_posting_id) throw new Error("اطلاعات همکاری معتبر نیست.");
      const opportunityType=detail.opportunity_type;
      if(opportunityType!=="work"&&opportunityType!=="internship") return;
      // Some agreement details omit approvals. Fetch only this employer's own versions.
      if(detail.status==="in_progress"&&detail.requires_parent_approval!==false&&detail.active_version_id&&!detail.workflow?.versions?.find(v=>v.id===detail.active_version_id)?.approvals){
        try {const versions=await request<NonNullable<NonNullable<SeekerAgreement["workflow"]>["versions"]>>(`/contracts/${row.id}/versions`,token,{signal});if(Array.isArray(versions))detail={...detail,workflow:{...detail.workflow,versions}};} catch {partial=true;}
      }
      const card: CollaborationCard={contract_id:detail.id,job_posting_id:detail.job_posting_id,title:detail.title,opportunity_type:opportunityType,status:detail.status};
      const e=completionEvidence(detail,card,applicant.job_seeker_id);
      if(!e)return;
      if(!e.detail.workflow?.ratings?.some(employerReview)){
        try{const ratings=await request<ServerRating[]>(`/contracts/${row.id}/ratings`,token,{signal});if(!Array.isArray(ratings))throw new Error("اطلاعات ارزیابی معتبر نیست.");e.detail={...e.detail,workflow:{...e.detail.workflow,ratings}};}catch{partial=true;}
      }
      return e;
    }));
    for(const result of batch){if(result.status==="rejected")partial=true;else if(result.value)evidence.push(result.value);}
  }
  if(!token||signal?.aborted||!checkSessionToken("employer",token))throw new Error("نشست کاربری تغییر کرده است.");
  const reviews=evidence.flatMap(e=>{const review=reviewFromEvidence(e);return review?[review]:[];}).sort((a,b)=>(b.created_at??"").localeCompare(a.created_at??""));
  const collaborations=evidence.map(e=>{
    const d=e.detail;const delivery=[...(d.workflow?.deliveries??[])].sort((a,b)=>a.id-b.id).at(-1);
    const review=reviews.find(r=>r.contract_id===d.id);
    return {contract_id:d.id,title:d.title,opportunity_type:e.card.opportunity_type,rating:review?.score,starts_on:typeof d.terms?.start_date==="string"?d.terms.start_date:tehranDate(d.starts_at),ends_on:tehranDate(d.ends_at),delivered_on:delivery&&["approve","approved"].includes(delivery.decision??"")?tehranDate(delivery.created_at):undefined,deliveryConfirmed:!!e.previewKey};
  });
  // A draft is visible only when the applicant explicitly added it to their portfolio,
  // and the employer has a freshly authorized matching contract. Never scan other accounts.
  return {reviews,collaborations,portfolio:localPortfolioItems(applicant.job_seeker_id,evidence),partial};
}

export function mergeApplicantPortfolio(server: ApplicantPortfolioItem[], extras: ApplicantExtras | undefined): ApplicantPortfolioItem[] {
  const ids=new Set(server.flatMap(item=>item.project?.contract_id?[item.project.contract_id]:[]));
  return [...server,...new Map((extras?.portfolio??[]).filter(item=>!ids.has(item.project?.contract_id??0)).map(item=>[item.id,item])).values()];
}
export function mergeApplicantHistory(resume: ApplicantResumeData, extras: ApplicantExtras | undefined): ApplicantResumeData {
  const recent=resume.recent_collaborations??[];
  const ids=new Set(recent.flatMap(item=>item.contract_id?[item.contract_id]:[]));
  // Keep the aggregate statistics and verified skills exactly as supplied by the API.
  const known=(extras?.collaborations??[]);
  return {...resume,recent_collaborations:[...recent.map(item=>{
    const extra=known.find(x=>x.contract_id===item.contract_id);
    return item.rating==null&&extra?.rating!=null&&!extra.deliveryConfirmed?{...item,rating:extra.rating}:item;
  }),...known.filter(item=>!ids.has(item.contract_id??0))]};
}
export async function getApplicantPortfolioAttachment(applicationId:number, itemId:number, file:NonNullable<ApplicantPortfolioItem["files"]>[number], token:string|null|undefined) {
  const ref=file.deliveryAttachment;
  if(!ref||!token||itemId!==-ref.contractId)throw new Error("فایل موردنظر معتبر نیست.");
  for(const id of [ref.contractId,ref.deliveryId,ref.attachmentId])validId(id);
  const extras=await getApplicantExtras(applicationId,token,undefined,ref.contractId);
  const item=extras.portfolio.find(x=>x.id===itemId);
  const latest=item?.files?.find(f=>f.deliveryAttachment?.contractId===ref.contractId&&f.deliveryAttachment?.deliveryId===ref.deliveryId&&f.deliveryAttachment?.attachmentId===ref.attachmentId);
  if(!latest)throw new Error("فایل موردنظر دیگر در دسترس نیست.");
  const result=await request<{url?:string;download_url?:string}>(`/contracts/${ref.contractId}/deliveries/${ref.deliveryId}/attachments/${ref.attachmentId}`,token);
  if(!checkSessionToken("employer",token))throw new Error("نشست کاربری تغییر کرده است.");
  return {...latest,url:result.url??result.download_url};
}
