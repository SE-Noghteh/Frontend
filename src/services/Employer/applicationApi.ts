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
    id: String(item.id), name: [item.first_name, item.last_name].filter(Boolean).join(" ") || `کارجوی ${item.job_seeker_id}`,
    title: "متقاضی همکاری", skills: [],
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
  const response = await fetch(`/v1${path}`, { ...init, headers, credentials: "omit", cache: "no-store", signal: init.signal ?? AbortSignal.timeout(30000) });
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
  const groups = new Map<string, {applicantsCount: number; newApplicantsCount: number; applicants: {id: string; name: string}[]}>();
  for (const item of new Map(applications.map(item => [item.id, item])).values()) {
    const key = String(item.job_posting_id);
    const group = groups.get(key) ?? {applicantsCount: 0, newApplicantsCount: 0, applicants: []};
    group.applicantsCount++;
    if (item.status === "pending") group.newApplicantsCount++;
    if (group.applicants.length < 3) {
      const {id, name} = applicationToApplicant(item);
      group.applicants.push({id, name});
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
  files?: { name?: string; url?: string; content_type?: string; size?: number }[];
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
  recent_collaborations?: { contract_id?: number; title?: string; employer_name?: string; organization_name?: string; rating?: number | null; opportunity_type?: "work" | "internship"; starts_on?: string; ends_on?: string; duration_days?: number; delivered_on?: string; delivery_delay_days?: number; extension_count?: number; revision_count?: number; certificate_included?: boolean }[];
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
