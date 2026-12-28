import { isValidISODate } from "@/utils/dateValidation";
import { formatJalaliDate } from "@/utils/formatToman";

export function receiptErrors(date: string, description: string, today: string, startDate?: string) {
  return {
    receivedOn: !date ? "تاریخ دریافت را انتخاب کنید." : !isValidISODate(date) ? "تاریخ دریافت معتبر نیست." : date > today ? `تاریخ دریافت نمی‌تواند بعد از امروز (${formatJalaliDate(today)}) باشد.` : startDate && isValidISODate(startDate) && date < startDate ? `تاریخ دریافت نمی‌تواند قبل از شروع همکاری (${formatJalaliDate(startDate)}) باشد.` : undefined,
    description: !description.trim() ? "شرح خروجی دریافت‌شده را وارد کنید." : description.length > 2000 ? "شرح خروجی نباید بیشتر از ۲۰۰۰ نویسه باشد." : undefined,
  };
}

export function reviewErrors(decision: "approve" | "revision" | "reject", comment: string, deadline = "", today = new Date(Date.now() + 3.5 * 3600000).toISOString().slice(0, 10)) {
  return {
    deadline: decision !== "revision" ? undefined : !deadline ? "مهلت اصلاح را انتخاب کنید." : !isValidISODate(deadline) ? "تاریخ مهلت اصلاح معتبر نیست." : deadline < today ? "مهلت اصلاح نمی‌تواند قبل از امروز باشد." : undefined,
    comment: decision !== "approve" && !/[\p{L}\p{N}]/u.test(comment.trim()) ? (decision === "revision" ? "مواردی که کارجو باید اصلاح کند را بنویسید." : "دلیل رد تحویل را وارد کنید.") : comment.length > 2000 ? "بازخورد نباید بیشتر از ۲۰۰۰ نویسه باشد." : undefined,
  };
}

export function internshipErrors(paid: boolean, amount: string, months: string) {
  const n = Number(amount), m = Number(months);
  const monthsError = !months.trim() ? "مدت دوره را وارد کنید." : !Number.isSafeInteger(m) || m < 1 || m > 24 ? "مدت دوره باید عدد صحیح بین ۱ تا ۲۴ ماه باشد." : undefined;
  return {
    months: monthsError,
    amount: !paid ? undefined : !amount.trim() ? "مبلغ کل کمک‌هزینه را وارد کنید." : !Number.isSafeInteger(n) || n < 1 ? "مبلغ کمک‌هزینه باید عدد صحیح و بزرگ‌تر از صفر باشد." : !monthsError && n < m ? "مبلغ کل کمک‌هزینه باید حداقل به تعداد ماه‌های دوره (به تومان) باشد." : undefined,
  };
}

export function reportErrors(subject: string, description: string) {
  return {
    subject: !subject.trim() ? "موضوع گزارش را وارد کنید." : subject.length > 120 ? "موضوع گزارش نباید بیشتر از ۱۲۰ نویسه باشد." : undefined,
    description: !description.trim() ? "شرح مشکل را وارد کنید." : description.length > 2000 ? "شرح مشکل نباید بیشتر از ۲۰۰۰ نویسه باشد." : undefined,
  };
}

export const hasFieldErrors = (errors: Record<string, string | undefined>) => Object.values(errors).some(Boolean);

// Keep contract history out of the initial agreement stage, even if older proposals exist.
export function contractHistoryAllowed(status: string, steps: readonly string[], phase?: string) {
  return steps[0] !== "current" &&
    !["awaiting_job_seeker_approval", "awaiting_parent_approval"].includes(status) &&
    phase !== "agreement" && phase !== "parent";
}

// New contract changes require the initial agreement to be approved, before delivery or settlement.
export function contractChangeStepAllowed(steps: readonly string[]) {
  return steps.length >= 5 && steps[0] === "done" &&
    (steps[1] === "current" || steps[2] === "current") &&
    steps[3] === "upcoming" && steps[4] === "upcoming";
}

export function contractChangeStatusAllowed(status: string) {
  return ["awaiting_employer_payment", "scheduled", "in_progress"].includes(status);
}

// The real workflow can receive a delivery before the parent stepper refreshes.
export function contractChangeDeliveryAllowed(deliveries: readonly { id: number; decision?: string }[]) {
  const latest = [...deliveries].sort((a, b) => a.id - b.id).at(-1);
  return !latest || latest.decision === "request_revision" || latest.decision === "revision_requested";
}

// Manual receipt is available only while work (or a requested revision) is being done.
export function receiptStepAllowed(steps: readonly string[]) {
  return contractChangeStepAllowed(steps) && steps[2] === "current";
}

export function receiptDeliveryAllowed(status: string, deliveries: readonly { id: number; decision?: string }[], disputeOpen: boolean) {
  return status === "in_progress" && !disputeOpen && contractChangeDeliveryAllowed(deliveries);
}
