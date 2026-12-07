import type { CalendarEntry, CalendarMonth } from "@/types/Calendar/calendar";
import { jalaliToDate, parseCalendarDate, toJalali } from "@/utils/jalali";

export type CalendarRole = "employer" | "seeker";
export type EventTone = "deadline" | "delivery" | "meeting" | "urgent";
export interface ScheduleEntry extends CalendarEntry {
  id: string;
  label: string;
  date: Date;
  tone: EventTone;
  description: string;
  time: string;
}

export function scheduleDayKey(date: Date | string): string {
  const { year, month, day } = toJalali(parseCalendarDate(date));
  return `${year}-${month}-${day}`;
}

/** Local presentation fixture. No server contracts, payments or notifications are created. */
export function buildCalendarSchedule(role: CalendarRole, today: Date): ScheduleEntry[] {
  const employer = role === "employer";
  const items: { offset: number; label: string; description: string; time: string; tone: EventTone }[] = [
    { offset: -8, label: "تحویل ویدیو", description: "تدوین ویدیوی معرفی", time: "18:00", tone: "delivery" },
    { offset: -4, label: "جلسه هماهنگی", description: "طراحی هویت بصری", time: "11:00", tone: "meeting" },
    { offset: 0, label: employer ? "مهلت پرداخت" : "مهلت تحویل", description: employer ? "تدوین ویدیوی معرفی" : "طراحی پوستر تبلیغاتی", time: "18:00", tone: "urgent" },
    { offset: 0, label: "جلسه هماهنگی", description: "گفت‌وگو درباره طرح اولیه", time: "20:00", tone: "meeting" },
    { offset: 3, label: employer ? "مهلت درخواست آگهی" : "مهلت ارسال درخواست", description: "طراحی رابط کاربری", time: "16:00", tone: "deadline" },
    { offset: 7, label: "تحویل میانی", description: "طراحی مجموعه پست‌های شبکه اجتماعی", time: "14:00", tone: "delivery" },
    { offset: 11, label: "مهلت پاسخ تغییر شرایط", description: "همکاری تولید محتوا", time: "17:00", tone: "deadline" },
    { offset: 15, label: employer ? "پایان آگهی لوگو" : "پایان دوره کارآموزی", description: employer ? "طراحی لوگو و هویت بصری" : "کارآموزی تولید محتوا", time: "12:00", tone: "deadline" },
    { offset: 22, label: "تحویل نهایی", description: "طراحی وب‌سایت معرفی", time: "18:00", tone: "delivery" },
  ];
  return items.map(({ offset, ...item }, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    return { ...item, date, id: `${role}-${scheduleDayKey(date)}-${index}` };
  });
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
