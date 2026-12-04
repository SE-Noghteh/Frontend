import { getEmployerAccessToken, PostingApiError } from "@/services/Employer/postingApi";
import type { AgreementStatus, EmployerAgreement } from "@/types/Agreement/agreement";

interface ApiAgreement {
  id: number; title: string; description?: string; status: AgreementStatus; amount_toman: number;
  held_amount_toman?: number; requires_parent_approval: boolean; terms?: Record<string, unknown>;
  job_posting_id: number; payment_status?: EmployerAgreement["paymentStatus"];
}

function token() { const value = getEmployerAccessToken(); if (!value) throw new PostingApiError(401, "ابتدا وارد حساب کارفرما شوید."); return value; }
async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`/v1${path}`, { ...init, headers: { Accept: "application/json", Authorization: `Bearer ${token()}`, ...init.headers }, cache: "no-store" });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new PostingApiError(response.status, payload?.message ?? payload?.error ?? `HTTP ${response.status}`);
  return payload as T;
}

/** Maps the intentionally small current agreement API into the UI domain. Extra mock-only fields stay outside this boundary. */
export function agreementFromApi(value: ApiAgreement): EmployerAgreement {
  const terms = value.terms ?? {};
  return {
    id: String(value.id), adId: String(value.job_posting_id), title: value.title, description: value.description ?? "",
    applicantName: "کارجوی انتخاب‌شده", applicantInitial: "ک", applicantAge: 0, applicantRole: "",
    requiresParentApproval: value.requires_parent_approval, status: value.status, scenario: "awaiting-jobseeker",
    amount: value.amount_toman, heldAmount: value.held_amount_toman ?? 0,
    deliveryDate: typeof terms.delivery_date === "string" ? terms.delivery_date : "—",
    deliverables: typeof terms.deliverables === "string" ? terms.deliverables : "—",
    versions: [], paymentStatus: value.payment_status,
  };
}

export async function getEmployerAgreements() { const values = await request<ApiAgreement[]>("/employer/contracts?limit=100&offset=0"); return values.map(agreementFromApi); }
export async function getEmployerAgreement(id: number) { return agreementFromApi(await request<ApiAgreement>(`/contracts/${id}`)); }
export async function cancelEmployerAgreement(id: number) { return agreementFromApi(await request<ApiAgreement>(`/employer/contracts/${id}/cancellation`, { method: "PUT" })); }
export async function createAgreementPayment(id: number, idempotencyKey: string) {
  return request<{ payment_url?: string; status: EmployerAgreement["paymentStatus"] }>(`/employer/contracts/${id}/payments`, { method: "POST", headers: { "Idempotency-Key": idempotencyKey } });
}
