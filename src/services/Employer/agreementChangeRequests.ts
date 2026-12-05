import type { EmployerAgreement } from "@/types/Agreement/agreement";

export interface AgreementChangeTerms {
  amount: number;
  startDate: string;
  deliveryDate: string;
  deliverables: string;
}

export interface AgreementChangeRequest {
  terms: AgreementChangeTerms;
  reason: string;
  createdAt: string;
  status: "pending";
}

// Local proposal repository; replace these operations with the change-request API
// when available. Never mutate the authoritative agreement or its payment state.
function storageKey(agreement: EmployerAgreement): string {
  return `zedlancer:agreement-change:${agreement.employerId ?? "local"}:${agreement.adId ?? ""}:${agreement.id}`;
}

export function readAgreementChangeRequest(agreement: EmployerAgreement): AgreementChangeRequest | null {
  try {
    const raw = sessionStorage.getItem(storageKey(agreement));
    if (!raw) return null;
    const value = JSON.parse(raw) as AgreementChangeRequest;
    if (value.status !== "pending" || !value.terms || !Number.isSafeInteger(value.terms.amount)
      || typeof value.terms.startDate !== "string" || typeof value.terms.deliveryDate !== "string"
      || typeof value.terms.deliverables !== "string" || typeof value.reason !== "string"
      || typeof value.createdAt !== "string") return null;
    return value;
  } catch { return null; }
}

export function saveAgreementChangeRequest(agreement: EmployerAgreement, terms: AgreementChangeTerms, reason: string): AgreementChangeRequest {
  const request: AgreementChangeRequest = { terms, reason, createdAt: new Date().toISOString(), status: "pending" };
  sessionStorage.setItem(storageKey(agreement), JSON.stringify(request));
  return request;
}
