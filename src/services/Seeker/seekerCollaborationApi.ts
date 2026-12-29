import type { SettlementPreview } from "@/services/Collaboration/settlementPreview";
import { resolveCollaborationCards } from "./seekerCollaborationCards";
import axios from "axios";
import { httpClient } from "@/services/api/httpClient";
import { agreementFromApi } from "@/services/Employer/agreementApi";
import type { ApplicationStatus } from "@/services/Employer/applicationApi";
import type { InternshipContractComment, ServerTerms, ServerVersion, ServerChange, ServerDelivery, ServerReport, ServerRating, ServerDispute, ServerSettlement, ServerSchedule } from "@/services/Employer/agreementWorkflowApi";
import type { AgreementStatus } from "@/types/Agreement/agreement";

export type SeekerAgreement = Parameters<typeof agreementFromApi>[0] & { job_application_id?: number; job_seeker_id?: number; reason?: string; revision_deadline?: string };
export interface ApplicationReceipt { id: number; job_posting_id: number; job_seeker_id: number; message?: string; status: ApplicationStatus; created_at?: string; updated_at?: string; contract_id?: number; contract_status?: AgreementStatus; closed_reason?: string }
export interface SeekerApplication extends ApplicationReceipt {
  job_posting_title?: string;
  opportunity_type?: "work"|"internship";
}
interface SeekerApplicationPage {
  data: SeekerApplication[];
  total: number;
  limit: number;
  offset: number;
}
const applicationStatuses: readonly ApplicationStatus[] = ["pending", "negotiating", "rejected", "closed", "selected"];
function validApplication(value: SeekerApplication): boolean {
  return !!value && Number.isSafeInteger(value.id) && value.id > 0 &&
    Number.isSafeInteger(value.job_posting_id) && value.job_posting_id > 0 &&
    Number.isSafeInteger(value.job_seeker_id) && value.job_seeker_id > 0 &&
    applicationStatuses.includes(value.status);
}
const id = (value: string | number) => { const n = Number(value); if (!Number.isSafeInteger(n) || n < 1) throw new Error("شناسه معتبر نیست."); return n; };
const root = (value: string | number) => `/contracts/${id(value)}`;
const seekerRoot = (value: string | number) => `/job-seekers${root(value)}`;
export function seekerApiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string" && message.trim()) return message;
    if (error.response?.status === 409) return "وضعیت درخواست یا قرارداد تغییر کرده است؛ اطلاعات را دوباره بررسی کنید.";
    if (error.response?.status === 401) return "ابتدا وارد حساب کارجو شوید.";
    return "ارتباط با سرور برقرار نشد یا عملیات پذیرفته نشد.";
  }
  return error instanceof Error ? error.message : "عملیات انجام نشد.";
}
function validateAgreement(value: SeekerAgreement) { agreementFromApi(value); return value; }
export async function listSeekerAgreements(): Promise<SeekerAgreement[]> {
  const all: SeekerAgreement[] = []; const seen = new Set<number>();
  for (let offset = 0; ; offset += 100) {
    const { data } = await httpClient.get<SeekerAgreement[]>("/job-seekers/contracts", { params: { limit: 100, offset } });
    if (!Array.isArray(data)) throw new Error("ساختار فهرست همکاری‌ها معتبر نیست.");
    for (const raw of data) { const item = validateAgreement(raw); if (seen.has(item.id)) throw new Error("صفحه‌بندی همکاری‌ها معتبر نیست."); seen.add(item.id); all.push(item); }
    if (data.length < 100) return all;
  }
}
export type CollaborationTab = "all" | "active" | "completed" | "cancelled";
export interface CollaborationCard { contract_id: number; job_posting_id: number; title: string; employer_name?: string; opportunity_type: "work" | "internship"; delivery_deadline?: string; status: AgreementStatus; delivery_status?: string; dispute_status?: string; delivery_overdue?: boolean; pendingParentChange?: boolean; pendingChange?: boolean; settlementPreview?: boolean; progress?: { completed_steps: number; total_steps: number } }
interface CollaborationPage { data: CollaborationCard[]; total: number; active_count: number; limit: number; offset: number }
export async function listCollaborationCards(tab: CollaborationTab): Promise<{data: CollaborationCard[]; active_count: number; total: number; previews:{id:string;title:string;preview:SettlementPreview}[]}> {
  const all: CollaborationCard[] = []; const seen = new Set<number>(); let offset = 0;
  for (;;) {
    const { data: page } = await httpClient.get<CollaborationPage>("/job-seekers/collaborations", {params:{tab:"all",limit:100,offset}});
    if (!page || !Array.isArray(page.data) || !Number.isSafeInteger(page.total) || !Number.isSafeInteger(page.active_count) || page.total < 0 || page.active_count < 0) throw new Error("ساختار فهرست همکاری‌ها معتبر نیست.");
    for (const card of page.data) {
      if (!Number.isSafeInteger(card.contract_id) || card.contract_id < 1 || seen.has(card.contract_id) || typeof card.title !== "string") throw new Error("ساختار کارت همکاری معتبر نیست.");
      seen.add(card.contract_id); all.push(card);
    }
    offset += page.data.length;
    if (!page.data.length || offset >= page.total) {
      // The cards endpoint omits workflow evidence; use the same full detail as the detail page.
      const { cards, previews } = await resolveCollaborationCards(all, getSeekerAgreement);
      const active=(c:CollaborationCard)=>!c.settlementPreview&&["awaiting_job_seeker_approval","awaiting_parent_approval","awaiting_employer_payment","scheduled","in_progress"].includes(c.status);
      const completed=(c:CollaborationCard)=>c.settlementPreview||c.status==="completed";
      const data=cards.filter(c=>tab==="all"||(tab==="active"&&active(c))||(tab==="completed"&&completed(c))||(tab==="cancelled"&&!active(c)&&!completed(c)));
      return {data,active_count:cards.filter(active).length,total:data.length,previews};
    }
  }
}
export async function getSeekerAgreement(value: string) {
  const result = validateAgreement((await httpClient.get<SeekerAgreement>(root(value))).data);
  if (result.id !== id(value)) throw new Error("شناسه قرارداد پاسخ معتبر نیست.");
  return result;
}
export async function listSeekerApplications(signal?: AbortSignal): Promise<SeekerApplication[]> {
  const all: SeekerApplication[] = [];
  const seen = new Set<number>();
  const limit = 100;
  let offset = 0;
  for (;;) {
    const { data: page } = await httpClient.get<SeekerApplicationPage>("/job-seekers/applications", {
      params: { limit, offset }, signal,
    });
    if (!page || !Array.isArray(page.data) || !Number.isSafeInteger(page.total) || page.total < 0 || !page.data.every(validApplication)) {
      throw new Error("ساختار فهرست درخواست‌ها معتبر نیست.");
    }
    for (const application of page.data) {
      // Offset pagination may overlap if an application arrives between pages.
      if (!seen.has(application.id)) { seen.add(application.id); all.push(application); }
    }
    offset += page.data.length;
    if (offset >= page.total) return all;
    if (!page.data.length) throw new Error("فهرست درخواست‌ها ناقص دریافت شد.");
  }
}
export async function getSeekerApplication(value: string, signal?: AbortSignal): Promise<SeekerApplication> {
  const applicationId = id(value);
  const { data } = await httpClient.get<SeekerApplication>(`/job-seekers/applications/${applicationId}`, { signal });
  if (!validApplication(data) || data.id !== applicationId) throw new Error("پاسخ جزئیات درخواست معتبر نیست.");
  return data;
}
export async function submitApplication(value: string, message: string) {
  const { data } = await httpClient.post<ApplicationReceipt>(`/job-seekers/opportunities/${id(value)}/applications`, { message });
  if (!validApplication(data) || data.job_posting_id !== id(value)) throw new Error("پاسخ ثبت درخواست معتبر نیست؛ قبل از تلاش دوباره وضعیت را بررسی کنید.");
  return data;
}
export async function decideAgreement(value: string, decision: "approve" | "reject", version: number | undefined, reason: string) {
  return (await httpClient.put<SeekerAgreement>(`${seekerRoot(value)}/decision`, { decision, version_id: version === undefined ? undefined : id(version), reason })).data;
}
export const cancelAgreement = (value: string, reason: string) => httpClient.put(`${seekerRoot(value)}/cancellation`, { reason });
export function commentOnInternship(value: string, version: number, comment: {
  field_key: string;
  stage_id?: string;
  proposal: string;
  reason: string;
}) {
  return httpClient.post<InternshipContractComment>(`${root(value)}/internship-comments`, { ...comment, version_id: id(version) });
}
export const proposeChange = (value: string, version: number, terms: ServerTerms, reason: string) => httpClient.post(`${root(value)}/change-requests`, { version_id: id(version), terms, reason });
export const decideChange = (value: string, change: number, decision: "approve" | "reject", comment: string) => httpClient.put(`${root(value)}/change-requests/${id(change)}/decision`, { decision, comment });
export const reportProblem = (value: string, subject: string, description: string) => httpClient.post(`${root(value)}/reports`, { subject, description });
export const openDispute = (value: string, reason: string) => httpClient.post(`${root(value)}/disputes`, { reason });
export const rateAgreement = (value: string, score: number, comment: string) => httpClient.post(`${root(value)}/ratings`, { score, comment });
export async function submitDelivery(value: string, description: string, links: string[], attachments: File[], channel: "platform" | "onsite" | "external", stageId?: string) {
  const delivery = { channel, description, links, stage_id: stageId };
  if (!attachments.length) return httpClient.post(`${seekerRoot(value)}/deliveries`, delivery);
  const body = new FormData();
  body.append("delivery", JSON.stringify(delivery));
  attachments.forEach(file => body.append("attachments", file, file.name));
  // Axios/browser generates the boundary; never send a JSON Content-Type for FormData.
  return httpClient.post(`${seekerRoot(value)}/deliveries`, body, { headers: { "Content-Type": "multipart/form-data" } });
}
export async function attachmentUrl(value: string, delivery: number, attachment: number) {
  const { data } = await httpClient.get<{ url?: string; download_url?: string }>(`${root(value)}/deliveries/${id(delivery)}/attachments/${id(attachment)}`);
  const url = new URL(data.url ?? data.download_url ?? "");
  if (url.protocol !== "https:" || url.username || url.password) throw new Error("لینک دریافت فایل معتبر نیست.");
  return url.href;
}
async function read<T>(path: string, optional = false, array = false): Promise<{ data?: T; error?: string }> {
  try {
    const { data } = await httpClient.get<T>(path);
    if (optional && (data == null || data === "")) return {};
    if (array && !Array.isArray(data)) throw new Error("ساختار پاسخ فهرست معتبر نیست.");
    if (!array && (data == null || typeof data !== "object" || Array.isArray(data))) throw new Error("ساختار پاسخ سرور معتبر نیست.");
    return { data };
  }
  catch (error) { if (optional && axios.isAxiosError(error) && error.response?.status === 404) return {}; return { error: seekerApiError(error) }; }
}
export async function getWorkflow(value: string, internship: boolean) {
  const p = root(value);
  const [versions, changes, deliveries, reports, ratings, dispute, settlement, schedule] = await Promise.all([
    read<ServerVersion[]>(`${p}/versions`, false, true), read<ServerChange[]>(`${p}/change-requests`, false, true), read<ServerDelivery[]>(`${p}/deliveries`, false, true), read<ServerReport[]>(`${p}/reports`, false, true), read<ServerRating[]>(`${p}/ratings`, false, true), read<ServerDispute>(`${p}/disputes`, true), read<ServerSettlement>(`${p}/settlement`, true), internship ? read<ServerSchedule>(`${p}/payment-schedule`, true) : Promise.resolve({} as {data?: ServerSchedule; error?: string}),
  ]);
  return { versions, changes, deliveries, reports, ratings, dispute, settlement, schedule };
}
