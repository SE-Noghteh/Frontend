import { getEmployerAccessToken, PostingApiError } from "./postingApi";
import type { AdApplicant, ApplicantStatus } from "@/components/features/EmployerAdDetail/AdApplicants";
import type { AgreementStatus } from "@/types/Agreement/agreement";

export type ApplicationStatus = "pending" | "negotiating" | "rejected" | "closed" | "selected";
export interface EmployerApplication {
  id: number;
  job_posting_id: number;
  job_seeker_id: number;
  first_name?: string;
  last_name?: string;
  message?: string;
  match_percent?: number;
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
  if (!token) throw new PostingApiError(401, "ابتدا وارد حساب کارفرما شوید.");
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  headers.set("Authorization", `Bearer ${token}`);
  if (init.body) headers.set("Content-Type", "application/json");
  const response = await fetch(`/v1${path}`, { ...init, headers, credentials: "omit", cache: "no-store", signal: init.signal ?? AbortSignal.timeout(30000) });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new PostingApiError(response.status, typeof payload?.message === "string" ? payload.message : `HTTP ${response.status}`);
  if (!payload) throw new Error("پاسخ سرور معتبر نیست.");
  return payload as T;
}
function validApplication(item: EmployerApplication, postingId: number): boolean {
  return !!item && Number.isSafeInteger(item.id) && item.id > 0 && item.job_posting_id === postingId && Object.hasOwn(statuses, item.status);
}
export async function getEmployerApplications(postingId: number, token = getEmployerAccessToken(), signal?: AbortSignal, sort: "newest" | "best_match" = "newest"): Promise<EmployerApplication[]> {
  if (!Number.isSafeInteger(postingId) || postingId < 1) throw new Error("شناسه آگهی معتبر نیست.");
  const all: EmployerApplication[] = [];
  const limit = 100;
  let offset = 0;
  while (true) {
    const page = await request<ApplicationPage>(`/employer/applications?job_posting_id=${postingId}&sort=${sort}&limit=${limit}&offset=${offset}`, token, { signal });
    if (!Array.isArray(page.data) || !Number.isSafeInteger(page.total) || page.total < 0 || !page.data.every(item => validApplication(item, postingId))) throw new Error("ساختار فهرست متقاضیان معتبر نیست.");
    all.push(...page.data);
    offset += page.data.length;
    if (!page.data.length || offset >= page.total) break;
  }
  return all;
}
export async function decideEmployerApplication(id: number, decision: "approve" | "reject", token = getEmployerAccessToken()): Promise<EmployerApplication> {
  if (!Number.isSafeInteger(id) || id < 1) throw new Error("شناسه درخواست معتبر نیست.");
  const result = await request<EmployerApplication>(`/employer/applications/${id}/decision`, token, { method: "PUT", body: JSON.stringify({ decision }) });
  if (result.id !== id || !Object.hasOwn(statuses, result.status)) throw new Error("پاسخ تصمیم متقاضی معتبر نیست.");
  return result;
}
