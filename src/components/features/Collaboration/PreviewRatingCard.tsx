import type { WorkflowRating } from "@/services/Employer/agreementWorkflow";
import { useSyncExternalStore } from "react";
import { Star } from "lucide-react";
import { SectionCard } from "@/components/ui/SectionCard";
import { CollaborationRatingForm } from "./CollaborationRatingForm";
import { useToastStore } from "@/store/ui/useToastStore";
import { parsePreviewRating, previewRatingKey, ratingEvent, ratingSnapshot, writePreviewRating, type PreviewRole } from "@/services/Collaboration/settlementPreview";
function subscribe(callback:()=>void) {
  const events=["storage",ratingEvent,"focus","pageshow"];
  events.forEach(event=>window.addEventListener(event,callback));
  document.addEventListener("visibilitychange",callback);
  return()=>{events.forEach(event=>window.removeEventListener(event,callback));document.removeEventListener("visibilitychange",callback);};
}
export function PreviewRatingCard({storageKey,role,canSubmit=true,ownServerRating,otherServerRating}: {storageKey:string;role:PreviewRole;canSubmit?:boolean;ownServerRating?:WorkflowRating;otherServerRating?:WorkflowRating}) {
  const ownKey=previewRatingKey(storageKey,role),otherKey=previewRatingKey(storageKey,role==="employer"?"seeker":"employer");
  const ownLocal=parsePreviewRating(useSyncExternalStore(subscribe,()=>ratingSnapshot(ownKey),()=>""));
  const otherLocal=parsePreviewRating(useSyncExternalStore(subscribe,()=>ratingSnapshot(otherKey),()=>""));
  const own=ownServerRating??ownLocal, other=otherServerRating??otherLocal;
  const toast=useToastStore(s=>s.showToast);
  const ownTitle=role==="employer"?"نظر کارفرما درباره کارجو":"نظر کارجو درباره کارفرما";
  const otherTitle=role==="employer"?"نظر کارجو درباره کارفرما":"نظر کارفرما درباره کارجو";
  return <SectionCard title="ارزیابی همکاری" icon={<Star size={16}/>}><div className="flex flex-col gap-3"><CollaborationRatingForm title={ownTitle} value={own} onSubmit={!own&&canSubmit?(stars,comment)=>{try{writePreviewRating(ownKey,stars,comment);toast({tone:"success",title:"امتیاز و نظر شما ذخیره شد"});return true;}catch(e){toast({tone:"error",title:e instanceof Error?e.message:"ذخیره نظر انجام نشد."});return false;}}:undefined}/><CollaborationRatingForm title={otherTitle} value={other}/></div></SectionCard>;
}
