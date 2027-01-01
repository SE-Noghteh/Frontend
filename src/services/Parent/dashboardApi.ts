import { monitorFetch } from "@/monitoring/api";
import { settlementPreviewFromApi } from "@/services/Collaboration/settlementPreview";
import { isUnpaidInternship } from "@/features/internship/workspaceRoute";
import type { ServerSettlement, ServerDispute, ServerSchedule, ServerApproval, ServerVersion, InternshipProgress, ServerDelivery } from "@/services/Employer/agreementWorkflowApi";
import { parentHttpClient } from "@/services/Auth/Parent/parentHttpClient";
import { getParentAccessToken } from "@/services/Auth/Parent/parentToken";
import { checkSessionToken, expireSession } from "@/services/api/session";
import { redirectToErrorPage } from "@/services/api/errorInterceptors";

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
    completionEvidenceReady?: boolean;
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
        internship_progress?: InternshipProgress;
        settlement?: ServerSettlement;
        dispute?: ServerDispute;
        disputes?: ServerDispute[];
        versions?: {
            id: number;
            terms?: ParentTerms;
            approvals?: ServerApproval[];
            created_at?: string;
            title?: string;
            signed_at?: string;
            internship_snapshot?: ServerVersion["internship_snapshot"];
        }[];
        deliveries?: ServerDelivery[];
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
function id(value: number) {
    if (!Number.isSafeInteger(value) || value < 1)
        throw new Error("شناسه معتبر نیست.");
    return value;
}
function list<T>(value: unknown): T[] {
    if (value === null)
        return [];
    if (!Array.isArray(value))
        throw new Error("پاسخ سرور معتبر نیست.");
    return value as T[];
}
export async function getChildren() {
    return list<ParentChild>((await parentHttpClient.get("/parents/children")).data);
}
export async function getInvitations() {
    return list<ParentInvitation>((await parentHttpClient.get("/parents/connection-requests")).data);
}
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
    if (!token || !checkSessionToken("parent", token))
        throw new Error("نشست ورود معتبر نیست.");
    const base = import.meta.env.DEV ? "/api/v1" : ((import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") || "https://senoghteh.fpna.ir/v1");
    const response = await monitorFetch(`${base}/contracts/${id(contractId)}/change-requests`, {
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
        cache: "no-store",
        credentials: "omit",
        signal: AbortSignal.timeout(20000)
    });

    redirectToErrorPage(response.status);

    if (response.status === 401)
        expireSession("parent", token);
    const data = await response.json().catch(() => undefined);
    if (!response.ok)
        throw new Error(typeof data?.message === "string" ? data.message : "دریافت درخواست‌های تغییر شرایط انجام نشد.");
    if (getParentAccessToken() !== token)
        throw new Error("نشست ورود تغییر کرده است.");
    return list<ParentChange>(data);
}
export async function decideParentChange(agreement: ParentAgreement, change: ParentChange, decision: "approve" | "reject", comment?: string) {
    const token = getParentAccessToken();
    if (!token || !checkSessionToken("parent", token))
        throw new Error("نشست ورود معتبر نیست.");
    const [fresh, changes] = await Promise.all([getAgreement(agreement.id), getParentChanges(agreement.id)]);
    const current = changes.find(c => c.id === change.id);
    if (getParentAccessToken() !== token || fresh.job_seeker_id !== agreement.job_seeker_id || fresh.active_version_id !== agreement.active_version_id || !current || !pendingParentChange(current) || current.version_id !== change.version_id || JSON.stringify(current.terms) !== JSON.stringify(change.terms))
        throw new Error("وضعیت یا شرایط پیشنهاد تغییر کرده است. دوباره بررسی کنید.");
    const base = import.meta.env.DEV ? "/api/v1" : ((import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") || "https://senoghteh.fpna.ir/v1");
    const response = await monitorFetch(`${base}/contracts/${id(agreement.id)}/change-requests/${id(change.id)}/decision`, {
        method: "PUT",
        headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ decision, ...(comment?.trim() ? { comment: comment.trim() } : {}) }),
        cache: "no-store",
        credentials: "omit",
        signal: AbortSignal.timeout(20000)
    });

    redirectToErrorPage(response.status);

    if (response.status === 401)
        expireSession("parent", token);
    const data = await response.json().catch(() => null);
    if (!response.ok)
        throw new Error(typeof data?.message === "string" ? data.message : "ثبت تصمیم درباره تغییر شرایط انجام نشد.");
    if (getParentAccessToken() !== token || data?.id !== change.id)
        throw new Error("پاسخ ثبت تصمیم معتبر نیست؛ وضعیت همکاری را دوباره بررسی کنید.");
    return data as ParentChange;
}
export function isUnpaidParentInternship(agreement: ParentAgreement) {
    const version = agreement.workflow?.versions?.find(item => item.id === agreement.active_version_id);
    return agreement.opportunity_type === "internship" && isUnpaidInternship(
        agreement.payment_mode ?? agreement.terms?.payment_mode ?? version?.internship_snapshot?.internship?.payment_mode,
        agreement.amount_toman ?? agreement.terms?.amount_toman,
    );
}

export async function decideAgreement(agreement: ParentAgreement, decision: "approve" | "reject", reason?: string) {
    if (agreement.status !== "awaiting_parent_approval")
        throw new Error("این توافق در انتظار تأیید والد نیست.");
    const unpaid = isUnpaidParentInternship(agreement);
    const version_id = unpaid && !agreement.active_version_id ? undefined : id(agreement.active_version_id ?? 0);
    const [fresh, changes] = await Promise.all([getAgreement(agreement.id), unpaid ? Promise.resolve([]) : getParentChanges(agreement.id)]);
    if (fresh.status !== "awaiting_parent_approval" || (fresh.active_version_id || undefined) !== version_id ||
        fresh.job_seeker_id !== agreement.job_seeker_id || isUnpaidParentInternship(fresh) !== unpaid || changes.some(pendingParentChange))
        throw new Error("وضعیت یا نسخه قرارداد تغییر کرده است. شرایط جدید را بررسی کنید.");
    const response = await parentHttpClient.put<ParentAgreement>(`/parents/contract-approvals/${id(agreement.id)}/decision`, {
        decision,
        version_id,
        ...(reason?.trim() ? { reason: reason.trim() } : {})
    });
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
    const res = await monitorFetch(`${base}/contracts/${id(contractId)}`, {
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
        cache: "no-store",
        credentials: "omit",
        signal: AbortSignal.timeout(20000)
    });

    redirectToErrorPage(res.status);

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

// Parent lists can omit the delivery, approval and settlement details needed by
// the shared completion projection. Keep raw server status for decisions.
async function readParentContractResource<T>(contractId: number, resource: string, token: string, optional = false): Promise<T | undefined> {
    const base = import.meta.env.DEV ? "/api/v1" : ((import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") || "https://senoghteh.fpna.ir/v1");
    const response = await monitorFetch(`${base}/contracts/${id(contractId)}/${resource}`, {
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
        cache: "no-store",
        credentials: "omit",
        signal: AbortSignal.timeout(20000)
    });

    redirectToErrorPage(response.status);

    if (response.status === 401)
        expireSession("parent", token);
    if (getParentAccessToken() !== token)
        throw new Error("نشست ورود تغییر کرده است.");
    if (optional && response.status === 404)
        return undefined;
    if (!response.ok)
        throw new Error("دریافت جزئیات همکاری انجام نشد.");
    const value = await response.json();
    if (optional && value == null)
        return undefined;
    if (resource === "versions" || resource === "deliveries" || resource === "change-requests") {
        if (value === null)
            return [] as T;
        if (!Array.isArray(value) || value.some(v => !v || !Number.isSafeInteger(v.id) || v.id < 1))
            throw new Error("پاسخ فهرست همکاری معتبر نیست.");
    } else if (!value || typeof value !== "object" || Array.isArray(value)) {
        throw new Error("پاسخ جزئیات همکاری معتبر نیست.");
    }
    return value as T;
}
export async function getParentAgreementView(contractId: number): Promise<ParentAgreement> {
    const token = getParentAccessToken();
    if (!token || !checkSessionToken("parent", token))
        throw new Error("نشست ورود معتبر نیست.");
    const agreement = await getAgreement(contractId);
    if (getParentAccessToken() !== token)
        throw new Error("نشست ورود تغییر کرده است.");
    // Work plan details are read from the parent work-agreement endpoint.
    // The shared versions/change-requests endpoints describe internship agreements.
    if (agreement.opportunity_type === "work") return agreement;
    if (agreement.status !== "in_progress" || (agreement.delivery_status && !["approve", "approved"].includes(agreement.delivery_status))) {
        const workflow = agreement.workflow;
        const [versions, deliveries] = await Promise.allSettled([
            workflow?.versions?.find(version => version.id === agreement.active_version_id &&
                (agreement.opportunity_type !== "internship" || version.internship_snapshot?.internship))
                ? Promise.resolve(workflow.versions)
                : readParentContractResource<NonNullable<NonNullable<ParentAgreement["workflow"]>["versions"]>>(contractId, "versions", token),
            ["in_progress", "completed"].includes(agreement.status) && !workflow?.deliveries
                ? readParentContractResource<ServerDelivery[]>(contractId, "deliveries", token)
                : Promise.resolve(workflow?.deliveries),
        ]);
        if (getParentAccessToken() !== token) throw new Error("نشست ورود تغییر کرده است.");
        return {
            ...agreement,
            workflow: {
                ...workflow,
                versions: versions.status === "fulfilled" ? versions.value ?? workflow?.versions : workflow?.versions,
                deliveries: deliveries.status === "fulfilled" ? deliveries.value ?? workflow?.deliveries : workflow?.deliveries,
            },
        };
    }
    // The same complete detail that qualifies for employer/seeker also qualifies for parent.
    if (settlementPreviewFromApi(agreement))
        return { ...agreement, completionEvidenceReady: true };
    type Workflow = NonNullable<ParentAgreement["workflow"]>;
    const original = agreement.workflow;
    const [versions, changes, deliveries, settlement, dispute, schedule] = await Promise.allSettled([
        readParentContractResource<NonNullable<Workflow["versions"]>>(contractId, "versions", token),
        readParentContractResource<ParentChange[]>(contractId, "change-requests", token),
        readParentContractResource<NonNullable<Workflow["deliveries"]>>(contractId, "deliveries", token),
        readParentContractResource<ServerSettlement>(contractId, "settlement", token),
        readParentContractResource<ServerDispute>(contractId, "disputes", token, true),
        agreement.opportunity_type === "internship" ? readParentContractResource<ServerSchedule>(contractId, "payment-schedule", token) : Promise.resolve(undefined),
    ]);
    if (getParentAccessToken() !== token)
        throw new Error("نشست ورود تغییر کرده است.");
    // A role-specific API may omit a field; use embedded evidence from the same
    // freshly fetched agreement as fallback, never from a cached summary.
    const value = <T,>(result: PromiseSettledResult<T | undefined>, fallback: T | undefined): T | undefined =>
        result.status === "fulfilled" && result.value !== undefined ? result.value : fallback;
    const resolvedVersions = value(versions, original?.versions);
    const resolvedChanges = value(changes, original?.change_requests);
    const resolvedDeliveries = value(deliveries, original?.deliveries);
    const resolvedSettlement = value(settlement, original?.settlement);
    const resolvedDispute = value(dispute, original?.dispute) ?? original?.dispute;
    const resolvedSchedule = value(schedule, agreement.payment_schedule);
    const disputeKnown = dispute.status === "fulfilled" || original?.dispute !== undefined || Array.isArray(original?.disputes) || !!agreement.dispute_status;
    // Preserve parent approval evidence embedded in a version if a list view
    // omits the approvals array. Never replace an explicit empty/rejected list.
    const mergedVersions = resolvedVersions?.map(version => ({
        ...version,
        approvals: version.approvals ?? original?.versions?.find(v => v.id === version.id)?.approvals,
        internship_snapshot: version.internship_snapshot ?? original?.versions?.find(v => v.id === version.id)?.internship_snapshot,
    }));
    return {
        ...agreement,
        workflow: {
            ...original,
            versions: mergedVersions,
            change_requests: resolvedChanges,
            deliveries: resolvedDeliveries,
            settlement: resolvedSettlement,
            dispute: resolvedDispute
        },
        payment_schedule: resolvedSchedule,
        completionEvidenceReady: !!mergedVersions && !!resolvedChanges && !!resolvedDeliveries && !!resolvedSettlement && disputeKnown && (agreement.opportunity_type !== "internship" || !!resolvedSchedule),
    };
}
// Parent's end-of-work step is a read-only presentation. It does not need
// the timestamps/participant keys used to store ratings, or payout amounts.
// Trust the server's in-progress + approved-delivery state for prior consent,
// while honoring explicit contradictory evidence and real-payment states.
export function parentWorkFinished(agreement: ParentAgreement): boolean {
    if (agreement.status === "completed")
        return true;
    if (agreement.status !== "in_progress")
        return false;
    const workflow = agreement.workflow;
    const approved = (decision?: string) => decision === "approve" || decision === "approved";
    const latest = [...(workflow?.deliveries ?? [])].sort((a, b) => a.id - b.id).at(-1);
    if (agreement.delivery_status && !approved(agreement.delivery_status))
        return false;
    if (latest?.decision && !approved(latest.decision))
        return false;
    if (!approved(agreement.delivery_status) && !approved(latest?.decision))
        return false;
    const terminalChanges = ["approved", "applied", "rejected", "reject", "cancelled", "expired", "failed"];
    if (workflow?.change_requests?.some(change => !terminalChanges.includes(change.status ?? "")))
        return false;
    const parentDecision = workflow?.versions?.find(v => v.id === agreement.active_version_id)?.approvals?.filter(v => v.role === "parent").at(-1)?.decision;
    if (parentDecision && !approved(parentDecision))
        return false;
    const closedDisputes = ["resolved", "completed", "closed", "cancelled"];
    if (agreement.dispute_status && !["none", "not_started", ...closedDisputes].includes(agreement.dispute_status))
        return false;
    if ([workflow?.dispute, ...(workflow?.disputes ?? [])].some(d => d?.id && !closedDisputes.includes(d.status ?? "")))
        return false;
    if (agreement.settlement_status && agreement.settlement_status !== "pending")
        return false;
    const settlement = workflow?.settlement;
    if (settlement?.status && settlement.status !== "pending")
        return false;
    if (settlement?.recorded_at || settlement?.reference || (settlement?.seeker_amount_toman ?? 0) !== 0 || (settlement?.employer_amount_toman ?? 0) !== 0)
        return false;
    // Keep the full installment checks for internships. For work, an explicit
    // simulated payment and confirmed delivery are enough for the parent view.
    if (agreement.opportunity_type === "internship")
        return !!settlementPreviewFromApi(agreement);
    return agreement.opportunity_type === "work" && agreement.payment_status === "simulated" && (agreement.held_amount_toman === undefined || agreement.held_amount_toman === 0);
}
export async function getParentAgreementsView(): Promise<ParentAgreement[]> {
    const token = getParentAccessToken();
    const agreements = await getAgreements();
    if (!token || getParentAccessToken() !== token)
        throw new Error("نشست ورود تغییر کرده است.");
    const candidates = agreements.map((a, i) => ({ a, i })).filter(({ a }) => a.status === "in_progress");
    // Bound concurrent detail reads; a failing contract must not hide the others.
    for (let start = 0; start < candidates.length; start += 4) {
        const batch = candidates.slice(start, start + 4);
        const results = await Promise.allSettled(batch.map(({ a }) => getParentAgreementView(a.id)));
        if (getParentAccessToken() !== token)
            throw new Error("نشست ورود تغییر کرده است.");
        results.forEach((result, offset) => {
            const { a, i } = batch[offset];
            if (result.status === "fulfilled" && result.value.id === a.id && result.value.job_seeker_id === a.job_seeker_id)
                agreements[i] = result.value;
            else
                agreements[i] = { ...a, completionEvidenceReady: false };
        });
    }
    return agreements;
}
