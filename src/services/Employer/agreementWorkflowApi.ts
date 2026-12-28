import type { InternshipDraftInput } from "./workDraftApi";
import { parentPaymentAllowed, parentPaymentError } from "@/utils/contractParentApproval";
import { agreementRequest, getEmployerAgreement, getPaymentAttemptKey, markPaymentAttemptFailed, paymentCheckoutUrl, type AgreementPayment } from "./agreementApi";
import type { EmployerAgreement } from "@/types/Agreement/agreement";
import type { AgreementChangeTerms } from "./agreementChangeRequests";
import type { ExternalReceipt } from "@/components/features/EmployerAgreement/ExternalReceiptDialog";
import { normalizeAdDeadline } from "@/utils/employerAdStatus";
import { isValidISODate } from "@/utils/dateValidation";
import { tehranDay } from "./internshipPlan";

export type ServerPaymentMode = "per_stage" | "unpaid" | "monthly" | "funded_monthly" | "upfront" | "end";
export interface ServerTerms { amount_toman?: number; deliverables: string[]; delivery_deadline?: string; description?: string; duration_months?: number; payment_mode?: ServerPaymentMode; start_date?: string }
export interface ServerApproval { role?: string; decision?: string; created_at?: string; actor_id?: number; reason?: string }
export interface ServerVersion { internship_snapshot?: Partial<InternshipDraftInput["details"]>; title?: string; signed_at?: string; id: number; terms: ServerTerms; approvals?: ServerApproval[]; created_at?: string }
export interface ServerChange { id: number; version_id: number; proposed_by?: string; status?: string; terms: ServerTerms; previous_terms?: ServerTerms; reason?: string; created_at?: string; decisions?: ServerApproval[]; financial_reference?: string }
export interface ServerDelivery { stage_id?: string; id: number; channel?: string; comment?: string; created_at?: string; decided_at?: string; decision?: string; description?: string; files?: string[]; links?: string[]; received_on?: string; revision_deadline?: string; submitted_by?: string; attachments?: {id:number;name:string;size?:number;content_type?:string}[] }
export interface ServerInstallment { id:number; number:number; amount_toman:number; due_at?:string; payout_due_at?:string; funding_status?:string; payout_status?:string; funded_at?:string; paid_out_at?:string }
export interface ServerSchedule { mode:ServerPaymentMode; total_toman:number; funded_toman:number; paid_out_toman:number; installments?:ServerInstallment[] }
export interface ServerRating { role?:string; score:number; comment?:string; created_at?:string }
export interface ServerReport { id:number; subject:string; description:string; status?:string; reported_by?:string; created_at?:string }
export interface ServerDispute { id:number; reason?:string; status?:string; decision?:string; comment?:string; employer_amount_toman?:number; seeker_amount_toman?:number; created_at?:string }
export interface ServerSettlement { status?:string; employer_amount_toman?:number; seeker_amount_toman?:number; recorded_at?:string; reference?:string }
export interface InternshipProgress {
  current_stage_id?: string;
  approved_stages?: number;
  total_stages?: number;
  effective_end_date?: string;
  stages?: { stage_id: string; effective_deadline?: string; original_deadline?: string; status?: string }[];
}
export interface InternshipDeadlineRequest {
  id: number;
  requested_by: string;
  stage_id?: string;
  old_deadline?: string;
  proposed_deadline: string;
  reason: string;
  decision_reason?: string;
  created_at?: string;
  decided_at?: string;
  status: "pending" | "approved" | "rejected";
}
export interface InternshipContractComment {
  id: number;
  version_id: number;
  field_key?: string;
  stage_id?: string;
  proposal?: string;
  reason?: string;
  resolved_at?: string;
  resolution?: { decision: "amended" | "rejected"; reason?: string };
}

export function reviseInternshipAgreement(id: string, revision: {
  title: string;
  description: string;
  details: NonNullable<ServerVersion["internship_snapshot"]>;
  version_id: number;
  resolutions: { id: number; decision: "amended" | "rejected"; reason?: string }[];
}) {
  return agreementRequest<unknown>(`${root(id)}/internship-revision`, json("PUT", revision));
}

export interface ServerWorkflow {
  internship_comments?: InternshipContractComment[];
  internship_progress?: InternshipProgress;
  internship_deadline_requests?: InternshipDeadlineRequest[];
 change_requests?:ServerChange[]; deliveries?:ServerDelivery[]; dispute?:ServerDispute; disputes?:ServerDispute[]; ratings?:ServerRating[]; reports?:ServerReport[]; settlement?:ServerSettlement; versions?:ServerVersion[] }
const json = (method: string, value: unknown): RequestInit => ({method, headers:{"Content-Type":"application/json"},body:JSON.stringify(value)});
const root = (id: string) => `/contracts/${positiveId(id)}`;
function positiveId(id: string | number) { const n=Number(id); if(!Number.isSafeInteger(n)||n<1) throw new Error("شناسه معتبر نیست."); return n; }
export const employerRole = (role?: string) => role === "individual_employer" || role === "legal_employer";
export const listVersions = (id:string) => agreementRequest<ServerVersion[]>(`${root(id)}/versions`);
export const listChanges = (id:string) => agreementRequest<ServerChange[]>(`${root(id)}/change-requests`);
export const listDeliveries = (id:string) => agreementRequest<ServerDelivery[]>(`${root(id)}/deliveries`);
export const listReports = (id:string) => agreementRequest<ServerReport[]>(`${root(id)}/reports`);
export const listRatings = (id:string) => agreementRequest<ServerRating[]>(`${root(id)}/ratings`);
export const getSchedule = (id:string) => agreementRequest<ServerSchedule>(`${root(id)}/payment-schedule`);
export const getDispute = (id:string) => agreementRequest<ServerDispute>(`${root(id)}/disputes`, {}, true);
export const getSettlement = (id:string) => agreementRequest<ServerSettlement>(`${root(id)}/settlement`, {}, true);
export function proposeChange(agreement:EmployerAgreement, terms:AgreementChangeTerms, reason:string, revisedDeliverables?: string[]) {
  const active = agreement.activeVersionId;
  if(!active) throw new Error("نسخه فعال قرارداد مشخص نیست.");
  const original=agreement.serverTerms;
  // Preserve every documented non-editable term, particularly the start date.
  const proposed:ServerTerms = {...original, deliverables:revisedDeliverables??original?.deliverables??terms.deliverables.split(/\n+/).map(s=>s.trim()).filter(Boolean), amount_toman:terms.amount, delivery_deadline:terms.deliveryDate};
  const start = original?.start_date || normalizeAdDeadline(agreement.startDate);
  if(start) proposed.start_date=start;
  if(original?.description !== undefined) proposed.description=original.description;
  else if(agreement.description) proposed.description=agreement.description;
  if(original?.duration_months !== undefined) proposed.duration_months=original.duration_months;
  if(original?.payment_mode !== undefined) proposed.payment_mode=original.payment_mode;
  else if(agreement.paymentMode) proposed.payment_mode=agreement.paymentMode;
  if(!proposed.deliverables.length || proposed.deliverables.length>30) throw new Error("حداکثر ۳۰ خروجی وارد کنید؛ هر خروجی در یک خط.");
  return agreementRequest<ServerChange>(`${root(agreement.id)}/change-requests`,json("POST",{version_id:active,terms:proposed,reason}));
}
export const decideChange = (id:string, requestId:number, decision:"approve"|"reject",comment:string) => agreementRequest<ServerChange>(`${root(id)}/change-requests/${positiveId(requestId)}/decision`,json("PUT",{decision,comment}));
export const recordReceipt = (id:string, receipt:ExternalReceipt) => agreementRequest<ServerDelivery>(`/employer${root(id)}/delivery-receipts`,json("POST",{channel:receipt.channel,received_on:receipt.receivedOn,description:receipt.description}));
export function decideDelivery(id:string, deliveryId:number, decision:"approve"|"revision"|"reject", comment:string, deadline?:string) {
  if (decision === "revision" && (!deadline || !isValidISODate(deadline) || deadline < tehranDay())) throw new Error("مهلت اصلاح معتبر نیست.");
  return agreementRequest<ServerDelivery>(`/employer${root(id)}/deliveries/${positiveId(deliveryId)}/decision`,json("PUT",{
    decision:decision==="revision"?"request_revision":decision,
    comment:comment.trim(),
    // The API expects RFC3339. The chosen calendar day ends in Tehran, not the browser timezone.
    ...(decision === "revision" ? {revision_deadline:`${deadline}T23:59:59+03:30`} : {}),
  }));
}
export const reportProblem = (id:string,subject:string,description:string) => agreementRequest<ServerReport>(`${root(id)}/reports`,json("POST",{subject,description}));
export const openDispute = (id:string,reason:string) => agreementRequest<ServerDispute>(`${root(id)}/disputes`,json("POST",{reason}));
export const rateAgreement = (id:string,score:number,comment:string) => agreementRequest<ServerRating>(`${root(id)}/ratings`,json("POST",{score,comment}));
export async function attachmentUrl(id:string,deliveryId:number,attachmentId:number) {
  const result=await agreementRequest<{url?:string;download_url?:string}>(`${root(id)}/deliveries/${positiveId(deliveryId)}/attachments/${positiveId(attachmentId)}`);
  const url=paymentCheckoutUrl(result.url ?? result.download_url); if(!url) throw new Error("لینک دریافت پیوست معتبر نیست."); return url;
}
export async function payAdditional(agreement:EmployerAgreement, kind:"change-requests"|"installments", resourceId:number) {
  const fresh = await getEmployerAgreement(positiveId(agreement.id));
  if (!parentPaymentAllowed(fresh)) throw new Error(parentPaymentError);
  const keyScope=`${agreement.id}:${kind}:${positiveId(resourceId)}`;
  const key=getPaymentAttemptKey(agreement.employerId,keyScope);
  const blockedKey=`zedlancer:agreement-payment-block:${agreement.employerId??"owner"}:${keyScope}:${key}`;
  if(localStorage.getItem(blockedKey))throw new Error("نتیجه پرداخت قبلی ثبت شده یا نیازمند بررسی است. وضعیت سرور را پیگیری کنید.");
  const result=await agreementRequest<AgreementPayment & {change_request_id?:number;installment_id?:number}>(`/employer${root(agreement.id)}/${kind}/${resourceId}/payments`,{method:"POST",headers:{"Idempotency-Key":key}});
  if(!result || result.contract_id!==Number(agreement.id) || !["pending","failed","held","simulated","requires_reconciliation"].includes(result.status) || (kind==="installments"?result.installment_id:result.change_request_id)!==resourceId) throw new Error("پاسخ پرداخت معتبر نیست؛ وضعیت را دوباره بررسی کنید.");
  if(result.status==="failed") { markPaymentAttemptFailed(agreement.employerId,keyScope,key); throw new Error("پرداخت ناموفق بود. می‌توانید دوباره تلاش کنید."); }
  if(["held","simulated","requires_reconciliation"].includes(result.status))localStorage.setItem(blockedKey,result.status);
  return result;
}
