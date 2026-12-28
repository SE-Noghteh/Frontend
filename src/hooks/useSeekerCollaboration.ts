import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRoleToken } from "@/services/api/session";
import { getCurrentUser } from "@/services/Auth/JobSeeker/jobSeekerAuthService";
import { getSeekerAgreement, getWorkflow, listSeekerAgreements, listCollaborationCards, submitApplication, listSeekerApplications, getSeekerApplication, type CollaborationTab, type SeekerApplication } from "@/services/Seeker/seekerCollaborationApi";
import { opportunityKeys } from "@/queryKeys/opportunityKeys";
import type { OpportunityDetail } from "@/types/Opportunity/opportunity";
import { registrationReviewService } from "@/services/Auth/JobSeeker/registrationReviewService";


export const seekerAgreementKey = ["seeker-agreements"] as const;
export const seekerWorkflowKey = ["seeker-agreement-workflow"] as const;
export const seekerApplicationKey = ["seeker-applications"] as const;

// A server application has a different identity and lifecycle from its agreement.
function applicationToView(application: SeekerApplication) {
  return {
    id: String(application.id),
    sourceOpportunityId: String(application.job_posting_id),
    title: application.job_posting_title?.trim() || "درخواست همکاری",
    sentAt: application.created_at ?? "",
    updatedAt: application.updated_at,
    message: application.message ?? "",
    status: application.status,
    closedReason: application.closed_reason,
    collabId: application.contract_id && application.contract_id > 0 ? String(application.contract_id) : undefined,
    contractStatus: application.contract_status,
    opportunityType: application.opportunity_type,
  };
}
export type SeekerApplicationView = ReturnType<typeof applicationToView> & { pendingParentChange?: boolean; pendingChange?: boolean };
const applicationListKey = (token: string | null) => [...seekerApplicationKey, token, "list"] as const;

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
export function useSeekerRequests() {
  const token = getRoleToken("jobseeker");
  const query = useQuery({
    queryKey: applicationListKey(token),
    queryFn: ({ signal }) => listSeekerApplications(signal),
    enabled: !!token,
    retry: false,
    refetchInterval: 10000,
  });
  return { ...query, requests: (query.data ?? []).map(applicationToView) };
}

export function useSeekerApplication(applicationId?: string) {
  const token = getRoleToken("jobseeker");
  return useQuery({
    queryKey: [...seekerApplicationKey, token, "detail", applicationId],
    queryFn: ({ signal }) => getSeekerApplication(applicationId!, signal),
    select: applicationToView,
    enabled: !!token && !!applicationId && /^[1-9]\d*$/.test(applicationId),
    retry: false,
    refetchInterval: 10000,
  });
}

export function useSubmitSeekerApplication() {
  const client = useQueryClient();
  const token = getRoleToken("jobseeker");
  return async (opportunity: Pick<OpportunityDetail, "id" | "title">, message: string): Promise<string> => {
    if (!token || getRoleToken("jobseeker") !== token) throw new Error("ابتدا وارد حساب کارجو شوید.");
    const review = await registrationReviewService.getSignupReview();
    if (getRoleToken("jobseeker") !== token || review.status !== "approved") {
      throw new Error("ارسال درخواست پس از تأیید حساب توسط ادمین امکان‌پذیر است.");
    }
    const key = applicationListKey(token);
    try {
      const receipt = await submitApplication(opportunity.id, message);
      if (getRoleToken("jobseeker") !== token) throw new Error("نشست کاربری تغییر کرده است؛ وضعیت درخواست را بررسی کنید.");
      // The successful response is already server data. Do not invent a local receipt or store it in sessionStorage.
      client.setQueryData<SeekerApplication[]>(key, previous => previous ? [
        { ...receipt, job_posting_title: opportunity.title },
        ...previous.filter(item => item.id !== receipt.id),
      ] : undefined);
      await Promise.all([
        client.invalidateQueries({ queryKey: seekerApplicationKey }),
        client.invalidateQueries({ queryKey: seekerAgreementKey }),
        client.invalidateQueries({ queryKey: opportunityKeys.all }),
      ]);
      return String(receipt.id);
    } catch (error) {
      // In particular, a 409 may mean an application was already submitted.
      await client.invalidateQueries({ queryKey: key });
      throw error;
    }
  };
}
