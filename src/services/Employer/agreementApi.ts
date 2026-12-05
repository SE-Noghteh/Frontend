import { getEmployerAccessToken, PostingApiError } from "@/services/Employer/postingApi";
import type { AgreementStatus, AgreementScenario, EmployerAgreement } from "@/types/Agreement/agreement";

interface ApiAgreement {
  id: number; title: string; description?: string; status: AgreementStatus; amount_toman: number;
  held_amount_toman?: number; requires_parent_approval: boolean; terms?: Record<string, unknown>;
  created_at?: string; updated_at?: string;
  job_posting_id: number; employer_id?: number; starts_at?: string; payment_status?: EmployerAgreement["paymentStatus"];
}

function token() { const value = getEmployerAccessToken(); if (!value) throw new PostingApiError(401, "ابتدا وارد حساب کارفرما شوید."); return value; }
async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`/v1${path}`, { ...init, headers: { Accept: "application/json", Authorization: `Bearer ${token()}`, ...init.headers }, cache: "no-store", signal: init.signal ?? AbortSignal.timeout(30_000) });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new PostingApiError(response.status, payload?.message ?? payload?.error ?? `HTTP ${response.status}`);
  return payload as T;
}

/** Maps the intentionally small current agreement API into the UI domain. Extra mock-only fields stay outside this boundary. */
export function agreementFromApi(value: ApiAgreement): EmployerAgreement {
  const terms = value?.terms ?? {};
  const scenarioByStatus: Record<AgreementStatus, AgreementScenario> = {
    awaiting_job_seeker_approval: "awaiting-jobseeker", awaiting_parent_approval: "awaiting-parent",
    awaiting_employer_payment: "payment", scheduled: "payment-held", in_progress: "in-progress",
    job_seeker_rejected: "cancelled-by-seeker", parent_rejected: "cancel-settlement", cancelled_by_employer: "cancel-settlement",
    expired: "cancel-settlement", completed: "completed", cancelled: "cancel-settlement",
  };
  if (!value || !Number.isSafeInteger(value.id) || value.id < 1 || !Number.isSafeInteger(value.job_posting_id) || typeof value.title !== "string" || !Number.isFinite(value.amount_toman) || !Object.hasOwn(scenarioByStatus, value.status)) throw new Error("ساختار پاسخ توافق معتبر نیست.");
  return {
    id: String(value.id), adId: String(value.job_posting_id), title: value.title, description: value.description ?? "",
    applicantName: "کارجوی انتخاب‌شده", applicantInitial: "ک", applicantAge: 0, applicantRole: "",
    requiresParentApproval: value.requires_parent_approval, status: value.status, scenario: scenarioByStatus[value.status],
    employerId: value.employer_id, createdAt: value.created_at, updatedAt: value.updated_at, startDate: typeof terms.start_date === "string" ? terms.start_date : undefined,
    workMode: terms.work_mode === "online" || terms.work_mode === "onsite" || terms.work_mode === "hybrid" ? terms.work_mode : undefined,
    amount: value.amount_toman, heldAmount: value.held_amount_toman ?? 0,
    deliveryDate: typeof terms.delivery_deadline === "string" ? terms.delivery_deadline : typeof terms.delivery_date === "string" ? terms.delivery_date : "—",
    deliverables: typeof terms.deliverables === "string" ? terms.deliverables : Array.isArray(terms.deliverables) ? terms.deliverables.filter((item): item is string => typeof item === "string").join("، ") || "—" : "—",
    versions: [], paymentStatus: value.payment_status,
  };
}

export async function getEmployerAgreements() {
  const agreements: EmployerAgreement[] = [];
  const seen = new Set<string>();
  for (let offset = 0; ; offset += 100) {
    const values = await request<ApiAgreement[]>(`/employer/contracts?limit=100&offset=${offset}`);
    if (!Array.isArray(values)) throw new Error("ساختار فهرست توافق‌ها معتبر نیست.");
    for (const value of values) {
      const agreement = agreementFromApi(value);
      if (seen.has(agreement.id)) throw new Error("صفحه‌بندی توافق‌ها معتبر نیست؛ دوباره تلاش کنید.");
      seen.add(agreement.id); agreements.push(agreement);
    }
    if (values.length < 100) return agreements;
  }
}
export async function getEmployerAgreement(id: number) { return agreementFromApi(await request<ApiAgreement>(`/contracts/${id}`)); }
export async function cancelEmployerAgreement(id: number) { return agreementFromApi(await request<ApiAgreement>(`/employer/contracts/${id}/cancellation`, { method: "PUT" })); }
export type AgreementPaymentStatus = NonNullable<EmployerAgreement["paymentStatus"]>;
export interface AgreementPayment {
  contract_id: number;
  payment_id?: string;
  amount_toman?: number;
  payment_url?: string;
  status: AgreementPaymentStatus;
}

export async function createAgreementPayment(id: number, idempotencyKey: string) {
  if (!Number.isSafeInteger(id) || id < 1 || !idempotencyKey || idempotencyKey.length > 128) throw new Error("شناسه پرداخت معتبر نیست.");
  const result = await request<AgreementPayment>(`/employer/contracts/${id}/payments`, { method: "POST", headers: { "Idempotency-Key": idempotencyKey } });
  if (!result || result.contract_id !== id || !["pending", "failed", "held", "simulated", "requires_reconciliation"].includes(result.status)) throw new Error("پاسخ پرداخت معتبر نیست؛ وضعیت توافق را بررسی کنید.");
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
  if (localStorage.getItem(storageKey) === key) localStorage.setItem(storageKey, `failed:${key}`);
}

/** Only allow a secure gateway URL returned by the backend. */
export function paymentCheckoutUrl(value?: string): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : undefined;
  } catch { return undefined; }
}
