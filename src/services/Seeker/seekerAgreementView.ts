import { previewLabel } from "@/services/Collaboration/settlementPreview";
import type { SeekerAgreement } from "./seekerCollaborationApi";
import type { StatusTone } from "@/components/ui/StatusChip";
import type { CollabStepStatus } from "@/types/Seeker/collab";
import type { AgreementStatus } from "@/types/Agreement/agreement";
const status: Record<AgreementStatus, [string, StatusTone, number]> = {
  awaiting_work_terms: ["آماده‌سازی شرایط", "warning", 0],
  awaiting_work_terms_approval: ["بررسی شرایط", "warning", 0],
  awaiting_work_delivery_plan: ["تنظیم نسخه‌ها", "warning", 0],
  awaiting_work_delivery_plan_review: ["بررسی نسخه‌ها", "warning", 0],
  awaiting_work_final_approval: ["امضای نهایی", "warning", 0],
  awaiting_work_funding: ["تأمین وجه", "warning", 0],

  awaiting_revisions:["در انتظار اصلاح کارفرما","warning",0], awaiting_signatures:["در انتظار امضای قرارداد","warning",1],
  awaiting_job_seeker_approval:["در انتظار تأیید کارجو","warning",0], awaiting_parent_approval:["در انتظار تأیید والد","warning",0], awaiting_employer_payment:["در انتظار پرداخت کارفرما","warning",1], scheduled:["زمان‌بندی شده","info",2], in_progress:["در حال همکاری","info",2], completed:["تکمیل شده","success",5], job_seeker_rejected:["رد شده توسط کارجو","error",0], parent_rejected:["رد شده توسط والد","error",0], cancelled_by_employer:["لغو شده توسط کارفرما","error",-1], cancelled_by_job_seeker:["لغو شده توسط کارجو","error",-1], expired:["منقضی شده","error",-1], cancelled:["لغو شده","error",-1],
};
const labels: Record<string,string> = {pending:"در انتظار",pending_approval:"در انتظار تأیید",awaiting_approval:"در انتظار تأیید",awaiting_job_seeker_approval:"در انتظار تأیید کارجو",awaiting_parent_approval:"در انتظار تأیید والد",awaiting_employer_approval:"در انتظار تأیید کارفرما",awaiting_payment:"در انتظار پرداخت",awaiting_employer_payment:"در انتظار پرداخت کارفرما",approved:"تأیید شده",approve:"تأیید شده",rejected:"رد شده",reject:"رد شده",request_revision:"درخواست اصلاح",revision_requested:"درخواست اصلاح",applied:"اعمال شده",open:"در حال بررسی",resolved:"رسیدگی شده",completed:"تکمیل شده",failed:"ناموفق",held:"در امانت",funded:"تأمین شده",simulated:"مرحله پرداخت ثبت شده",requires_reconciliation:"نیازمند بررسی پرداخت",paid_out:"واریز شده",paid:"پرداخت شده",cancelled:"لغو شده",unpaid:"پرداخت نشده",not_started:"شروع نشده",submitted:"ارسال شده",awaiting_review:"در انتظار بررسی",job_seeker:"کارجو",individual_employer:"کارفرمای حقیقی",legal_employer:"کارفرمای حقوقی",parent:"والد",platform:"در سامانه",onsite:"حضوری",external:"خارج از سامانه",per_stage:"به ازای هر مرحله",monthly:"ماهانه",funded_monthly:"تأمین ماهانه",upfront:"ابتدای دوره",end:"پایان دوره",scheduled:"زمان‌بندی شده",in_progress:"در حال همکاری"};
export const serverLabel = (value?: string) => value ? labels[value] ?? value : "—";
export function agreementView(a: Pick<SeekerAgreement,"status"|"delivery_status"|"dispute_status"|"delivery_overdue">, preview = false) {
  let [label,tone,step] = status[a.status] ?? ["وضعیت نامشخص","neutral",-1];
  if(preview) {label=previewLabel;tone="success";step=5;}
  else if(a.status==="in_progress") {
    if (["open","pending","under_review"].includes(a.dispute_status??"")) {label="در حال بررسی اختلاف";tone="warning";}
    else if (["request_revision","revision_requested"].includes(a.delivery_status??"")) {label="درخواست اصلاح";tone="warning";step=3;}
    else if (["pending","submitted","awaiting_review"].includes(a.delivery_status??"")) {label="در انتظار بررسی تحویل";step=3;}
    else if (["approve","approved"].includes(a.delivery_status??"")) {label="تحویل تأیید شده";step=4;}
    else if(a.delivery_overdue) {label="تأخیر در تحویل";tone="warning";}
  }
  const steps: CollabStepStatus[] = Array.from({length:5},(_,i)=>step<0?"upcoming":i<step?"done":i===step?(tone==="error"?"failed":"current"):"upcoming");
  return {label,tone,steps};
}
