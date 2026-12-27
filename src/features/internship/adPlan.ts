import { decodePlan, generalOutput, hasDeliveryPlan } from "@/components/features/Agreement/deliveryPlan";
import { normalizeDigits } from "@/utils/normalizeDigits";
import { shiftMonth } from "@/services/Employer/internshipPlan";
import { isValidISODate } from "@/utils/dateValidation";
import type { CreateAdForm } from "@/types/Employer/createAd";
export function internshipEnd(form:CreateAdForm){try{return isValidISODate(form.deliveryDate)&&Number(normalizeDigits(form.internshipDuration))>0?shiftMonth(form.deliveryDate,Number(normalizeDigits(form.internshipDuration))):"";}catch{return "";}}
export function internshipPerStage(value:string,paid:boolean){return paid&&hasDeliveryPlan(value)&&decodePlan(value).some(s=>s.percent!==0);}
export function internshipPlanError(form:CreateAdForm){
  if(!generalOutput(form.deliverables).trim())return "اهداف یادگیری را وارد کنید.";
  if(!hasDeliveryPlan(form.deliverables))return form.hasAllowance&&form.internshipReleaseMode==="stages"?"پرداخت مرحله‌ای نیازمند تعریف مراحل است.":"";
  const stages=decodePlan(form.deliverables),end=internshipEnd(form);
  for(const [i,s] of stages.entries()){
    if(!s.title.trim()||!isValidISODate(s.deadline)||!s.output.trim()||!s.criteria.trim())return "اطلاعات مرحله "+(i+1).toLocaleString("fa-IR")+" را کامل کنید.";
    if(s.deadline<form.deliveryDate||end&&s.deadline>end||i>0&&s.deadline<stages[i-1].deadline)return "مهلت مرحله "+(i+1).toLocaleString("fa-IR")+" باید در بازه دوره و به ترتیب باشد.";
  }
  if(form.hasAllowance&&(stages.some(s=>!Number.isInteger(s.percent)||s.percent<=0||s.percent>100)||stages.reduce((a,s)=>a+s.percent,0)!==100))return "سهم هر مرحله باید مثبت و مجموع سهم‌ها دقیقاً ۱۰۰ درصد باشد.";
  return "";
}
