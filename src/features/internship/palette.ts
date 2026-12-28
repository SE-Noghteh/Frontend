import type { DropdownColors } from "@/types/Dropdown/dropdown";
import type { DatePickerColors } from "@/types/DatePicker/datePicker";

type Role = "employer" | "seeker";
const palette = (role: Role) => role === "seeker" ? {
  deep: "var(--color-peach-1)", accent: "var(--color-peach-2)", border: "var(--color-peach-3)", tint: "var(--color-peach-7)", soft: "#fdefef",
} : {
  deep: "var(--color-green-1)", accent: "var(--color-green-2)", border: "var(--color-green-3)", tint: "var(--color-green-7)", soft: "var(--color-green-8)",
};

export function internshipDropdownColors(role: Role): DropdownColors {
  const p = palette(role);
  return { triggerText: p.deep, border: p.border, activeBorder: p.accent, optionText: p.deep, hoverBg: p.soft, selectedBg: p.tint, selectedText: p.accent, checkColor: p.accent, accent: p.accent };
}

export function internshipDatePickerColors(role: Role): DatePickerColors {
  const p = palette(role);
  return { triggerText: p.deep, border: p.border, activeBorder: p.accent, calendarText: p.deep, dayHoverBg: p.soft, dayHoverText: p.accent, selectedBg: p.accent, selectedText: "#fff", selectedBorder: p.accent, todayBg: p.accent, todayText: "#fff", navHoverBg: p.soft };
}
