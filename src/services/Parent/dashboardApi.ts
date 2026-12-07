import type { ServerSettlement, ServerDispute, ServerSchedule, ServerApproval } from "@/services/Employer/agreementWorkflowApi";
import { parentHttpClient } from "@/services/Auth/Parent/parentHttpClient";
import { getParentAccessToken } from "@/services/Auth/Parent/parentToken";
import { checkSessionToken, expireSession } from "@/services/api/session";
export interface ParentChild {
    id: number;
    first_name: string;
    last_name: string;
    signup_status?: string;
}
export interface ParentInvitation {
    job_seeker_id: number;
    first_name: string;
    last_name: string;
    expires_at?: string;
}
export interface ParentTerms {
    start_date?: string;
    delivery_deadline?: string;
    description?: string;
    deliverables?: string[];
    skills?: string[];
    category?: string;
    work_mode?: string;
    duration_months?: number;
    internship?: {
        start_date?: string;
        duration_months?: number;
        learning_outcomes?: string;
    };
    amount_toman?: number;
    budget_toman?: number;
    payment_mode?: string;
}
export interface ParentAgreement {
    id: number;
    job_seeker_id: number;
    employer_id?: number;
    title: string;
    description?: string;
    opportunity_type?: "work" | "internship";
    status: string;
    active_version_id?: number;
    amount_toman?: number;
    starts_at?: string;
    ends_at?: string;
    delivery_deadline?: string;
    parent_decision_deadline?: string;
    delivery_overdue?: boolean;
    delivery_status?: string;
    settlement_status?: string;
    payment_status?: string;
    payment_mode?: string;
    held_amount_toman?: number;
    created_at?: string;
    dispute_status?: string;
    payment_schedule?: ServerSchedule;
    terms?: ParentTerms;
    reason?: string;
    requires_parent_approval?: boolean;
    workflow?: {
        settlement?: ServerSettlement;
        dispute?: ServerDispute;
        disputes?: ServerDispute[];
        versions?: {
            id: number;
            terms?: ParentTerms;
            approvals?: ServerApproval[];
            created_at?: string;
        }[];
        deliveries?: {
            id: number;
            description?: string;
            decision?: string;
            decided_at?: string;
            created_at?: string;
        }[];
        change_requests?: {
            id: number;
            version_id?: number;
            status?: string;
            reason?: string;
            terms?: ParentTerms;
            proposed_by?: string;
            decisions?: {
                role?: string;
                decision?: string;
            }[];
        }[];
    };
}
function id(value: number) { if (!Number.isSafeInteger(value) || value < 1)
    throw new Error("شناسه معتبر نیست."); return value; }
function list<T>(value: unknown): T[] { if (value === null)
    return []; if (!Array.isArray(value))
    throw new Error("پاسخ سرور معتبر نیست."); return value as T[]; }
export async function getChildren() { return list<ParentChild>((await parentHttpClient.get("/parents/children")).data); }
export async function getInvitations() { return list<ParentInvitation>((await parentHttpClient.get("/parents/connection-requests")).data); }
export async function decideInvitation(childId: number, approved: boolean) {
    await parentHttpClient.post(`/parents/connection-requests/${id(childId)}/decision`, { approved });
}
export async function getAgreements(): Promise<ParentAgreement[]> {
    const all: ParentAgreement[] = [];
    const limit = 100;
    for (let offset = 0;; offset += limit) {
        const page = list<ParentAgreement>((await parentHttpClient.get("/parents/contract-approvals", { params: { limit, offset } })).data);
        const seen = new Set(all.map(item => item.id));
        if (page.some(item => seen.has(item.id)))
            throw new Error("صفحه‌بندی قراردادها معتبر نیست.");
        all.push(...page);
        if (page.length < limit)
            return all;
    }
}
export type ParentChange = NonNullable<NonNullable<ParentAgreement["workflow"]>["change_requests"]>[number];
export const pendingParentChange = (change: ParentChange) => ["awaiting_parent", "awaiting_parent_approval"].includes(change.status ?? "") && !change.decisions?.some(d => d.role === "parent");
// Read the dedicated endpoint: the parent list/detail response may omit workflow.
export async function getParentChanges(contractId: number): Promise<ParentChange[]> {
    const token = getParentAccessToken();
    if (!token || !checkSessionToken("parent", token)) throw new Error("نشست ورود معتبر نیست.");
    const base = import.meta.env.DEV ? "/api/v1" : ((import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") || "https://senoghteh.fpna.ir/v1");
    const response = await fetch(`${base}/contracts/${id(contractId)}/change-requests`, { headers: { Accept: "application/json", Authorization: `Bearer ${token}` }, cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(20000) });
    if (response.status === 401) expireSession("parent", token);
    const data = await response.json().catch(() => undefined);
    if (!response.ok) throw new Error(typeof data?.message === "string" ? data.message : "دریافت درخواست‌های تغییر شرایط انجام نشد.");
    if (getParentAccessToken() !== token) throw new Error("نشست ورود تغییر کرده است.");
    return list<ParentChange>(data);
}
export async function decideParentChange(agreement: ParentAgreement, change: ParentChange, decision: "approve" | "reject", comment?: string) {
    const token = getParentAccessToken();
    if (!token || !checkSessionToken("parent", token)) throw new Error("نشست ورود معتبر نیست.");
    const [fresh, changes] = await Promise.all([getAgreement(agreement.id), getParentChanges(agreement.id)]);
    const current = changes.find(c => c.id === change.id);
    if (getParentAccessToken() !== token || fresh.job_seeker_id !== agreement.job_seeker_id || fresh.active_version_id !== agreement.active_version_id || !current || !pendingParentChange(current) || current.version_id !== change.version_id || JSON.stringify(current.terms) !== JSON.stringify(change.terms)) throw new Error("وضعیت یا شرایط پیشنهاد تغییر کرده است. دوباره بررسی کنید.");
    const base = import.meta.env.DEV ? "/api/v1" : ((import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") || "https://senoghteh.fpna.ir/v1");
    const response = await fetch(`${base}/contracts/${id(agreement.id)}/change-requests/${id(change.id)}/decision`, { method: "PUT", headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({decision, ...(comment?.trim() ? {comment: comment.trim()} : {})}), cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(20000) });
    if (response.status === 401) expireSession("parent", token);
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error(typeof data?.message === "string" ? data.message : "ثبت تصمیم درباره تغییر شرایط انجام نشد.");
    if (getParentAccessToken() !== token || data?.id !== change.id) throw new Error("پاسخ ثبت تصمیم معتبر نیست؛ وضعیت همکاری را دوباره بررسی کنید.");
    return data as ParentChange;
}
export async function decideAgreement(agreement: ParentAgreement, decision: "approve" | "reject", reason?: string) {
    if (agreement.status !== "awaiting_parent_approval")
        throw new Error("این توافق در انتظار تأیید والد نیست.");
    const version_id = id(agreement.active_version_id ?? 0);
    const [fresh, changes] = await Promise.all([getAgreement(agreement.id), getParentChanges(agreement.id)]);
    if (fresh.status !== "awaiting_parent_approval" || fresh.active_version_id !== version_id || fresh.job_seeker_id !== agreement.job_seeker_id || changes.some(pendingParentChange))
        throw new Error("وضعیت یا نسخه قرارداد تغییر کرده است. شرایط جدید را بررسی کنید.");
    const response = await parentHttpClient.put<ParentAgreement>(`/parents/contract-approvals/${id(agreement.id)}/decision`, { decision, version_id, ...(reason?.trim() ? { reason: reason.trim() } : {}) });
    if (response.data?.id !== agreement.id || !response.data.status)
        throw new Error("پاسخ تأیید معتبر نیست؛ وضعیت توافق را دوباره بررسی کنید.");
    return response.data;
}
// Shared contract routes are not classified as parent-only by the existing Axios interceptor.
// Use an explicitly role-bound request instead of changing the shared auth system.
export async function getAgreement(contractId: number): Promise<ParentAgreement> {
    const token = getParentAccessToken();
    if (!token || !checkSessionToken("parent", token))
        throw new Error("نشست ورود معتبر نیست.");
    const base = import.meta.env.DEV ? "/api/v1" : ((import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") || "https://senoghteh.fpna.ir/v1");
    const res = await fetch(`${base}/contracts/${id(contractId)}`, { headers: { Accept: "application/json", Authorization: `Bearer ${token}` }, cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(20000) });
    if (res.status === 401)
        expireSession("parent", token);
    if (!res.ok)
        throw new Error("دریافت جزئیات همکاری انجام نشد.");
    const value = await res.json() as ParentAgreement;
    if (value?.id !== contractId || !value.status)
        throw new Error("پاسخ جزئیات همکاری معتبر نیست.");
    if (getParentAccessToken() !== token)
        throw new Error("نشست ورود تغییر کرده است.");
    return value;
}
