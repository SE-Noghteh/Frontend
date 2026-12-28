import type { CalendarEntry, CalendarMonth } from "@/types/Calendar/calendar";
import { jalaliToDate, parseCalendarDate, toJalali } from "@/utils/jalali";
import { toPersianDigits } from "@/utils/toPersianDigits";
import type { WorkDetail } from "@/services/Collaboration/workApi";
import type { EmployerPostingSummary } from "@/services/Employer/postingApi";
import type { EmployerAgreement } from "@/types/Agreement/agreement";

export type CalendarRole = "employer" | "seeker";
export type EventTone = "application" | "start" | "deadline" | "delivery" | "payment";
export interface ScheduleEntry extends CalendarEntry {
  id: string;
  label: string;
  date: Date;
  tone: EventTone;
  description: string;
  time?: string;
  href?: string;
}

export function scheduleDayKey(date: Date | string): string {
  const { year, month, day } = toJalali(parseCalendarDate(date));
  return `${year}-${month}-${day}`;
}

const tehran = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export function buildCalendarSchedule(
  role: CalendarRole,
  works: readonly WorkDetail[],
  internships: readonly EmployerAgreement[],
  postings: readonly EmployerPostingSummary[],
): ScheduleEntry[] {
  const entries = new Map<string, ScheduleEntry>();

  function add(item: Omit<ScheduleEntry, "date" | "time">, value?: string) {
    const raw = typeof value === "string" ? value.trim() : "";
    const day = raw.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return;
    const date = parseCalendarDate(day);
    const [year, month, dayOfMonth] = day.split("-").map(Number);
    if (date.getFullYear() !== year || date.getMonth() + 1 !== month || date.getDate() !== dayOfMonth) return;
    const entry = { ...item, label: `${item.label} · ${item.description}` };
    if (raw === day) {
      entries.set(item.id, { ...entry, date });
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(raw)) return;
    const iso = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw) ? raw : `${raw}+03:30`;
    const timestamp = new Date(iso);
    if (!Number.isFinite(timestamp.getTime())) return;
    const parts = Object.fromEntries(tehran.formatToParts(timestamp).map(({ type, value }) => [type, value]));
    entries.set(item.id, {
      ...entry,
      date: parseCalendarDate(`${parts.year}-${parts.month}-${parts.day}`),
      time: `${parts.hour}:${parts.minute}`,
    });
  }

  for (const work of works) {
    const description = work.title;
    const href = `/${role}/collabs/work/${work.id}`;
    add({ id: `work-${work.id}-start`, label: "شروع همکاری", description, tone: "start", href }, work.terms?.start_date);
    add({ id: `work-${work.id}-end`, label: "مهلت تحویل نهایی", description, tone: "deadline", href }, work.terms?.delivery_deadline);
    work.delivery_plan?.versions?.forEach((version, index) => {
      const title = version.title?.trim() ?? "";
      const stage = `تحویل مرحلهٔ ${toPersianDigits(String(index + 1))}`;
      const label = !title || /^[\d۰-۹٠-٩]+$/.test(title)
        ? stage
        : `${stage} (${title})`;
      add({ id: `work-${work.id}-delivery-${index}`, label, description, tone: "delivery", href }, version.delivery_date);
    });
  }

  for (const agreement of internships) {
    const description = agreement.title;
    const prefix = `internship-${agreement.id}`;
    add({ id: `${prefix}-start`, label: "شروع کارآموزی", description, tone: "start" }, agreement.startDate);
    add({ id: `${prefix}-end`, label: "پایان کارآموزی", description, tone: "deadline" }, agreement.deliveryDate);
    if (role === "employer") {
      add({ id: `${prefix}-payment`, label: "مهلت پرداخت کمک‌هزینه", description, tone: "payment" }, agreement.paymentDeadline);
    }
  }

  for (const posting of postings) {
    if (!posting.published_at && posting.status !== "published") continue;
    const description = posting.title;
    const href = `/employer/ads/${posting.id}`;
    add({ id: `posting-${posting.id}-apply`, label: "مهلت درخواست آگهی", description, tone: "application", href }, posting.apply_deadline);
    add({ id: `posting-${posting.id}-start`, label: "تاریخ شروع آگهی", description, tone: "start", href }, posting.start_date);
  }
  return [...entries.values()].sort((a, b) => a.date.getTime() - b.date.getTime() || (a.time ?? "").localeCompare(b.time ?? ""));
}

export function selectMonthDate(month: CalendarMonth, today: Date, entries: ScheduleEntry[]): Date {
  const now = toJalali(today);
  if (now.year === month.year && now.month === month.month) return today;
  const entry = entries.find(({ date }) => {
    const day = toJalali(date);
    return day.year === month.year && day.month === month.month;
  });
  return entry?.date ?? jalaliToDate({ ...month, day: 1 });
}
