import { decodePlan, deliveryFieldErrors, generalOutput, hasDeliveryPlan } from "@/components/features/Agreement/deliveryPlan";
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
  if (stages.length < 2) return "برای تحویل مرحله‌ای دست‌کم دو مرحله تعریف کنید.";
  for (const [index, stage] of stages.entries()) {
    const issue = Object.values(deliveryFieldErrors(stage, {
      start: form.deliveryDate, end, previous: stages[index - 1]?.deadline, paid: form.hasAllowance,
    })).find(Boolean);
    if (issue) return issue;
  }
  if(form.hasAllowance&&(stages.reduce((a,s)=>a+s.percent,0)!==100))return "سهم هر مرحله باید مثبت و مجموع سهم‌ها دقیقاً ۱۰۰ درصد باشد.";
  return "";
}
