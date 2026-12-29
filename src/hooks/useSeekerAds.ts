import { getRoleToken } from "@/services/api/session";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { opportunityKeys } from "@/queryKeys/opportunityKeys";
import { getSeekerOpportunityPage, saveOpportunity, unsaveOpportunity, type SeekerOpportunityQuery } from "@/services/Seeker/seekerOpportunityService";
import { useSeekerRequests } from "@/hooks/useSeekerCollaboration";
import type { BudgetBucket, SeekerAdsSort, SeekerAdsTab } from "@/types/Seeker/seeker";

export interface SeekerAdsFilters {
  category: string | null;
  budget: BudgetBucket | null;
  workMode: string;
  ageGroup: string;
  skillLevel: string;
  duration: string;
  city: string;
}
export const EMPTY_FILTERS: SeekerAdsFilters = {category:null,budget:null,workMode:"",ageGroup:"",skillLevel:"",duration:"",city:""};
const LIMIT=20;
export function useSeekerAds() {
  const client=useQueryClient();
  const {requests}=useSeekerRequests();
  const [params] = useSearchParams();
  const [tab,setTabState]=useState<SeekerAdsTab>(()=>params.get("tab")==="recommended"?"recommended":"all");
  const [query,setQueryState]=useState(() => params.get("q") ?? "");
  const [sort,setSortState]=useState<SeekerAdsSort>(()=>params.get("tab")==="recommended"?"match":"newest");
  const [filters,setFiltersState]=useState(EMPTY_FILTERS);
  const [page,setPage]=useState(0);
  const routeTab = params.get("tab");
  useEffect(()=>{ if(routeTab==="recommended"){setTabState("recommended");setSortState("match");setPage(0);} },[routeTab]);
  const setTab=(value:SeekerAdsTab)=>{if(value!==tab){if(value==="recommended")setSortState("match");else if(tab==="recommended"&&sort==="match")setSortState("newest");setTabState(value);setPage(0);}};
  const setQuery=(value:string)=>{setQueryState(value);setPage(0);};
  const setSort=(value:SeekerAdsSort)=>{setSortState(value);setPage(0);};
  const setFilters=(value:SeekerAdsFilters)=>{setFiltersState(value);setPage(0);};
  const config:SeekerOpportunityQuery={tab,query,sort,...filters,limit:LIMIT,offset:page*LIMIT};
  const result=useQuery({queryKey:opportunityKeys.dashboard({...config,token:getRoleToken("jobseeker")}),queryFn:()=>getSeekerOpportunityPage(config)});
  const saveMutation=useMutation({mutationFn:async({id,saved}:{id:string;saved:boolean})=>{if(saved)await unsaveOpportunity(id);else await saveOpportunity(id);},onSuccess:()=>client.invalidateQueries({queryKey:opportunityKeys.all})});
  const applied=new Set(requests.map(r=>r.sourceOpportunityId));
  const ads=(result.data?.data??[]).map(ad=>applied.has(ad.id)?{...ad,application:"sentToEmployer" as const}:ad);
  const total=result.data?.total??0;
  const hasActiveFilters=tab!=="all"||!!query.trim()||sort!=="newest"||Object.values(filters).some(Boolean);
  return {ads,total,ageUnavailable:result.data?.ageUnavailable,tab,setTab,query,setQuery,sort,setSort,filters,setFilters,hasActiveFilters,page,setPage,pageSize:LIMIT,
    clearFilters:()=>{setTabState("all");setQueryState("");setSortState("newest");setFiltersState(EMPTY_FILTERS);setPage(0);},
    toggleSaved:(id:string)=>{const ad=ads.find(item=>item.id===id);if(ad&&!saveMutation.isPending)saveMutation.mutate({id,saved:ad.saved});},
    isPending:result.isPending,isFetching:result.isFetching,isError:result.isError,refetch:result.refetch};
}
