import { useSearchParams } from "react-router-dom";
import { settlementPreview } from "@/services/Collaboration/settlementPreview";
import { getEmployerApplicationSummaries, groupApplicantSummaries } from "@/services/Employer/applicationApi";
import { useQuery } from "@tanstack/react-query";
import { getEmployerAgreements } from "@/services/Employer/agreementApi";
import { readWorkflow, workflowFunded, activePhase } from "@/services/Employer/agreementWorkflow";
import { useLocalWorkflowRevision } from "@/hooks/useLocalAgreementWorkflow";
import { useMemo, useState } from "react";
import { getEmployerPostings, getEmployerAccessToken, postingApiErrorMessage } from "@/services/Employer/postingApi";
import { summaryToAd } from "@/services/Employer/postingView";
import { getEffectiveAdStatus, matchesEmployerAdStatus } from "@/utils/employerAdStatus";
import { useAdClock } from "@/hooks/useAdClock";
import { useEmployerStore } from "@/store/employer/useEmployerStore";
import type { EmployerAdsTab, EmployerAdsSort } from "@/types/Employer/employer";

export function useEmployerAds() {
  const today = useAdClock();
  const demoAds = useEmployerStore(state => state.ads);
  const token = getEmployerAccessToken();
  const localRevision = useLocalWorkflowRevision();
  const agreements = useQuery({queryKey:["employer-agreements",token],queryFn:getEmployerAgreements,enabled:!!token,retry:false,refetchOnMount:"always",refetchOnWindowFocus:"always",refetchInterval:8000});
  const postings = useQuery({
    queryKey: ["employer-posting", "list", token],
    queryFn: async () => {
      if (!token) throw new Error("برای دریافت آگهی‌ها وارد حساب کارفرما شوید.");
      return (await getEmployerPostings(token)).map(summaryToAd);
    },
    retry: false,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
  });
  const applicationSummaries = useQuery({
    queryKey: ["employer-application-summaries", token],
    queryFn: ({signal}) => getEmployerApplicationSummaries(token, signal),
    enabled: !!token && !!postings.data?.length,
    retry: false, refetchOnMount: "always", refetchOnWindowFocus: "always", refetchOnReconnect: "always", refetchInterval: 8000,
  });
  const applicantGroups = useMemo(() => groupApplicantSummaries(applicationSummaries.data ?? []), [applicationSummaries.data]);
  const applicantSummaryState = applicationSummaries.isError ? "error" as const : applicationSummaries.isSuccess ? "ready" as const : "loading" as const;
  const loading = postings.isPending;
  const error = postings.error ? postingApiErrorMessage(postings.error) : "";
  const [params] = useSearchParams();
  const [tab, setTab] = useState<EmployerAdsTab>(() => params.get("tab") === "published" ? "published" : "all");
  const [query, setQuery] = useState(() => params.get("q") ?? "");
  const [sort, setSort] = useState<EmployerAdsSort>("newest");

  const allAds = useMemo(() => {
    void localRevision; // Recompute when local collaboration storage changes.
    const allContracts=agreements.data??[];
    const backend = (token ? postings.data ?? [] : []).map(ad=>{
      const contracts=allContracts.filter(item=>item.adId===ad.id&&(!item.opportunityType||item.opportunityType===ad.kind));
      const active=contracts.find(item=>!settlementPreview(item)&&["awaiting_job_seeker_approval","awaiting_parent_approval","awaiting_employer_payment","scheduled","in_progress"].includes(item.status));
      const funded=contracts.find(item=>["scheduled","in_progress","completed"].includes(item.status));
      return {...ad,...applicantGroups.get(ad.id),applicantSummaryState,status:funded&&ad.kind==="work"?"closed" as const:ad.status,activeAgreementId:active?.id,collaborationId:(active??funded)?.id};
    });
    const local = demoAds.filter(ad=>ad.id.startsWith("mock-")&&ad.source!=="backend").map(ad=>{const flow=readWorkflow(ad.id);return flow?{...ad,status:workflowFunded(flow)?"closed" as const:ad.status,activeAgreementId:activePhase(flow.phase)?ad.id:undefined,collaborationId:flow.phase!=="cancelled"?ad.id:undefined}:ad;});
    return [...backend,...local];
  }, [postings.data, token, demoAds, agreements.data, localRevision, applicantGroups, applicantSummaryState]);
  const ads = useMemo(() => {
    let result = allAds.filter(ad => matchesEmployerAdStatus(getEffectiveAdStatus(ad, today), tab));
    const search = query.trim().toLowerCase();
    if (search) result = result.filter(ad => ad.title.toLowerCase().includes(search));
    result.sort((a, b) => sort === "most-applicants" ? (b.source === "backend" && b.applicantSummaryState !== "ready" ? -1 : b.applicantsCount) - (a.source === "backend" && a.applicantSummaryState !== "ready" ? -1 : a.applicantsCount) : sort === "oldest" ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt));
    return result;
  }, [allAds, tab, query, sort, today]);

  function clearFilters() { setTab("all"); setQuery(""); setSort("newest"); }
  function refresh() { void postings.refetch(); if (token) void applicationSummaries.refetch(); }
  return { ads, allAds, loading, error, refresh, tab, setTab, query, setQuery, sort, setSort, clearFilters };
}
