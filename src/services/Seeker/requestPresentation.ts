import { workNegotiating } from "@/services/Collaboration/workApi";
import { internshipAtStart, internshipInWorkspace, internshipWorkspaceUrl, unpaidInternshipStartLabel } from "@/features/internship/workspaceRoute";
import type { SeekerApplicationView } from "@/hooks/useSeekerCollaboration";
import type { StatusTone } from "@/components/ui/StatusChip";
import type { TimelineStep } from "@/utils/buildRequestTimeline";
import type { RequestTab } from "@/types/Seeker/seeker";

export type RequestStage = "reviewing" | "negotiating" | "confirmed" | "completed" | "rejected" | "closed";
export interface RequestPresentation {
  stage: RequestStage;
  label: string;
  tone: StatusTone;
  title?: string;
  description?: string;
  action?: { to: string; label: string };
}

/** A request is a history record; the server's contract status determines its next step. */
export function presentRequest(request: SeekerApplicationView, internship = request.opportunityType === "internship", unpaid = false): RequestPresentation {
  const status = request.contractStatus;
  const id = request.collabId && /^[1-9]\d*$/.test(request.collabId) ? request.collabId : undefined;
  const agreementAction = id ? { to: internship ? `/seeker/agreements/${id}` : `/seeker/agreements/work/${id}`, label: "ورود به تنظیم قرارداد" } : undefined;
  // The existing server-backed contract detail supports both work and internship.
  const executionAction = id ? { to: internship ? `/seeker/collabs/${id}` : `/seeker/collabs/work/${id}`, label: internship ? "مشاهده کارآموزی" : "مشاهده همکاری" } : undefined;

  if (internship && unpaid && id && status && internshipInWorkspace(status, true)) {
    const action = { to: internshipWorkspaceUrl("seeker", request.sourceOpportunityId, id), label: "پیگیری کارآموزی" };
    if (status === "completed") return { stage: "completed", label: "دوره کارآموزی پایان یافت", tone: "success", action };
    if (status === "in_progress") return { stage: "confirmed", label: "کارآموزی در حال انجام است", tone: "success", action };
    if (internshipAtStart(status) || status === "scheduled") {
      return { stage: "confirmed", label: unpaidInternshipStartLabel(status), tone: "warning", action };
    }
  }
  if (status === "job_seeker_rejected" || status === "parent_rejected") {
    const label = status === "parent_rejected" ? "قرارداد توسط والد رد شد" : "شرایط قرارداد را نپذیرفتید";
    return { stage: "rejected", label, tone: "error", title: label, description: "فرایند تنظیم این قرارداد پایان یافته است." };
  }
  if (status === "cancelled" || status === "cancelled_by_employer" || status === "cancelled_by_job_seeker" || status === "expired") {
    const label = status === "expired" ? "مهلت قرارداد پایان یافت" : "قرارداد لغو شد";
    return { stage: "closed", label, tone: "neutral", title: label, description: "این درخواست در تاریخچه شما باقی می‌ماند." };
  }
  if (status === "completed") return { stage: "completed", label: "به پایان رسیده", tone: "success", title: internship ? "دوره کارآموزی پایان یافت" : "همکاری پایان یافت", description: "جزئیات قرارداد و نتیجه همکاری در صفحه مربوط به آن در دسترس است.", action: executionAction };
  if (status === "awaiting_work_funding" || status === "awaiting_employer_payment" || status === "scheduled" || status === "in_progress") {
    return { stage: "confirmed", label: "شرایط قرارداد تأیید شد", tone: "success", title: (status === "awaiting_employer_payment" || status==="awaiting_work_funding") ? "در انتظار تأمین وجه قرارداد" : status === "scheduled" ? "قرارداد آماده شروع است" : "قرارداد در حال اجراست", description: internship ? "ادامه مراحل دوره را از جزئیات کارآموزی پیگیری کنید." : "ادامه مراحل را از بخش همکاری‌ها پیگیری کنید.", action: executionAction };
  }
  if ((status && workNegotiating(status)) || (!status && (request.status === "selected" || request.status === "negotiating"))) {
    const waitingParent = status === "awaiting_parent_approval" || request.pendingParentChange;
    const label = waitingParent ? "در انتظار تأیید والد" : request.pendingChange ? "در بررسی تغییر شرایط" : id ? "در حال تنظیم قرارداد" : "درخواست پذیرفته شد";
    return { stage: "negotiating", label, tone: waitingParent || request.pendingChange ? "warning" : "success", title: "درخواست شما توسط کارفرما پذیرفته شد", description: !id ? "پس از ایجاد قرارداد در سامانه، امکان مشاهده و بررسی شرایط فعال می‌شود." : waitingParent ? "وضعیت تأیید والد و شرایط پیشنهادی را در بخش تنظیم قراردادها پیگیری کنید." : "برای بررسی شرایط پیشنهادی و ادامه فرایند، وارد بخش تنظیم قراردادها شوید.", action: agreementAction };
  }
  if (request.status === "rejected") return { stage: "rejected", label: "رد شده توسط کارفرما", tone: "error", title: "درخواست پذیرفته نشد", description: "می‌توانید فرصت‌های دیگر را بررسی کنید." };
  if (request.status === "closed") return { stage: "closed", label: "درخواست بسته شد", tone: "neutral", title: "این درخواست بسته شده است", description: "نتیجه درخواست در تاریخچه شما قابل مشاهده است." };
  return { stage: "reviewing", label: "در بررسی کارفرما", tone: "info" };
}

export function matchesRequestTab(presentation: RequestPresentation, tab: RequestTab): boolean {
  if (tab === "all") return true;
  if (tab === "reviewing") return presentation.stage === "reviewing";
  if (tab === "accepted") return ["negotiating", "confirmed", "completed"].includes(presentation.stage);
  return presentation.stage === "rejected" || presentation.stage === "closed";
}

export function requestTimeline(request: SeekerApplicationView, presentation: RequestPresentation, sentDate?: string): TimelineStep[] {
  const steps: TimelineStep[] = [{ label: "درخواست ارسال شد", state: "done", date: sentDate }];
  switch (presentation.stage) {
    case "reviewing":
      return [...steps, { label: "بررسی کارفرما", state: "current" }, { label: "نتیجه بررسی", state: "upcoming" }];
    case "negotiating":
      return [...steps, { label: "پذیرش توسط کارفرما", state: "done" }, { label: "تنظیم قرارداد", state: "current", hint: presentation.label }, { label: "تأیید نهایی شرایط", state: "upcoming" }];
    case "confirmed":
    case "completed":
      return [...steps, { label: "پذیرش توسط کارفرما", state: "done" }, { label: "تأیید شرایط قرارداد", state: "done" }, { label: presentation.stage === "completed" ? "پایان همکاری" : "پیگیری اجرای قرارداد", state: presentation.stage === "completed" ? "done" : "current" }];
    default:
      if (request.contractStatus) steps.push({ label: "پذیرش توسط کارفرما", state: "done" });
      return [...steps, { label: presentation.label, state: "failed" }];
  }
}
