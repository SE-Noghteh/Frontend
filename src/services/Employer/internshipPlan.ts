import { jalaliMonthLength, jalaliToDate, parseCalendarDate, toJalali } from "@/utils/jalali";
import { isValidISODate, toISODate } from "@/utils/dateValidation";

export type InternshipPaymentMode = "unpaid" | "monthly" | "upfront-monthly" | "upfront" | "end";
export const internshipModes: InternshipPaymentMode[] = ["unpaid", "monthly", "upfront-monthly", "upfront", "end"];
export const internshipModeLabels: Record<InternshipPaymentMode | "per_stage", string> = {
  per_stage: "به ازای هر مرحله",
  unpaid: "بدون کمک‌هزینه", monthly: "پرداخت ماهانه", "upfront-monthly": "تأمین کل مبلغ در ابتدا، واریز ماهانه", upfront: "پرداخت کامل در ابتدای دوره", end: "پرداخت در پایان دوره",
};
export interface InternshipPlan { mode: InternshipPaymentMode; total: number; months: number; startDate: string; endDate: string; funded: number[]; released?: number[] }
export interface InternshipInstallment { index: number; amount: number; due: string; release: string }
export const tehranDay = (at = new Date().toISOString()) => new Date(Date.parse(at)+3.5*3600000).toISOString().slice(0,10);
export function shiftMonth(date: string, months: number) {
  const j = toJalali(parseCalendarDate(date));
  const count = j.year * 12 + j.month - 1 + months;
  const year = Math.floor(count/12), month = ((count%12)+12)%12+1;
  return toISODate(jalaliToDate({year, month, day:Math.min(j.day,jalaliMonthLength(year,month))}));
}
export function makeInternshipPlan(mode: InternshipPaymentMode, total: number, months: number, startDate: string): InternshipPlan {
  if (!internshipModes.includes(mode) || !Number.isSafeInteger(total) || total < 0 || (mode!=="unpaid" && total < months) || !Number.isInteger(months) || months < 1 || months > 24 || !isValidISODate(startDate)) throw new Error("شرایط کمک‌هزینه معتبر نیست.");
  return {mode,total:mode==="unpaid"?0:total,months,startDate,endDate:shiftMonth(startDate,months),funded:[],released:[]};
}
export function internshipInstallments(plan: InternshipPlan): InternshipInstallment[] {
  if(plan.mode==="unpaid") return [];
  if(plan.mode==="upfront" || plan.mode==="end") return [{index:1,amount:plan.total,due:plan.mode==="end"?plan.endDate:plan.startDate,release:plan.mode==="end"?plan.endDate:plan.startDate}];
  const part=Math.floor(plan.total/plan.months), remainder=plan.total%plan.months;
  return Array.from({length:plan.months},(_,i)=>({index:i+1,amount:part+(i===plan.months-1?remainder:0),due:plan.mode==="upfront-monthly"?plan.startDate:shiftMonth(plan.startDate,i),release:shiftMonth(plan.startDate,i+1)}));
}
export function fundedInternshipAmount(plan: InternshipPlan) { return internshipInstallments(plan).filter(p=>plan.funded.includes(p.index)).reduce((sum,p)=>sum+p.amount,0); }
export function nextInternshipFunding(plan: InternshipPlan, phase: string, today: string): InternshipInstallment[] {
  const pending=internshipInstallments(plan).filter(p=>!plan.funded.includes(p.index));
  if(!pending.length) return [];
  if(phase==="settlement") return pending;
  if(plan.mode==="end") return [];
  if(phase==="payment" && plan.mode==="upfront-monthly") return pending;
  if(phase==="payment") return pending.slice(0,1);
  if(!["scheduled","work","review","revision"].includes(phase)) return [];
  return pending[0].due<=today?(plan.mode==="upfront-monthly"?pending:pending.slice(0,1)):[];
}

// API naming is deliberately separate from the existing local presentation model.
export const serverInternshipModes = ["monthly", "funded_monthly", "upfront", "end"] as const;
export const serverInternshipModeLabels = {per_stage:internshipModeLabels.per_stage, unpaid:internshipModeLabels.unpaid, monthly:internshipModeLabels.monthly, funded_monthly:internshipModeLabels["upfront-monthly"], upfront:internshipModeLabels.upfront, end:internshipModeLabels.end};
export function paidInternshipMode(mode?: string): typeof serverInternshipModes[number] {return serverInternshipModes.find(m=>m===mode)??"monthly";}
