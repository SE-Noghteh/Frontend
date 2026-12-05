import { isValidISODate } from "@/utils/dateValidation";
import { formatJalaliDate } from "@/utils/formatToman";

export function receiptErrors(date: string, description: string, today: string, startDate?: string) {
  return {
    receivedOn: !date ? "تاریخ دریافت را انتخاب کنید." : !isValidISODate(date) ? "تاریخ دریافت معتبر نیست." : date > today ? `تاریخ دریافت نمی‌تواند بعد از امروز (${formatJalaliDate(today)}) باشد.` : startDate && isValidISODate(startDate) && date < startDate ? `تاریخ دریافت نمی‌تواند قبل از شروع همکاری (${formatJalaliDate(startDate)}) باشد.` : undefined,
    description: !description.trim() ? "شرح خروجی دریافت‌شده را وارد کنید." : description.length > 2000 ? "شرح خروجی نباید بیشتر از ۲۰۰۰ نویسه باشد." : undefined,
  };
}

export function reviewErrors(decision: "approve" | "revision" | "reject", comment: string, deadline: string, today: string) {
  return {
    comment: decision !== "approve" && !comment.trim() ? (decision === "revision" ? "مواردی که کارجو باید اصلاح کند را بنویسید." : "دلیل رد تحویل را وارد کنید.") : comment.length > 2000 ? "بازخورد نباید بیشتر از ۲۰۰۰ نویسه باشد." : undefined,
    deadline: decision !== "revision" ? undefined : !deadline ? "مهلت اصلاح را انتخاب کنید." : !isValidISODate(deadline) ? "تاریخ مهلت اصلاح معتبر نیست." : deadline < today ? `مهلت اصلاح نمی‌تواند قبل از امروز (${formatJalaliDate(today)}) باشد.` : undefined,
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
