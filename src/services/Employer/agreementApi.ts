import { monitorFetch } from "@/monitoring/api";
import { encodePlan } from "@/components/features/Agreement/deliveryPlan";

import { getEmployerAccessToken, PostingApiError } from "@/services/Employer/postingApi";
import type { AgreementStatus, AgreementScenario, EmployerAgreement } from "@/types/Agreement/agreement";

import { parentPaymentAllowed, parentPaymentError } from "@/utils/contractParentApproval";
import { redirectToErrorPage } from "@/services/api/errorInterceptors";
import { expireSession } from "@/services/api/session";
import type { ServerTerms, ServerWorkflow, ServerSchedule, ServerPaymentMode, ServerVersion } from "./agreementWorkflowApi";

interface ApiAgreement {
  id: number; title: string; description?: string; status: AgreementStatus; amount_toman: number;
  held_amount_toman?: number; requires_parent_approval?: boolean; terms?: Record<string, unknown>;
  created_at?: string; updated_at?: string;
  active_version_id?:number; allowed_actions?:string[]; workflow?:ServerWorkflow; opportunity_type?:"work"|"internship"; payment_schedule?:ServerSchedule; payment_mode?:ServerPaymentMode;
  delivery_status?:string; dispute_status?:string; settlement_status?:string; delivery_deadline?:string; ends_at?:string; delivery_overdue?:boolean; seeker_decision_deadline?:string; parent_decision_deadline?:string; payment_deadline?:string;
  job_posting_id: number; employer_id?: number; job_seeker_id?: number; starts_at?: string; payment_status?: EmployerAgreement["paymentStatus"];
}

function token() {
  const value = getEmployerAccessToken();
  if (!value) throw new PostingApiError(401, "ابتدا وارد حساب کارفرما شوید.");
  return value;
}

// Only optional singleton reads may treat an empty successful response as no record.
export function agreementRequest<T>(path: string, init?: RequestInit): Promise<T>;
export function agreementRequest<T>(path: string, init: RequestInit, allowAbsent: true): Promise<T | undefined>;
export async function agreementRequest<T>(path: string, init: RequestInit = {}, allowAbsent = false): Promise<T | undefined> {
  const accessToken = token();

  const response = await monitorFetch(`/v1${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
      ...init.headers,
    },
    cache: "no-store",
    signal: init.signal ?? AbortSignal.timeout(30_000),
  });

  if (response.status === 401) {
    expireSession("employer", accessToken);
  }

  redirectToErrorPage(response.status);

  if (response.ok && allowAbsent) {
    if (response.status === 204) return undefined;

    const body = await response.text();
    if (!body.trim()) return undefined;

    let payload: unknown;
    try {
      payload = JSON.parse(body);
    } catch {
      throw new Error("پاسخ سرور معتبر نیست.");
    }

    if (payload === null) return undefined;
    if (typeof payload !== "object" || Array.isArray(payload)) {
      throw new Error("ساختار پاسخ سرور معتبر نیست.");
    }

    return payload as T;
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    // The backend may send field-specific validation messages instead of a message.
    const fields = payload?.messages;
    const details = fields && typeof fields === "object" && !Array.isArray(fields)
      ? Object.values(fields).filter((value): value is string => typeof value === "string" && !!value.trim())
      : [];

    const message = [payload?.message, payload?.error].find(
      (value): value is string => typeof value === "string" && !!value.trim(),
    );

    throw new PostingApiError(
      response.status,
      [...new Set(details.length ? details : [message ?? `HTTP ${response.status}`])].join(" — "),
    );
  }

  if (payload === null) throw new Error("پاسخ سرور معتبر نیست.");

  return payload as T;
}

/** Maps the intentionally small current agreement API into the UI domain. Extra mock-only fields stay outside this boundary. */
export function internshipContractPlan(version?: ServerVersion): string | undefined {
  const internship = version?.internship_snapshot?.internship;
  if (!internship) return;
  if (internship.delivery_mode === "final_only" || !internship.stages?.length) {
    return internship.learning_outcomes || undefined;
  }
  return encodePlan(internship.stages.map(stage => ({
    stageId: stage.id,
    title: stage.title,
    output: stage.expected_output,
    criteria: stage.acceptance_criteria ?? "",
    deadline: stage.deadline,
    percent: stage.payment_percent ?? 0,
  })), internship.learning_outcomes ?? "");
}

export function agreementFromApi(value: ApiAgreement): EmployerAgreement {
  const terms = value?.terms ?? {};

  const scenarioByStatus: Record<AgreementStatus, AgreementScenario> = {
    awaiting_work_terms: "editing-terms",
    awaiting_work_terms_approval: "awaiting-jobseeker",
    awaiting_work_delivery_plan: "editing-terms",
    awaiting_work_delivery_plan_review: "awaiting-jobseeker",
    awaiting_work_final_approval: "awaiting-jobseeker",
    awaiting_work_funding: "payment",

    awaiting_job_seeker_approval: "awaiting-jobseeker",
    awaiting_parent_approval: "awaiting-parent",
    awaiting_revisions: "editing-terms",
    awaiting_signatures: "awaiting-jobseeker",
    awaiting_employer_payment: "payment",
    scheduled: "payment-held",
    in_progress: "in-progress",
    job_seeker_rejected: "cancelled-by-seeker",
    parent_rejected: "cancel-settlement",
    cancelled_by_employer: "cancel-settlement",
    cancelled_by_job_seeker: "cancelled-by-seeker",
    expired: "cancel-settlement",
    completed: "completed",
    cancelled: "cancel-settlement",
  };

  if (
    !value ||
    !Number.isSafeInteger(value.id) ||
    value.id < 1 ||
    !Number.isSafeInteger(value.job_posting_id) ||
    typeof value.title !== "string" ||
    !Number.isFinite(value.amount_toman) ||
    !Object.hasOwn(scenarioByStatus, value.status)
  ) {
    throw new Error("ساختار پاسخ توافق معتبر نیست.");
  }

  return {
    id: String(value.id),
    adId: String(value.job_posting_id),
    title: value.title,
    description: value.description ?? "",
    applicantName: "کارجوی انتخاب‌شده",
    applicantInitial: "ک",
    applicantAge: 0,
    applicantRole: "",
    requiresParentApproval: typeof value.requires_parent_approval === "boolean" ? value.requires_parent_approval : undefined,
    status: value.status,
    scenario: scenarioByStatus[value.status],
    employerId: value.employer_id,
    jobSeekerId: value.job_seeker_id,
    heldAmountKnown: typeof value.held_amount_toman === "number",
    createdAt: value.created_at,
    updatedAt: value.updated_at,
    startDate: typeof terms.start_date === "string" ? terms.start_date : value.starts_at,
    workMode: terms.work_mode === "online" || terms.work_mode === "onsite" || terms.work_mode === "hybrid" ? terms.work_mode : undefined,
    amount: value.amount_toman,
    heldAmount: value.held_amount_toman ?? 0,
    deliveryDate: typeof terms.delivery_deadline === "string"
      ? terms.delivery_deadline
      : typeof terms.delivery_date === "string"
        ? terms.delivery_date
        : value.delivery_deadline ?? value.ends_at ?? "—",
    deliverables: (value.opportunity_type === "internship" ? internshipContractPlan(value.workflow?.versions?.find(v => v.id === value.active_version_id)) : undefined) ?? (typeof terms.deliverables === "string"
      ? terms.deliverables
      : Array.isArray(terms.deliverables)
        ? terms.deliverables.filter((item): item is string => typeof item === "string").join("\n") || "—"
        : "—"),
    versions: (value.workflow?.versions ?? []).map((v, index) => ({
      id: String(v.id),
      number: index + 1,
      actor: "unknown",
      amount: v.terms?.amount_toman ?? 0,
      deliveryDate: v.terms?.delivery_deadline ?? "—",
      isCurrent: v.id === value.active_version_id,
    })),
    paymentStatus: value.payment_status,
    opportunityType: value.opportunity_type,
    activeVersionId: value.active_version_id,
    allowedActions: value.allowed_actions,
    serverTerms: terms as unknown as ServerTerms,
    serverWorkflow: value.workflow,
    paymentSchedule: value.payment_schedule,
    paymentMode: value.payment_mode,
    deliveryStatus: value.delivery_status,
    disputeStatus: value.dispute_status,
    settlementStatus: value.settlement_status,
    seekerDecisionDeadline: value.seeker_decision_deadline,
    parentDecisionDeadline: value.parent_decision_deadline,
    paymentDeadline: value.payment_deadline,
    deliveryOverdue: value.delivery_overdue,
  };
}

export async function getEmployerAgreements() {
  const agreements: EmployerAgreement[] = [];
  const seen = new Set<string>();

  for (let offset = 0; ; offset += 100) {
    const values = await agreementRequest<ApiAgreement[]>(`/employer/contracts?limit=100&offset=${offset}`);

    if (!Array.isArray(values)) throw new Error("ساختار فهرست توافق‌ها معتبر نیست.");

    for (const value of values) {
      const agreement = agreementFromApi(value);

      if (seen.has(agreement.id)) {
        throw new Error("صفحه‌بندی توافق‌ها معتبر نیست؛ دوباره تلاش کنید.");
      }

      seen.add(agreement.id);
      agreements.push(agreement);
    }

    if (values.length < 100) return agreements;
  }
}

export async function getEmployerAgreement(id: number) {
  const agreement = agreementFromApi(await agreementRequest<ApiAgreement>(`/contracts/${id}`));

  // Read the documented version approvals if they are omitted from the detail.
  if (
    agreement.activeVersionId &&
    ((agreement.requiresParentApproval !== false &&
      !agreement.serverWorkflow?.versions?.find(v => v.id === agreement.activeVersionId)?.approvals) ||
      (agreement.opportunityType === "internship" &&
        !agreement.serverWorkflow?.versions?.find(v => v.id === agreement.activeVersionId)?.internship_snapshot?.internship))
  ) {
    try {
      const versions = await agreementRequest<ServerVersion[]>(`/contracts/${id}/versions`);

      if (Array.isArray(versions)) {
        const active = versions.find(version => version.id === agreement.activeVersionId);
        agreement.serverWorkflow = { ...agreement.serverWorkflow, versions };
        if (agreement.opportunityType === "internship") {
          agreement.deliverables = internshipContractPlan(active) ?? agreement.deliverables;
        }
      }
    } catch (error) {
      // A missing optional version resource is tolerated.
      // Other errors must propagate to the appropriate error handling.
      if (!(error instanceof PostingApiError) || error.status !== 404) {
        throw error;
      }
    }
  }

  return agreement;
}

export async function cancelEmployerAgreement(id: number) {
  return agreementFromApi(
    await agreementRequest<ApiAgreement>(`/employer/contracts/${id}/cancellation`, { method: "PUT" }),
  );
}

export type AgreementPaymentStatus = NonNullable<EmployerAgreement["paymentStatus"]>;

export interface AgreementPayment {
  contract_id: number;
  payment_id?: string;
  amount_toman?: number;
  payment_url?: string;
  status: AgreementPaymentStatus;
}

export async function createAgreementPayment(id: number, idempotencyKey: string) {
  if (!Number.isSafeInteger(id) || id < 1 || !idempotencyKey || idempotencyKey.length > 128) {
    throw new Error("شناسه پرداخت معتبر نیست.");
  }

  const fresh = await getEmployerAgreement(id);

  if (fresh.status !== "awaiting_employer_payment" || !parentPaymentAllowed(fresh)) {
    throw new Error(parentPaymentError);
  }

  const result = await agreementRequest<AgreementPayment>(
    `/employer/contracts/${id}/payments`,
    { method: "POST", headers: { "Idempotency-Key": idempotencyKey } },
  );

  if (
    !result ||
    result.contract_id !== id ||
    !["pending", "failed", "held", "simulated", "requires_reconciliation"].includes(result.status)
  ) {
    throw new Error("پاسخ پرداخت معتبر نیست؛ وضعیت توافق را بررسی کنید.");
  }

  return result;
}

/** Persist the attempt across reloads; never change the key after an ambiguous error. */
function paymentStorageKey(employerId: number | undefined, contractId: string) {
  return `zedlancer:agreement-payment:${employerId ?? "owner"}:${contractId}`;
}

export function getPaymentAttemptKey(employerId: number | undefined, contractId: string): string {
  const storageKey = paymentStorageKey(employerId, contractId);
  const previous = localStorage.getItem(storageKey);

  if (previous && !previous.startsWith("failed:")) return previous;

  const key = crypto.randomUUID();
  localStorage.setItem(storageKey, key);

  return key;
}

export function markPaymentAttemptFailed(employerId: number | undefined, contractId: string, key: string) {
  const storageKey = paymentStorageKey(employerId, contractId);

  if (localStorage.getItem(storageKey) === key) {
    localStorage.setItem(storageKey, `failed:${key}`);
  }
}

/** Only allow a secure gateway URL returned by the backend. */
export function paymentCheckoutUrl(value?: string): string | undefined {
  if (!value) return undefined;

  try {
    const url = new URL(value);

    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}
