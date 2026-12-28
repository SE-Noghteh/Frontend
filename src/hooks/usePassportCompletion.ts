import { useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSeekerCollaborationCards } from "@/hooks/useSeekerCollaboration";
import { getRoleToken } from "@/services/api/session";
import { getCompletionEvidence, localPortfolioItems, passportBrowserSnapshot, reviewFromEvidence, subscribePassportBrowser } from "@/services/Seeker/passportCompletion";

export function usePassportCompletion(accountId?:number) {
  const token=getRoleToken("jobseeker");
  const validAccount=typeof accountId==="number"&&Number.isSafeInteger(accountId)&&accountId>0;
  const cards=useSeekerCollaborationCards("completed");
  const list=cards.data?.data??[];
  const details=useQuery({queryKey:["seeker-passport-completion",token,accountId,list.map(c=>[c.contract_id,c.status,c.settlementPreview])],queryFn:({signal})=>getCompletionEvidence(list,accountId!,token!,signal),enabled:!!token&&validAccount&&cards.isSuccess,retry:false,refetchInterval:15000,refetchOnWindowFocus:true});
  const evidence=cards.isSuccess&&details.isSuccess?details.data.items:[];
  useSyncExternalStore(subscribePassportBrowser,()=>passportBrowserSnapshot(accountId??0,evidence),()=>"[]");
  const loading=cards.isPending||(validAccount&&cards.isSuccess&&details.isPending);
  const failed=cards.isError||details.isError||details.data?.failed===true||!validAccount;
  const retry=()=>{void cards.refetch();if(validAccount&&cards.isSuccess)void details.refetch();};
  return {cards,details,evidence,loading,failed,retry,localItems:validAccount?localPortfolioItems(accountId!,evidence):[],reviews:evidence.flatMap(e=>{const r=reviewFromEvidence(e);return r?[r]:[];})};
}
