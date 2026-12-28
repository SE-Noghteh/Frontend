const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const timeZone = "Asia/Tehran";

export function formatDeadline(value?: string | null): string {
  if (!value) return "—";
  const dateOnly = DATE_ONLY.test(value);
  const date = new Date(dateOnly ? `${value}T12:00:00+03:30` : value);
  if (!Number.isFinite(date.getTime())) return "—";
  const day = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    timeZone, year: "numeric", month: "long", day: "numeric",
  }).format(date);
  if (dateOnly) return day;
  const time = new Intl.DateTimeFormat("fa-IR", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date);
  return `${day}، ساعت ${time}`;
}

export function deadlinePassed(value: string, now = Date.now()): boolean {
  if (DATE_ONLY.test(value)) {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(now));
    const part = (type: string) => today.find(p => p.type === type)?.value;
    return value < `${part("year")}-${part("month")}-${part("day")}`;
  }
  return Date.parse(value) <= now;
}
