import { useMemo, useState, type CSSProperties } from "react";
import { CalendarDays, Clock, Bell } from "lucide-react";

import { Calendar } from "@/components/ui/Calendar/Calendar";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { Button } from "@/components/ui/Button";
import {
  buildCalendarSchedule, scheduleDayKey, selectMonthDate,
  type CalendarRole, type EventTone,
} from "@/components/features/DashboardCalendar/calendarSchedule";
import type { CalendarEntry, CalendarMonth, CalendarTone } from "@/types/Calendar/calendar";
import { JALALI_MONTH_NAMES, JALALI_WEEKDAYS, jalaliWeekdayIndex, toJalali } from "@/utils/jalali";
import { toPersianDigits } from "@/utils/toPersianDigits";

const ROLE_COLORS = {
  employer: { accent: "var(--color-green)", dark: "var(--color-green-2)", strong: "var(--color-green-3)", soft: "var(--color-green-8)", tint: "var(--color-green-7)" },
  seeker: { accent: "var(--color-peach-5)", dark: "var(--color-peach-2)", strong: "var(--color-peach-3)", soft: "var(--color-peach-8)", tint: "var(--color-peach-7)" },
};
const LEGEND = [
  { tone: "deadline", label: "مهلت" }, { tone: "delivery", label: "تحویل" },
  { tone: "meeting", label: "جلسه" }, { tone: "urgent", label: "اولویت بالا" },
];
const TYPE_LABEL: Record<EventTone, string> = { deadline: "مهلت", delivery: "تحویل", meeting: "جلسه", urgent: "فوری" };

function readReminders(role: CalendarRole): Record<string, boolean> {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(`zedlancer:calendar-reminders:${role}`) ?? "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter(([, enabled]) => enabled === true));
  } catch { return {}; }
}

export default function DashboardCalendarPage({ role }: { role: CalendarRole }) {
  const [today] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  });
  const [month, setMonth] = useState<CalendarMonth>(() => {
    const { year, month } = toJalali(today);
    return { year, month };
  });
  const [selected, setSelected] = useState(today);
  const [reminders, setReminders] = useState(() => readReminders(role));
  const entries = useMemo(() => buildCalendarSchedule(role, today), [role, today]);
  const colors = ROLE_COLORS[role];
  const tones: Record<EventTone, CalendarTone> = {
    deadline: { background: colors.tint, text: colors.dark },
    meeting: { background: colors.soft, text: colors.dark },
    delivery: { background: "var(--color-warning-soft)", text: "var(--color-warning)" },
    urgent: { background: "var(--color-error-soft)", text: "var(--color-error)" },
  };
  const style = {
    "--cal-accent": colors.accent,
    "--cal-accent-text": colors.dark,
    "--cal-selected-bg": colors.soft,
    "--cal-selected-text": colors.dark,
    "--cal-hover-bg": colors.soft,
    "--cal-day-hover-bg": colors.tint,
    "--cal-day-hover-text": colors.dark,
    "--cal-border": colors.soft,
  } as CSSProperties;
  const selectedKey = scheduleDayKey(selected);
  const dayEntries = entries.filter(entry => scheduleDayKey(entry.date) === selectedKey);
  const jalali = toJalali(selected);
  const dayLabel = `${JALALI_WEEKDAYS[jalaliWeekdayIndex(selected)]} ${toPersianDigits(jalali.day)} ${JALALI_MONTH_NAMES[jalali.month - 1]}`;
  const enabled = Boolean(reminders[selectedKey]);
  const currentDay = scheduleDayKey(today) === selectedKey;
  const goToday = () => {
    const { year, month } = toJalali(today);
    setMonth({ year, month });
    setSelected(today);
  };
  const selectEntry = (entry: CalendarEntry) => {
    const found = entries.find(item => item.id === entry.id);
    if (found) setSelected(found.date);
  };
  const toggleReminder = () => {
    if (!dayEntries.length) return;
    const next = { ...reminders };
    if (enabled) delete next[selectedKey]; else next[selectedKey] = true;
    setReminders(next);
    try { sessionStorage.setItem(`zedlancer:calendar-reminders:${role}`, JSON.stringify(next)); } catch { /* UI remains usable without storage. */ }
  };

  return (
    <div dir="rtl" className="flex min-w-0 flex-col gap-4 lg:gap-6">
      <PageHeader breadcrumb={[{ label: "تقویم", to: `/${role}/calendar` }, { label: currentDay ? "امروز" : dayLabel }]} title="تقویم"
        action={<Button variant="secondary" size="sm" color={role === "employer" ? "green" : "peach"} onClick={goToday} startIcon={<CalendarDays size={16} aria-hidden="true" />}>امروز</Button>} />
      <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(220px,285px)]">
        <div className="min-w-0">
          <Calendar month={month} onMonthChange={next => { setMonth(next); setSelected(selectMonthDate(next, today, entries)); }}
            selectedDate={selected} onSelectDate={setSelected} onEntryClick={selectEntry}
            entries={entries} tones={tones} legend={LEGEND} fixedCells maxEntriesPerDay={2} style={style} />
        </div>
        <aside aria-label="برنامه روز انتخاب‌شده" className="min-w-0 rounded-[24px] bg-white p-5 shadow-[0_8px_30px_-12px_rgba(38,35,33,0.18)]" style={{ color: "var(--color-charcoal)" }}>
          <h2 className="mb-4 text-card-title font-bold">{dayLabel}</h2>
          {dayEntries.length ? (
            <ul className="flex flex-col gap-3">
              {dayEntries.map(entry => (
                <li key={entry.id} className="rounded-2xl border border-border-soft p-3">
                  <div className="flex items-start gap-2">
                    <span aria-hidden="true" className="mt-2 size-2 shrink-0 rounded-full" style={{ background: tones[entry.tone].text }} />
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-label font-bold">{entry.label}</p>
                      <p className="mt-1 break-words text-caption leading-6 text-text-secondary">{entry.description}</p>
                      <p className="mt-1 flex items-center gap-1 text-caption text-text-secondary"><Clock size={13} aria-hidden="true" />{toPersianDigits(entry.time)}</p>
                    </div>
                    <span className="shrink-0 rounded-full px-2 py-1 text-caption" style={{ background: tones[entry.tone].background, color: tones[entry.tone].text }}>{TYPE_LABEL[entry.tone]}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="py-4 text-caption leading-7 text-text-secondary">رویدادی برای این روز وجود ندارد.</p>}
          <div className="mt-5 border-t border-border-soft pt-4">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-label"><Bell size={16} style={{ color: colors.dark }} aria-hidden="true" />یادآوری یک روز قبل</span>
              <button type="button" role="switch" aria-label="یادآوری یک روز قبل" aria-checked={enabled} disabled={!dayEntries.length}
                onClick={toggleReminder} className="relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-40"
                style={{ background: enabled ? colors.strong : "var(--color-blue-8)" }}>
                <span className="absolute top-0.5 size-5 rounded-full bg-white shadow-sm transition-all" style={{ right: enabled ? "calc(100% - 1.375rem)" : "0.125rem" }} />
              </button>
            </div>
            <p className="mt-2 text-caption leading-6 text-text-secondary">تنظیم یادآوری در این مرورگر نگهداری می‌شود.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
