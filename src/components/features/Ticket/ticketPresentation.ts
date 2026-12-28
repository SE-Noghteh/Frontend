import type { ButtonColor } from "@/components/ui/Button";
import type { DropdownColors } from "@/types/Dropdown/dropdown";
import type { Ticket, TicketCategory, TicketCategoryOption, TicketFilter, TicketRole } from "@/types/Ticket/ticket";
import { seekerDropdownColors } from "@/data/seekerDropdownColors";

export const CATEGORY_LABELS: Record<TicketCategory, string> = {
  collaboration: "همکاری", internship: "کارآموزی", account: "حساب کاربری",
  postings_and_applications: "آگهی‌ها و درخواست‌ها", wallet: "مالی",
  report: "گزارش", technical: "مشکل فنی", other: "سایر",
};
export const PREVIEW_CATEGORIES: TicketCategoryOption[] = (Object.keys(CATEGORY_LABELS) as TicketCategory[]).map(code => ({
  code, title: CATEGORY_LABELS[code], requires_reference: code === "collaboration" || code === "internship",
}));
export function categoryTitle(code: TicketCategory, categories?: TicketCategoryOption[]) {
  const title = categories?.find(item => item.code === code)?.title;
  return title && /[\u0600-\u06ff]/.test(title) ? title : CATEGORY_LABELS[code] ?? "سایر";
}
export const ticketTheme: Record<TicketRole, { button: ButtonColor; dropdown?: DropdownColors; own: string; support: string; field: string }> = {
  seeker: { button: "blue", dropdown: seekerDropdownColors, own: "bg-blue text-white", support: "bg-peach-7 text-text-primary", field: "border-ocean-blue" },
  employer: { button: "blue", own: "bg-blue text-white", support: "bg-green-7 text-green-2", field: "border-ocean-blue" },
  parent: { button: "green", dropdown: { border: "var(--color-green-4)", activeBorder: "var(--color-green-2)", hoverBg: "var(--color-green-8)", selectedBg: "var(--color-green-7)", selectedText: "var(--color-green-2)", checkColor: "var(--color-green-2)" }, own: "bg-green-2 text-white", support: "bg-green-7 text-green-2", field: "border-green-4" },
};
export function matchesTicketFilter(ticket: Ticket, filter: TicketFilter) {
  return filter === "all" || (filter === "open" ? ticket.status !== "closed" : ticket.status === "closed");
}
export function ticketDate(raw: string, time = false) {
  const value = new Date(raw);
  if (!Number.isFinite(value.getTime())) return "—";
  return new Intl.DateTimeFormat("fa-IR", time ? { hour: "2-digit", minute: "2-digit" } : { year: "numeric", month: "2-digit", day: "2-digit" }).format(value);
}
export function ticketListDate(raw: string) {
  const value = new Date(raw);
  if (!Number.isFinite(value.getTime())) return "—";
  const today = new Date();
  const yesterday = new Date(); yesterday.setDate(today.getDate() - 1);
  if (value.toDateString() === today.toDateString()) return "امروز، " + ticketDate(raw, true);
  if (value.toDateString() === yesterday.toDateString()) return "دیروز، " + ticketDate(raw, true);
  return ticketDate(raw);
}
export const TICKET_FILE_ACCEPT = ".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg";
export function ticketFileError(files: File[]): string | undefined {
  if (files.length > 5) return "حداکثر ۵ فایل می‌توانید انتخاب کنید.";
  if (files.some(file => file.size > 10 * 1024 * 1024)) return "حجم هر فایل باید حداکثر ۱۰ مگابایت باشد.";
  if (files.some(file => file.type ? !["application/pdf", "image/png", "image/jpeg"].includes(file.type) : !/\.(pdf|png|jpe?g)$/i.test(file.name))) return "فقط فایل PDF یا تصویر PNG و JPEG قابل ارسال است.";
}
