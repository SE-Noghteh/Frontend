import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRoleToken } from "@/services/api/session";
import { getCurrentUser } from "@/services/Auth/JobSeeker/jobSeekerAuthService";
import { getSeekerAgreement, getWorkflow, listSeekerAgreements, listCollaborationCards, submitApplication, type CollaborationTab, type ApplicationReceipt, type SeekerAgreement } from "@/services/Seeker/seekerCollaborationApi";
import { opportunityToSeekerAd } from "@/utils/opportunityToSeekerAd";
import type { Opportunity } from "@/types/Opportunity/opportunity";
import type { SeekerAd, SeekerRequest } from "@/types/Seeker/seeker";

export const seekerAgreementKey = ["seeker-agreements"] as const;
export const seekerWorkflowKey = ["seeker-agreement-workflow"] as const;
const receiptKey = ["seeker-application-receipts"] as const;
interface CachedReceipt { receipt: ApplicationReceipt; ad: SeekerAd }
const storageKey = (userId: string) => `zedlancer:seeker:application-receipts:${userId}`;
function readReceipts(userId: string): CachedReceipt[] {
  try { const values: unknown = JSON.parse(sessionStorage.getItem(storageKey(userId)) ?? "[]"); return Array.isArray(values) ? values.filter(v => v?.receipt && v?.ad && String(v.receipt.job_seeker_id) === userId && Number.isSafeInteger(v.receipt.id)) : []; } catch { return []; }
}
export function useSeekerIdentity() {
  const token = getRoleToken("jobseeker");
  return useQuery({ queryKey: ["seeker-collaboration-identity", token], queryFn: getCurrentUser, enabled: !!token, retry: false });
}
export function useSeekerAgreements() {
  const token = getRoleToken("jobseeker");
  return useQuery({ queryKey: [...seekerAgreementKey, token], queryFn: listSeekerAgreements, enabled: !!token, retry: false, refetchInterval: 10000 });
}
export function useSeekerCollaborationCards(tab: CollaborationTab = "all") {
  const token = getRoleToken("jobseeker");
  return useQuery({queryKey:[...seekerAgreementKey,token,"cards",tab],queryFn:()=>listCollaborationCards(tab),enabled:!!token,retry:false,refetchInterval:10000});
}
export function useSeekerAgreement(id?: string) {
  const token = getRoleToken("jobseeker");
  return useQuery({ queryKey: [...seekerAgreementKey, token, id], queryFn: () => getSeekerAgreement(id!), enabled: !!token && !!id && /^[1-9]\d*$/.test(id), retry: false, refetchInterval: 10000 });
}
export function useSeekerWorkflow(id?: string, internship = false) {
  const token = getRoleToken("jobseeker");
  return useQuery({ queryKey: [...seekerWorkflowKey, token, id, internship], queryFn: () => getWorkflow(id!, internship), enabled: !!token && !!id, retry: false, refetchInterval: 10000 });
}
function receiptToRequest({receipt, ad}: CachedReceipt): SeekerRequest {
  return { id: String(receipt.id), adId: ad.id, sourceOpportunityId: String(receipt.job_posting_id), title: ad.title, employerName: ad.employerName, sentAt: receipt.created_at ?? "", message: receipt.message ?? "", employerStatus: receipt.status === "selected" || receipt.status === "negotiating" ? "accepted" : receipt.status === "rejected" ? "rejectedByEmployer" : "reviewing", timeline: { sent: receipt.created_at ?? "", employerDecision: receipt.updated_at }, kind: ad.kind, budget: ad.budget, stipend: ad.stipend, deadline: ad.deadline, collabId: receipt.contract_id ? String(receipt.contract_id) : undefined, receiptOnly: true, serverApplicationStatus: receipt.status };
}
function contractToRequest(contract: SeekerAgreement, receipt?: SeekerRequest): SeekerRequest {
  const applicationId = String(contract.job_application_id);
  return { id: applicationId, adId: String(contract.job_posting_id), sourceOpportunityId: String(contract.job_posting_id), title: contract.title, employerName: receipt?.employerName ?? `کارفرما ${contract.employer_id ?? ""}`.trim(), sentAt: receipt?.sentAt ?? "", message: receipt?.message ?? "", employerStatus: "accepted", timeline: { sent: receipt?.sentAt ?? "", employerDecision: undefined }, kind: contract.opportunity_type === "internship" ? "internship" : "work", budget: receipt?.budget, stipend: receipt?.stipend, deadline: receipt?.deadline ?? "", collabId: String(contract.id), receiptOnly: false, contractStatus: contract.status };
}
export function useSeekerRequests() {
  const identity = useSeekerIdentity(); const token = getRoleToken("jobseeker"); const userId = identity.data?.id;
  const receipts = useQuery({queryKey: [...receiptKey, token, userId], queryFn: () => readReceipts(userId!), enabled: !!userId, staleTime: Infinity});
  const agreements = useSeekerAgreements(); const cards = useSeekerCollaborationCards(); const cached = receipts.data ?? [];
  const rows = new Map(cached.map(item => {const r = receiptToRequest(item); return [r.id, r] as const;}));
  for (const contract of agreements.data ?? []) {
    if (!Number.isSafeInteger(contract.job_application_id) || Number(contract.job_application_id) < 1) continue;
    const key = String(contract.job_application_id); const row = contractToRequest(contract, rows.get(key));
    const card = cards.data?.data.find(item=>item.contract_id===contract.id);
    if(card?.employer_name)row.employerName=card.employer_name;
    rows.set(key, row);
  }
  return { requests: [...rows.values()], ads: cached.map(item=>item.ad), isPending: !!token && (identity.isPending || agreements.isPending || (!!userId && receipts.isPending)), isError: identity.isError || agreements.isError, refetch: async () => { await Promise.all([identity.refetch(), agreements.refetch()]); } };
}
export function useSubmitSeekerApplication() {
  const client = useQueryClient(); const identity = useSeekerIdentity(); const token = getRoleToken("jobseeker");
  return async (opportunity: Opportunity, message: string): Promise<string> => {
    if (!token || !identity.data?.id) throw new Error("ابتدا وارد حساب کارجو شوید و منتظر دریافت اطلاعات حساب بمانید.");
    const userId = identity.data.id; const receipt = await submitApplication(opportunity.id, message);
    if (String(receipt.job_seeker_id) !== userId || getRoleToken("jobseeker") !== token) throw new Error("نشست کاربری تغییر کرده است؛ وضعیت درخواست را بررسی کنید.");
    const key = [...receiptKey, token, userId]; const cached = client.getQueryData<CachedReceipt[]>(key) ?? readReceipts(userId);
    const ad = opportunityToSeekerAd(opportunity);
    // Do not cache signed attachment URLs or full posting content in browser storage.
    const snapshot: SeekerAd = {...ad, files: undefined, description: undefined, deliverables: undefined, deliveryFormat: undefined};
    const next = [{receipt, ad: snapshot}, ...cached.filter(item=>item.receipt.id!==receipt.id)];
    client.setQueryData(key, next);
    try { sessionStorage.setItem(storageKey(userId), JSON.stringify(next)); } catch { /* receipt remains in current query cache */ }
    await client.invalidateQueries({queryKey: seekerAgreementKey}); return String(receipt.id);
  };
}
