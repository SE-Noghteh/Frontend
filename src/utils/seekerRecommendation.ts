export function getProfileAge(data: Record<string, unknown>, now = new Date()): number | undefined {
  if (typeof data.age === "number" && Number.isInteger(data.age) && data.age >= 0 && data.age <= 130) return data.age;
  const raw = typeof data.birth_date === "string" ? data.birth_date : [data.birth_year, data.birth_month, data.birth_day].join("/");
  const normalized = raw.replace(/[۰-۹]/g, c => String("۰۱۲۳۴۵۶۷۸۹".indexOf(c))).replace(/[٠-٩]/g, c => String("٠١٢٣٤٥٦٧٨٩".indexOf(c)));
  const match = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})(?:T.*)?$/.exec(normalized);
  if (!match) return undefined;
  const [year, month, day] = match.slice(1).map(Number);
  const persian = year >= 1300 && year < 1500;
  if (!persian && (year < 1900 || year >= 2200)) return undefined;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (month < 1 || month > 12 || day < 1 || day > (persian ? month <= 6 ? 31 : 30 : 31) || (!persian && (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day))) return undefined;
  const parts = new Intl.DateTimeFormat(persian ? "en-US-u-ca-persian" : "en-US-u-ca-gregory", {year:"numeric",month:"numeric",day:"numeric",timeZone:"Asia/Tehran"}).formatToParts(now);
  const n = (key: string) => Number(parts.find(p => p.type === key)?.value);
  const years = n("year") - year - Number(n("month") < month || (n("month") === month && n("day") < day));
  return years >= 0 && years <= 130 ? years : undefined;
}

export function ageCompatible(age: number, min?: number, max?: number): boolean {
  return typeof min === "number" && Number.isFinite(min) && age >= min && (typeof max !== "number" || !Number.isFinite(max) || age <= max);
}
