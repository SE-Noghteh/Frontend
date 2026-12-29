import { useState, type CSSProperties } from "react";
import { CalendarDays, Clock, Bell } from "lucide-react";
import { Link } from "react-router-dom";

import { Calendar } from "@/components/ui/Calendar/Calendar";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { Button } from "@/components/ui/Button";
import {
  scheduleDayKey, selectMonthDate,
  type CalendarRole, type EventTone,
} from "@/components/features/DashboardCalendar/calendarSchedule";
import { useCalendarSchedule } from "@/components/features/DashboardCalendar/useCalendarSchedule";
import type { CalendarEntry, CalendarMonth, CalendarTone } from "@/types/Calendar/calendar";
import { JALALI_MONTH_NAMES, JALALI_WEEKDAYS, jalaliWeekdayIndex, toJalali } from "@/utils/jalali";
import { toPersianDigits } from "@/utils/toPersianDigits";

const ROLE_COLORS = {
  employer: { accent: "var(--color-green)", dark: "var(--color-green-2)", soft: "var(--color-green-8)", tint: "var(--color-green-7)" },
  seeker: { accent: "var(--color-peach-5)", dark: "var(--color-peach-2)", soft: "var(--color-peach-8)", tint: "var(--color-peach-7)" },
};
const TYPE_LABEL = {
  application: "مهلت درخواست",
  start: "شروع",
  deadline: "مهلت نهایی",
  delivery: "تحویل مرحله",
  payment: "پرداخت",
} satisfies Record<EventTone, string>;
const LEGEND = Object.entries(TYPE_LABEL).map(([tone, label]) => ({ tone, label }));
const SHARED_TONES = {
  start: { background: "#e5f3fa", text: "#184661", marker: "#2478a6" },
  payment: { background: "var(--color-blue-8)", text: "var(--color-blue-3)", marker: "var(--color-blue)" },
};
const ROLE_TONES: Record<CalendarRole, Record<EventTone, CalendarTone>> = {
  employer: {
    ...SHARED_TONES,
    application: { background: "var(--color-green-8)", text: "var(--color-green-2)", marker: "#758948" },
    deadline: { background: "var(--color-green-5)", text: "var(--color-green-1)", marker: "#304221" },
    delivery: { background: "#d9eee1", text: "#254c38", marker: "#3b765b" },
  },
  seeker: {
    ...SHARED_TONES,
    application: { background: "var(--color-peach-8)", text: "var(--color-peach-2)", marker: "#be607c" },
    deadline: { background: "var(--color-peach-5)", text: "var(--color-peach-1)", marker: "#6b2b50" },
    delivery: { background: "var(--color-peach-7)", text: "#743344", marker: "#ac3652" },
  },
};

export default function DashboardCalendarPage({ role }: { role: CalendarRole }) {
  const [today] = useState(() => {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date());
    const part = (key: string) => Number(parts.find(p => p.type === key)?.value);
    return new Date(part("year"), part("month") - 1, part("day"));
  });
  const [month, setMonth] = useState<CalendarMonth>(() => {
    const { year, month } = toJalali(today);
    return { year, month };
  });
  const [selected, setSelected] = useState(today);
  const { entries, hasSession, loading, failed, retry } = useCalendarSchedule(role);
  const colors = ROLE_COLORS[role];
  const tones = ROLE_TONES[role];
  const style = {
    "--cal-accent": colors.accent,
    "--cal-accent-text": colors.dark,
    "--cal-selected-bg": colors.soft,
    "--cal-selected-text": colors.dark,
    "--cal-hover-bg": colors.soft,
    "--cal-day-hover-bg": colors.tint,
    "--cal-day-hover-text": colors.dark,
    "--cal-border": "var(--color-border-soft)",
  } as CSSProperties;
  const selectedKey = scheduleDayKey(selected);
  const dayEntries = entries.filter(entry => scheduleDayKey(entry.date) === selectedKey);
  const jalali = toJalali(selected);
  const dayLabel = `${JALALI_WEEKDAYS[jalaliWeekdayIndex(selected)]} ${toPersianDigits(jalali.day)} ${JALALI_MONTH_NAMES[jalali.month - 1]}`;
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
  return (
    <div dir="rtl" className="flex min-w-0 flex-col gap-4 lg:gap-6">
      <PageHeader breadcrumb={[{ label: "تقویم", to: `/${role}/calendar` }, { label: currentDay ? "امروز" : dayLabel }]} title="تقویم"
        action={<Button variant="secondary" size="sm" color={role === "employer" ? "green" : "peach"} onClick={goToday} startIcon={<CalendarDays size={16} aria-hidden="true" />}>امروز</Button>} />
      {failed && <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-border-soft bg-white px-4 py-3 text-caption">
        بخشی از برنامهٔ تقویم دریافت نشد.
        <Button size="sm" variant="secondary" onClick={retry}>تلاش مجدد</Button>
      </div>}
      {!hasSession && <p role="status" className="text-caption text-text-secondary">برای دریافت برنامهٔ تقویم وارد حساب شوید.</p>}
      {loading && <p role="status" className="text-caption text-text-secondary">در حال دریافت برنامهٔ تقویم…</p>}
      <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(220px,285px)]">
        <div className="min-w-0">
          <Calendar month={month} onMonthChange={next => { setMonth(next); setSelected(selectMonthDate(next, today, entries)); }}
            selectedDate={selected} onSelectDate={setSelected} onEntryClick={selectEntry}
            entries={entries} tones={tones} legend={role === "employer" ? LEGEND : LEGEND.filter(item => item.tone !== "application" && item.tone !== "payment")}
            fixedCells maxEntriesPerDay={2} style={style} />
        </div>
        <aside aria-label="برنامه روز انتخاب‌شده" className="min-w-0 rounded-[24px] bg-white p-5 shadow-[0_8px_30px_-12px_rgba(38,35,33,0.18)]" style={{ color: "var(--color-charcoal)" }}>
          <h2 className="mb-4 text-card-title font-bold">{dayLabel}</h2>
          {dayEntries.length ? (
            <ul className="flex flex-col gap-3">
              {dayEntries.map(entry => (
                <li key={entry.id} className="rounded-2xl border border-border-soft p-3">
                  <div className="flex items-start gap-2">
                    <span aria-hidden="true" className="mt-2 size-2 shrink-0 rounded-full" style={{ background: tones[entry.tone].marker ?? tones[entry.tone].text }} />
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-label font-bold">{entry.label}</p>
                      {entry.time && <p className="mt-1 flex items-center gap-1 text-caption text-text-secondary"><Clock size={13} aria-hidden="true" />{toPersianDigits(entry.time)}</p>}
                      {entry.href && <Link className="mt-2 inline-block text-caption font-bold text-blue hover:underline" to={entry.href}>مشاهده جزئیات</Link>}
                    </div>
                    <span className="shrink-0 rounded-full px-2 py-1 text-caption" style={{ background: tones[entry.tone].background, color: tones[entry.tone].text }}>{TYPE_LABEL[entry.tone]}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="py-4 text-caption leading-7 text-text-secondary">
            {loading ? "در حال دریافت برنامه…" : failed || !hasSession ? "رویدادی برای این روز دریافت نشده است." : "رویدادی برای این روز وجود ندارد."}
          </p>}
          <div className="mt-5 border-t border-border-soft pt-4">
            <p className="flex items-center gap-2 text-caption text-text-secondary">
              <Bell size={16} style={{ color: colors.dark }} aria-hidden="true" />ارسال یادآوری در دسترس نیست.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
