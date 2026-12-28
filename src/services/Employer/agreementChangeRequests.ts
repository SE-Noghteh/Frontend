import type { EmployerAgreement } from "@/types/Agreement/agreement";
import { normalizeAdDeadline } from "@/utils/employerAdStatus";

export interface AgreementChangeTerms {
  amount: number;
  deliveryDate: string;
  deliverables: string;
}

export interface AgreementChangeRequest {
  terms: AgreementChangeTerms & { startDate: string };
  reason: string;
  createdAt: string;
  status: "pending";
  kind?: "terms";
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
    const value = JSON.parse(raw) as Omit<AgreementChangeRequest, "kind"> & { kind?: string };
    if (value.status !== "pending" || !value.terms || !Number.isSafeInteger(value.terms.amount)
      || typeof value.terms.deliveryDate !== "string"
      || typeof value.terms.deliverables !== "string" || typeof value.reason !== "string"
      || typeof value.createdAt !== "string") return null;
    // Ignore obsolete start-only requests; keep other proposed terms but never
    // reuse a previously proposed start date.
    if (value.kind === "early_start" || (!value.kind && value.reason === "پیشنهاد شروع زودتر همکاری")) return null;
    const terms = { amount: value.terms.amount, deliveryDate: value.terms.deliveryDate, deliverables: value.terms.deliverables, startDate: normalizeAdDeadline(agreement.startDate) };
    if (terms.amount === agreement.amount && normalizeAdDeadline(terms.deliveryDate) === normalizeAdDeadline(agreement.deliveryDate) && terms.deliverables === (agreement.deliverables === "—" ? "" : agreement.deliverables)) return null;
    return { terms, reason: value.reason, createdAt: value.createdAt, status: "pending", kind: "terms" };
  } catch { return null; }
}

export function saveAgreementChangeRequest(agreement: EmployerAgreement, terms: AgreementChangeTerms, reason: string): AgreementChangeRequest {
  // Explicitly select editable fields. The start date is always the active one,
  // even if an obsolete caller supplies a different startDate at runtime.
  const request: AgreementChangeRequest = { terms: { amount: terms.amount, deliveryDate: terms.deliveryDate, deliverables: terms.deliverables, startDate: normalizeAdDeadline(agreement.startDate) }, reason, createdAt: new Date().toISOString(), status: "pending", kind: "terms" };
  sessionStorage.setItem(storageKey(agreement), JSON.stringify(request));
  return request;
}
